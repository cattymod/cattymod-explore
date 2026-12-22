import { beforeEach, expect, it, vi } from "vitest";

const { rpc, from, getUser } = vi.hoisted(() => ({ rpc: vi.fn(), from: vi.fn(), getUser: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc, from, auth: { getUser } } }));
import { getFollowCounts, setUsername, updateMyProfile } from "./profiles";

beforeEach(() => vi.clearAllMocks());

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

function setupProfileSave(error: Error | null = null) {
  getUser.mockResolvedValue({ data: { user: { id: "my-user" } } });
  const maybeSingle = vi.fn().mockResolvedValue({ data: error ? null : { id: "my-profile" }, error });
  const single = vi.fn().mockResolvedValue({ data: error ? null : { id: "my-profile" }, error });
  const select = vi.fn().mockReturnValue({ maybeSingle, single });
  const eq = vi.fn().mockReturnValue({ select });
  const update = vi.fn().mockReturnValue({ eq });
  from.mockReturnValue({ update });
  return { update, eq, maybeSingle };
}
it("updates the existing username in place and notifies mounted profiles", async () => {
  const { update, eq } = setupProfileSave();
  const listener = vi.fn();
  window.addEventListener("profile-updated", listener);
  await setUsername("NewUsername");
  expect(update).toHaveBeenCalledWith({ username: "NewUsername" });
  expect(eq).toHaveBeenCalledWith("user_id", "my-user");
  expect(listener).toHaveBeenCalledOnce();
  window.removeEventListener("profile-updated", listener);
});
it("rejects invalid usernames before a save", async () => {
  await expect(setUsername("bad name")).rejects.toThrow("3-20");
  expect(from).not.toHaveBeenCalled();
});
it("does not pretend a taken username was saved", async () => {
  setupProfileSave(new Error("duplicate username"));
  await expect(setUsername("TakenName")).rejects.toThrow("duplicate");
});
it("creates a profile when the signed-in user has no profile row", async () => {
  getUser.mockResolvedValue({
    data: { user: { id: "my-user", email: "new-user@example.com" } },
  });
  const maybeSingle = vi.fn().mockResolvedValue({ data: null, error: null });
  const update = vi.fn().mockReturnValue({
    eq: vi.fn().mockReturnValue({
      select: vi.fn().mockReturnValue({ maybeSingle }),
    }),
  });
  const insert = vi.fn().mockResolvedValue({ error: null });
  from
    .mockReturnValueOnce({ update })
    .mockReturnValueOnce({ insert });
  const listener = vi.fn();
  window.addEventListener("profile-updated", listener);

  await setUsername("NewUser");

  expect(insert).toHaveBeenCalledWith({
    user_id: "my-user",
    username: "NewUser",
    display_name: "new-user",
    avatar_url: "/default-thumbnail.png",
  });
  expect(listener).toHaveBeenCalledOnce();
  window.removeEventListener("profile-updated", listener);
});
it("stores dark appearance on the signed-in user's profile", async () => {
  const { update, eq } = setupProfileSave();
  await updateMyProfile({ theme: "dark" });
  expect(update).toHaveBeenCalledWith({ theme: "dark" });
  expect(eq).toHaveBeenCalledWith("user_id", "my-user");
});
