import { supabase } from "@/integrations/supabase/client";

export interface Profile {
  id: string;
  user_id: string;
  username: string | null;
  display_name: string | null;
  avatar_url: string | null;
  bio: string | null;
  created_at: string;
}

export const DEFAULT_AVATAR = "/default-thumbnail.png";
export const USERNAME_REGEX = /^[A-Za-z0-9_-]{3,20}$/;

export function validateUsername(name: string): string | null {
  if (!name) return "Username is required";
  if (!USERNAME_REGEX.test(name))
    return "3-20 characters: letters, numbers, _ or - only";
  return null;
}

export async function getMyProfile(): Promise<Profile | null> {
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return null;
  const { data } = await supabase
    .from("profiles")
    .select("*")
    .eq("user_id", u.user.id)
    .maybeSingle();
  return (data as Profile) ?? null;
}

export async function getProfileByUsername(username: string): Promise<Profile | null> {
  const { data } = await supabase
    .from("profiles")
    .select("*")
    .ilike("username", username)
    .maybeSingle();
  return (data as Profile) ?? null;
}

export async function getProfilesByUserIds(
  userIds: string[]
): Promise<Record<string, Profile>> {
  if (userIds.length === 0) return {};
  const unique = Array.from(new Set(userIds));
  const { data } = await supabase
    .from("profiles")
    .select("*")
    .in("user_id", unique);
  const map: Record<string, Profile> = {};
  (data || []).forEach((p: any) => {
    map[p.user_id] = p as Profile;
  });
  return map;
}

export async function isUsernameAvailable(name: string): Promise<boolean> {
  const { data } = await supabase
    .from("profiles")
    .select("id")
    .ilike("username", name)
    .maybeSingle();
  return !data;
}

export async function setUsername(name: string): Promise<void> {
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) throw new Error("Not signed in");
  const { error } = await supabase
    .from("profiles")
    .update({ username: name })
    .eq("user_id", u.user.id);
  if (error) throw error;
}

export async function updateMyProfile(patch: {
  display_name?: string;
  bio?: string;
  avatar_url?: string;
}): Promise<void> {
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) throw new Error("Not signed in");
  const { error } = await supabase
    .from("profiles")
    .update(patch)
    .eq("user_id", u.user.id);
  if (error) throw error;
  window.dispatchEvent(new Event("profile-updated"));
}

export async function uploadAvatar(file: File): Promise<string> {
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) throw new Error("Not signed in");
  const extension = file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "png";
  const path = `avatars/${u.user.id}/${crypto.randomUUID()}.${extension}`;
  const { error } = await supabase.storage
    .from("project-thumbnails")
    .upload(path, file);
  if (error) throw error;
  const { data } = supabase.storage.from("project-thumbnails").getPublicUrl(path);
  return data.publicUrl;
}

// ----- Follows -----

export async function getFollowCounts(
  userId: string
): Promise<{ followers: number; following: number }> {
  const [{ count: followers }, { count: following }] = await Promise.all([
    supabase
      .from("follows" as any)
      .select("*", { count: "exact", head: true })
      .eq("following_id", userId),
    supabase
      .from("follows" as any)
      .select("*", { count: "exact", head: true })
      .eq("follower_id", userId),
  ]);
  return { followers: followers ?? 0, following: following ?? 0 };
}

export async function isFollowing(targetUserId: string): Promise<boolean> {
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return false;
  const { data } = await supabase
    .from("follows" as any)
    .select("id")
    .eq("follower_id", u.user.id)
    .eq("following_id", targetUserId)
    .maybeSingle();
  return !!data;
}

export async function followUser(targetUserId: string): Promise<void> {
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) throw new Error("Not signed in");
  if (u.user.id === targetUserId) throw new Error("Cannot follow yourself");
  const { error } = await supabase
    .from("follows" as any)
    .insert({ follower_id: u.user.id, following_id: targetUserId });
  if (error && !String(error.message).includes("duplicate")) throw error;
}

export async function unfollowUser(targetUserId: string): Promise<void> {
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) throw new Error("Not signed in");
  await supabase
    .from("follows" as any)
    .delete()
    .eq("follower_id", u.user.id)
    .eq("following_id", targetUserId);
}
