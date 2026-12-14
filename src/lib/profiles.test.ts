import { beforeEach, expect, it, vi } from "vitest";

const { rpc } = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc } }));
import { getFollowCounts } from "./profiles";

beforeEach(() => rpc.mockReset());

it("gets public follow totals without requesting private follow records", async () => {
  rpc.mockResolvedValue({ data: [{ followers: 7, following: 3 }], error: null });
  expect(await getFollowCounts("profile-user")).toEqual({ followers: 7, following: 3 });
  expect(rpc).toHaveBeenCalledWith("get_follow_counts", { p_user_id: "profile-user" });
});

it("does not disguise a failed count request as zero followers", async () => {
  const error = new Error("Request failed");
  rpc.mockResolvedValue({ data: null, error });
  await expect(getFollowCounts("profile-user")).rejects.toThrow("Request failed");
});