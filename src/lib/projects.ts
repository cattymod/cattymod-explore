import { supabase } from "@/integrations/supabase/client";
import { validateProjectArchive } from "@/lib/projectArchive";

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
  owner_id?: string | null;
  category?: "cattymod" | "jr";
}

export function downloadProjectFile(project: Pick<Project, "sb3_url" | "sb3_filename">): void {
  const url = new URL(project.sb3_url);
  // The download query forces public storage URLs to return the file as an attachment.
  url.searchParams.set("download", project.sb3_filename);
  const link = document.createElement("a");
  link.href = url.toString();
  link.download = project.sb3_filename;
  link.click();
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
    owner_id: p.owner_id ?? null,
    category: p.category ?? "cattymod",
  }));
}

export async function updateProject(
  id: string,
  patch: {
    name?: string;
    description?: string;
    extensions?: string;
    thumbnailFile?: File | null;
    sb3File?: File | null;
  }
): Promise<void> {
  if (patch.sb3File) await validateProjectArchive(patch.sb3File);
  const update: any = {};
  if (patch.name !== undefined) update.name = patch.name;
  if (patch.description !== undefined) update.description = patch.description;
  if (patch.extensions !== undefined) update.extensions = patch.extensions;

  if (patch.thumbnailFile) {
    const path = `${id}/${patch.thumbnailFile.name}`;
    const { error } = await supabase.storage
      .from("project-thumbnails")
      .upload(path, patch.thumbnailFile, { upsert: true });
    if (!error) {
      const { data } = supabase.storage.from("project-thumbnails").getPublicUrl(path);
      update.thumbnail_url = data.publicUrl;
    }
  }

  if (patch.sb3File) {
    // Never overwrite a public URL: browsers and Studio may cache its old bytes.
    const path = `${id}/${crypto.randomUUID()}/${patch.sb3File.name}`;
    const { error } = await supabase.storage
      .from("project-files")
      .upload(path, patch.sb3File);
    if (error) throw error;
    const { data } = supabase.storage.from("project-files").getPublicUrl(path);
    update.sb3_url = data.publicUrl;
    update.sb3_filename = patch.sb3File.name;
  }

  const { data: saved, error } = await supabase.from("projects").update(update).eq("id", id).select("id").single();
  if (error) throw error;
  if (!saved) throw new Error("The project wasn't saved. Check that you have permission to edit it and try again.");
}

export async function deleteProject(id: string): Promise<void> {
  const { error } = await supabase.from("projects").delete().eq("id", id);
  if (error) throw error;
}

export async function addProject(data: {
  name: string;
  description: string;
  extensions: string;
  thumbnailFile: File | null;
  sb3File: File;
  category?: "cattymod" | "jr";
}): Promise<void> {
  await validateProjectArchive(data.sb3File);
  const projectId = crypto.randomUUID();

  // Upload SB3
  const sb3Path = `${projectId}/${data.sb3File.name}`;
  const { error: sb3Error } = await supabase.storage
    .from("project-files")
    .upload(sb3Path, data.sb3File);
  if (sb3Error) throw sb3Error;

  const { data: sb3UrlData } = supabase.storage
    .from("project-files")
    .getPublicUrl(sb3Path);

  // Upload thumbnail if provided
  let thumbnailUrl = "/default-thumbnail.png";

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

  const { data: userData } = await supabase.auth.getUser();

  const { error } = await supabase.from("projects").insert({
    id: projectId,
    name: data.name,
    description: data.description,
    extensions: data.extensions,
    thumbnail_url: thumbnailUrl,
    sb3_url: sb3UrlData.publicUrl,
    sb3_filename: data.sb3File.name,
    owner_id: userData.user?.id ?? null,
    category: data.category ?? "cattymod",
  });

  if (error) throw error;
}

export async function toggleLike(id: string): Promise<void> {
  const visitorId = getVisitorId();
  const { error } = await supabase.rpc("toggle_project_like", {
    p_project_id: id,
    p_visitor_id: visitorId,
  });
  if (error) throw error;
}
