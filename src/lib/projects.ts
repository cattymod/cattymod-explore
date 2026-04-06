import { supabase } from "@/integrations/supabase/client";

export interface Project {
  id: string;
  name: string;
  description: string;
  extensions: string;
  thumbnail_url: string;
  likes: number;
  likedByUser: boolean;
  created_at: string;
  sb3_url: string;
  sb3_filename: string;
  user_id: string | null;
}

export interface Profile {
  id: string;
  user_id: string;
  display_name: string;
  avatar_url: string;
  bio: string;
  created_at: string;
}

const VISITOR_ID_KEY = "cattymod_visitor_id";

function getVisitorId(): string {
  let id = localStorage.getItem(VISITOR_ID_KEY);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(VISITOR_ID_KEY, id);
  }
  return id;
}

export async function getProjects(): Promise<Project[]> {
  const visitorId = getVisitorId();

  const { data: projects, error } = await supabase
    .from("projects")
    .select("*")
    .order("created_at", { ascending: false });

  if (error || !projects) return [];

  const { data: likes } = await supabase
    .from("project_likes")
    .select("project_id")
    .eq("visitor_id", visitorId);

  const likedSet = new Set((likes || []).map((l: any) => l.project_id));

  return projects.map((p: any) => ({
    id: p.id,
    name: p.name,
    description: p.description || "",
    extensions: p.extensions || "",
    thumbnail_url: p.thumbnail_url,
    likes: p.likes,
    likedByUser: likedSet.has(p.id),
    created_at: p.created_at,
    sb3_url: p.sb3_url || "",
    sb3_filename: p.sb3_filename || "",
    user_id: p.user_id || null,
  }));
}

export async function addProject(data: {
  name: string;
  description: string;
  extensions: string;
  thumbnailFile: File | null;
  sb3File: File;
  userId?: string;
}): Promise<void> {
  const projectId = crypto.randomUUID();

  const sb3Path = `${projectId}/${data.sb3File.name}`;
  const { error: sb3Error } = await supabase.storage
    .from("project-files")
    .upload(sb3Path, data.sb3File);
  if (sb3Error) throw sb3Error;

  const { data: sb3UrlData } = supabase.storage
    .from("project-files")
    .getPublicUrl(sb3Path);

  let thumbnailUrl =
    "https://static.wikia.nocookie.net/zgamerguys/images/c/cb/Scratch_Default_Profile.png/revision/latest/thumbnail/width/360/height/360?cb=20230303174158";

  if (data.thumbnailFile) {
    const thumbPath = `${projectId}/${data.thumbnailFile.name}`;
    const { error: thumbError } = await supabase.storage
      .from("project-thumbnails")
      .upload(thumbPath, data.thumbnailFile);
    if (!thumbError) {
      const { data: thumbUrlData } = supabase.storage
        .from("project-thumbnails")
        .getPublicUrl(thumbPath);
      thumbnailUrl = thumbUrlData.publicUrl;
    }
  }

  const { error } = await supabase.from("projects").insert({
    id: projectId,
    name: data.name,
    description: data.description,
    extensions: data.extensions,
    thumbnail_url: thumbnailUrl,
    sb3_url: sb3UrlData.publicUrl,
    sb3_filename: data.sb3File.name,
    ...(data.userId ? { user_id: data.userId } : {}),
  } as any);

  if (error) throw error;
}

export async function updateProject(
  id: string,
  data: { name: string; description: string; extensions: string }
): Promise<void> {
  const { error } = await supabase
    .from("projects")
    .update({
      name: data.name,
      description: data.description,
      extensions: data.extensions,
    })
    .eq("id", id);
  if (error) throw error;
}

export async function deleteProject(id: string): Promise<void> {
  const { error } = await supabase.from("projects").delete().eq("id", id);
  if (error) throw error;
}

export async function getProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();
  if (error || !data) return null;
  return data as any;
}

export async function updateProfile(
  userId: string,
  data: { display_name: string; bio: string }
): Promise<void> {
  const { error } = await supabase
    .from("profiles")
    .update({ display_name: data.display_name, bio: data.bio })
    .eq("user_id", userId);
  if (error) throw error;
}

export async function getProjectsByUser(userId: string): Promise<Project[]> {
  const visitorId = getVisitorId();

  const { data: projects, error } = await supabase
    .from("projects")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error || !projects) return [];

  const { data: likes } = await supabase
    .from("project_likes")
    .select("project_id")
    .eq("visitor_id", visitorId);

  const likedSet = new Set((likes || []).map((l: any) => l.project_id));

  return projects.map((p: any) => ({
    id: p.id,
    name: p.name,
    description: p.description || "",
    extensions: p.extensions || "",
    thumbnail_url: p.thumbnail_url,
    likes: p.likes,
    likedByUser: likedSet.has(p.id),
    created_at: p.created_at,
    sb3_url: p.sb3_url || "",
    sb3_filename: p.sb3_filename || "",
    user_id: p.user_id || null,
  }));
}

export async function toggleLike(id: string): Promise<void> {
  const visitorId = getVisitorId();

  const { data: existing } = await supabase
    .from("project_likes")
    .select("id")
    .eq("project_id", id)
    .eq("visitor_id", visitorId)
    .maybeSingle();

  if (existing) {
    await supabase.from("project_likes").delete().eq("id", existing.id);
    await supabase.rpc("decrement_likes" as any, { p_id: id });
  } else {
    await supabase.from("project_likes").insert({ project_id: id, visitor_id: visitorId });
    await supabase.rpc("increment_likes" as any, { p_id: id });
  }
}
