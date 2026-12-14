import { beforeEach, expect, it, vi } from "vitest";

const { rpc, from } = vi.hoisted(() => ({ rpc: vi.fn(), from: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc, from } }));
import { toggleLike } from "./projects";

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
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