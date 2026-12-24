import { beforeEach, expect, it, vi } from "vitest";

const { rpc, from, storageFrom, upload, getPublicUrl, getUser, validateArchive } = vi.hoisted(() => ({
  rpc: vi.fn(), from: vi.fn(), storageFrom: vi.fn(), upload: vi.fn(), getPublicUrl: vi.fn(), getUser: vi.fn(), validateArchive: vi.fn(),
}));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc, from, auth: { getUser }, storage: { from: storageFrom } } }));
vi.mock("@/lib/projectArchive", () => ({ validateProjectArchive: validateArchive }));
import {
  addProject,
  getStudioUrl,
  getProjectEmbedUrl,
  getJrProjectEmbedUrl,
  recordProjectViewIfSignedIn,
  toggleReaction,
  updateProject,
} from "./projects";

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
    width: 640,
    height: 360,
  }));
});

it("adds and removes reactions through the database toggle using the same visitor identity", async () => {
  rpc.mockResolvedValueOnce({ data: true, error: null });
  rpc.mockResolvedValueOnce({ data: false, error: null });
  await toggleReaction("project-id", "❤️");
  await toggleReaction("project-id", "❤️");
  const visitorId = localStorage.getItem("cattymod_visitor_id");
  expect(visitorId).toBeTruthy();
  expect(rpc).toHaveBeenNthCalledWith(1, "toggle_project_reaction", {
    p_project_id: "project-id", p_visitor_id: visitorId, p_reaction: "❤️",
  });
  expect(rpc).toHaveBeenNthCalledWith(2, "toggle_project_reaction", {
    p_project_id: "project-id", p_visitor_id: visitorId, p_reaction: "❤️",
  });
  expect(from).not.toHaveBeenCalled();
});

it("surfaces failed reaction saves rather than silently treating them as successful", async () => {
  rpc.mockResolvedValue({ data: null, error: new Error("Save failed") });
  await expect(toggleReaction("project-id", "👍")).rejects.toThrow("Save failed");
});

it("does not record project views for signed-out visitors", async () => {
  getUser.mockResolvedValue({ data: { user: null }, error: null });
  await expect(recordProjectViewIfSignedIn("project-id")).resolves.toBeNull();
  expect(rpc).not.toHaveBeenCalled();
});

it("records project views only through the authenticated view function", async () => {
  getUser.mockResolvedValue({ data: { user: { id: "user-id" } }, error: null });
  rpc.mockResolvedValue({ data: 4, error: null });
  await expect(recordProjectViewIfSignedIn("project-id")).resolves.toBe(4);
  expect(rpc).toHaveBeenCalledWith("record_project_view", { p_project_id: "project-id" });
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
    ["size", "640x360"],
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

it("uses saved dimensions in both Studio and embed URLs", () => {
  const project = { name: "Wide game", sb3_url: "https://files.example/game.cmp", width: 960, height: 540 };
  expect(new URL(getStudioUrl(project)).searchParams.get("size")).toBe("960x540");
  const embed = new URL(getProjectEmbedUrl(project));
  expect(embed.pathname).toBe("/embed");
  expect(embed.searchParams.get("size")).toBe("960x540");
  expect(embed.searchParams.get("project_url")).toBe(project.sb3_url);
});

it("encodes the project file URL for the CattyMod Jr player", () => {
  const projectUrl = "https://files.example/My%20Project.sjr?version=2";
  const embed = new URL(getJrProjectEmbedUrl({ sb3_url: projectUrl }));
  expect(embed.origin).toBe("https://jr.cattymod.app");
  expect(embed.pathname).toBe("/embed");
  expect(embed.searchParams.get("project_url")).toBe(projectUrl);
});

it("persists edited dimensions without replacing the archive", async () => {
  const { update } = setupReplacement();
  await updateProject("project-id", { width: 960, height: 540 });
  expect(update).toHaveBeenCalledWith({ width: 960, height: 540 });
  expect(upload).not.toHaveBeenCalled();
});

it("rejects invalid dimensions before saving or uploading", async () => {
  setupReplacement();
  await expect(updateProject("project-id", { width: 0, height: 360 })).rejects.toThrow("whole numbers");
  expect(from).not.toHaveBeenCalled();
  await expect(addProject({ name: "Invalid", description: "", extensions: "", thumbnailFile: null, sb3File: new File(["zip"], "game.cmp"), width: 640, height: 1.5 })).rejects.toThrow("whole numbers");
  expect(upload).not.toHaveBeenCalled();
});
