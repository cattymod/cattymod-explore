import { supabase } from "@/integrations/supabase/client";

export interface Profile {
  id: string;
  user_id: string;
  username: string | null;
  display_name: string | null;
  avatar_url: string | null;
  bio: string | null;
  created_at: string;
  theme?: "light" | "dark";
  accent_color?: boolean;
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
  const { data, error } = await supabase
    .from("profiles")
    .select("id")
    .ilike("username", name)
    .maybeSingle();
  if (error) throw error;
  return !data;
}

export async function setUsername(name: string): Promise<void> {
  const validation = validateUsername(name);
  if (validation) throw new Error(validation);
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) throw new Error("Not signed in");
  const { data, error } = await supabase
    .from("profiles")
    .update({ username: name })
    .eq("user_id", u.user.id)
    .select("id")
    .maybeSingle();
  if (error) throw error;

  if (!data) {
    const displayName =
      u.user.user_metadata?.display_name || u.user.email?.split("@")[0] || null;
    const avatarUrl = u.user.user_metadata?.avatar_url || DEFAULT_AVATAR;
    const { error: insertError } = await supabase.from("profiles").insert({
      user_id: u.user.id,
      username: name,
      display_name: displayName,
      avatar_url: avatarUrl,
    });
    if (insertError) throw insertError;
  }

  window.dispatchEvent(new Event("profile-updated"));
}

export async function updateMyProfile(patch: {
  theme?: "light" | "dark";
  accent_color?: boolean;
  display_name?: string;
  bio?: string;
  avatar_url?: string;
}): Promise<void> {
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) throw new Error("Not signed in");
  const { error } = await supabase
    .from("profiles")
    .update(patch)
    .eq("user_id", u.user.id).select("id").single();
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
  const { data, error } = await supabase.rpc("get_follow_counts", { p_user_id: userId });
  if (error) throw error;
  return {
    followers: Number(data?.[0]?.followers ?? 0),
    following: Number(data?.[0]?.following ?? 0),
  };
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
