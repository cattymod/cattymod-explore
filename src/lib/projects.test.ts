import { beforeEach, expect, it, vi } from "vitest";

const { rpc, from, storageFrom, upload, getPublicUrl, getUser, validateArchive } = vi.hoisted(() => ({
  rpc: vi.fn(), from: vi.fn(), storageFrom: vi.fn(), upload: vi.fn(), getPublicUrl: vi.fn(), getUser: vi.fn(), validateArchive: vi.fn(),
}));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc, from, auth: { getUser }, storage: { from: storageFrom } } }));
vi.mock("@/lib/projectArchive", () => ({ validateProjectArchive: validateArchive }));
import { addProject, getStudioUrl, toggleLike, updateProject } from "./projects";

const testStorage = new Map<string, string>();
const localStorageMock = {
  clear: () => testStorage.clear(),
  getItem: (key: string) => testStorage.get(key) ?? null,
  setItem: (key: string, value: string) => testStorage.set(key, value),
  removeItem: (key: string) => testStorage.delete(key),
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal("localStorage", localStorageMock);
  localStorageMock.clear();
});

it("publishes a signed-out project without an owner", async () => {
  validateArchive.mockResolvedValue(undefined);
  upload.mockResolvedValue({ error: null });
  getPublicUrl.mockImplementation((path: string) => ({ data: { publicUrl: `https://files.example/${path}` } }));
  storageFrom.mockReturnValue({ upload, getPublicUrl });
  getUser.mockResolvedValue({ data: { user: null } });
  const insert = vi.fn().mockResolvedValue({ error: null });
  from.mockReturnValue({ insert });
  const file = new File(["zip"], "Guest Project.cmp");

  await addProject({ name: "Guest Project", description: "", extensions: "", thumbnailFile: null, sb3File: file });

  expect(validateArchive).toHaveBeenCalledWith(file);
  expect(storageFrom).toHaveBeenCalledWith("project-files");
  expect(insert).toHaveBeenCalledWith(expect.objectContaining({
    name: "Guest Project",
    owner_id: null,
    sb3_filename: "Guest Project.cmp",
  }));
});

it("loves and deloves through the secure toggle using the same visitor identity", async () => {
  rpc.mockResolvedValueOnce({ data: true, error: null });
  rpc.mockResolvedValueOnce({ data: false, error: null });
  await toggleLike("project-id");
  await toggleLike("project-id");
  const visitorId = localStorage.getItem("cattymod_visitor_id");
  expect(visitorId).toBeTruthy();
  expect(rpc).toHaveBeenNthCalledWith(1, "toggle_project_like", {
    p_project_id: "project-id", p_visitor_id: visitorId,
  });
  expect(rpc).toHaveBeenNthCalledWith(2, "toggle_project_like", {
    p_project_id: "project-id", p_visitor_id: visitorId,
  });
  expect(from).not.toHaveBeenCalled();
});

it("surfaces failed heart saves rather than silently treating them as successful", async () => {
  rpc.mockResolvedValue({ data: null, error: new Error("Save failed") });
  await expect(toggleLike("project-id")).rejects.toThrow("Save failed");
});

it("includes the project title before the project URL when opening Studio", () => {
  const url = new URL(getStudioUrl({
    name: "My Project",
    sb3_url: "https://files.example/My%20Project.cmp?version=2",
  }));
  expect(url.origin).toBe("https://studio.cattymod.app");
  expect([...url.searchParams.entries()]).toEqual([
    ["project_title", "My Project"],
    ["project_url", "https://files.example/My%20Project.cmp?version=2"],
  ]);
});

function setupReplacement(result = { data: { id: "project-id" }, error: null } as { data: { id: string } | null; error: Error | null }) {
  validateArchive.mockResolvedValue(undefined);
  upload.mockResolvedValue({ error: null });
  getPublicUrl.mockImplementation((path: string) => ({ data: { publicUrl: `https://files.example/${path}` } }));
  storageFrom.mockReturnValue({ upload, getPublicUrl });
  const single = vi.fn().mockResolvedValue(result);
  const select = vi.fn().mockReturnValue({ single });
  const eq = vi.fn().mockReturnValue({ select });
  const update = vi.fn().mockReturnValue({ eq });
  from.mockReturnValue({ update });
  return { update, select, single };
}

it("replacing the same CMP filename twice saves distinct fresh URLs and the original filename", async () => {
  const { update, select, single } = setupReplacement();
  const file = new File(["replacement"], "Project.cmp");
  await updateProject("project-id", { sb3File: file });
  await updateProject("project-id", { sb3File: file });
  const firstPath = upload.mock.calls[0][0];
  const secondPath = upload.mock.calls[1][0];
  expect(firstPath).not.toBe(secondPath);
  expect(firstPath).toMatch(/^project-id\/[a-f0-9-]+\/Project\.cmp$/);
  expect(upload).toHaveBeenNthCalledWith(1, firstPath, file);
  expect(update).toHaveBeenNthCalledWith(1, { sb3_url: `https://files.example/${firstPath}`, sb3_filename: "Project.cmp" });
  expect(update).toHaveBeenNthCalledWith(2, { sb3_url: `https://files.example/${secondPath}`, sb3_filename: "Project.cmp" });
  expect(select).toHaveBeenCalledWith("id");
  expect(single).toHaveBeenCalledTimes(2);
});

it("does not change the project link when the replacement upload fails", async () => {
  const { update } = setupReplacement();
  upload.mockResolvedValue({ error: new Error("Upload failed") });
  await expect(updateProject("project-id", { sb3File: new File(["zip"], "Project.cmp") })).rejects.toThrow("Upload failed");
  expect(update).not.toHaveBeenCalled();
});

it("does not report success when no project was actually updated", async () => {
  setupReplacement({ data: null, error: null });
  await expect(updateProject("project-id", { sb3File: new File(["zip"], "Project.cmp") })).rejects.toThrow("wasn't saved");
});

it("rejects invalid replacement archives before uploading", async () => {
  setupReplacement();
  validateArchive.mockRejectedValue(new Error("Not a valid project"));
  await expect(updateProject("project-id", { sb3File: new File(["invalid"], "Project.cmp") })).rejects.toThrow("Not a valid project");
  expect(upload).not.toHaveBeenCalled();
});