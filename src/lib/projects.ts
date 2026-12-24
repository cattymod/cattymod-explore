import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { getProjectSize, validateProjectSize } from "@/lib/projectSize";
import { validateProjectArchive } from "@/lib/projectArchive";

export const PROJECT_REACTIONS = ["❤️", "👍", "🎉", "🤣"] as const;
export type ProjectReaction = (typeof PROJECT_REACTIONS)[number];
export type ProjectReactionCounts = Record<ProjectReaction, number>;

function emptyReactionCounts(): ProjectReactionCounts {
  return { "❤️": 0, "👍": 0, "🎉": 0, "🤣": 0 };
}

export interface Project {
  id: string;
  name: string;
  description: string;
  extensions: string;
  thumbnail_url: string;
  likes: number;
  reaction: ProjectReaction | null;
  reactionCounts: ProjectReactionCounts;
  views: number;
  created_at: string;
  sb3_url: string;
  sb3_filename: string;
  owner_id?: string | null;
  category?: "cattymod" | "jr";
  width?: number;
  height?: number;
}

type ProjectRow = Database["public"]["Tables"]["projects"]["Row"];

function mapProject(
  project: ProjectRow,
  visitorReaction: ProjectReaction | null = null,
  reactionCounts = emptyReactionCounts(),
): Project {
  return {
    id: project.id,
    name: project.name,
    description: project.description || "",
    extensions: project.extensions || "",
    thumbnail_url: project.thumbnail_url,
    likes: project.likes,
    reaction: visitorReaction,
    reactionCounts,
    views: project.views,
    created_at: project.created_at,
    sb3_url: project.sb3_url || "",
    sb3_filename: project.sb3_filename || "",
    owner_id: project.owner_id ?? null,
    width: project.width,
    height: project.height,
    category: project.category === "jr" ? "jr" : "cattymod",
  };
}

export function getStudioUrl(project: Pick<Project, "name" | "sb3_url" | "width" | "height">): string {
  const url = new URL("https://studio.cattymod.app/");
  url.searchParams.set("project_title", project.name);
  url.searchParams.set("project_url", project.sb3_url);
  url.searchParams.set("size", getProjectSize(project));
  return url.toString();
}

export function getProjectEmbedUrl(project: Pick<Project, "sb3_url" | "width" | "height">): string {
  const url = new URL("https://studio.cattymod.app/embed");
  url.searchParams.set("settings-button", "");
  url.searchParams.set("addons", "pause");
  url.searchParams.set("project_url", project.sb3_url);
  url.searchParams.set("size", getProjectSize(project));
  return url.toString();
}

export function getJrProjectEmbedUrl(project: Pick<Project, "sb3_url">): string {
  const url = new URL("https://jr.cattymod.app/embed");
  url.searchParams.set("project_url", project.sb3_url);
  return url.toString();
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

  const { data: reactions, error: reactionsError } = await supabase
    .from("project_likes")
    .select("project_id, visitor_id, reaction");
  if (reactionsError) throw reactionsError;

  const visitorReactions = new Map<string, ProjectReaction>();
  const countsByProject = new Map<string, ProjectReactionCounts>();
  for (const reaction of reactions || []) {
    const counts = countsByProject.get(reaction.project_id) ?? emptyReactionCounts();
    counts[reaction.reaction as ProjectReaction] += 1;
    countsByProject.set(reaction.project_id, counts);
    if (reaction.visitor_id === visitorId) {
      visitorReactions.set(reaction.project_id, reaction.reaction as ProjectReaction);
    }
  }

  return projects.map((project) =>
    mapProject(project, visitorReactions.get(project.id) ?? null, countsByProject.get(project.id) ?? emptyReactionCounts()),
  );
}

export async function getProjectById(id: string): Promise<Project | null> {
  const { data: project, error } = await supabase
    .from("projects")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) throw error;
  if (!project) return null;

  const visitorId = getVisitorId();
  const { data: reactions, error: reactionsError } = await supabase
    .from("project_likes")
    .select("visitor_id, reaction")
    .eq("project_id", id);
  if (reactionsError) throw reactionsError;
  const reactionCounts = emptyReactionCounts();
  let visitorReaction: ProjectReaction | null = null;
  for (const row of reactions || []) {
    const reaction = row.reaction as ProjectReaction;
    reactionCounts[reaction] += 1;
    if (row.visitor_id === visitorId) visitorReaction = reaction;
  }

  const mappedProject = mapProject(project, visitorReaction, reactionCounts);
  mappedProject.views = (await recordProjectViewIfSignedIn(id)) ?? mappedProject.views;
  return mappedProject;
}

export async function recordProjectViewIfSignedIn(projectId: string): Promise<number | null> {
  const { data, error } = await supabase.auth.getUser();
  if (error) throw error;
  if (!data.user) return null;

  const { data: views, error: viewError } = await supabase.rpc("record_project_view", {
    p_project_id: projectId,
  });
  if (viewError) throw viewError;
  return views;
}

export async function updateProject(
  id: string,
  patch: {
    width?: number;
    height?: number;
    name?: string;
    description?: string;
    extensions?: string;
    thumbnailFile?: File | null;
    sb3File?: File | null;
  }
): Promise<void> {
  if (patch.width !== undefined || patch.height !== undefined) {
    validateProjectSize(patch.width ?? 640, patch.height ?? 480);
  }
  if (patch.sb3File) await validateProjectArchive(patch.sb3File);
  const update: any = {};
  if (patch.width !== undefined) update.width = patch.width;
  if (patch.height !== undefined) update.height = patch.height;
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
  width?: number;
  height?: number;
}): Promise<void> {
  validateProjectSize(data.width ?? 640, data.height ?? 480);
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
    width: data.width ?? 640,
    height: data.height ?? 480,
  });

  if (error) throw error;
}

export async function toggleReaction(id: string, reaction: ProjectReaction): Promise<void> {
  const visitorId = getVisitorId();
  const { error } = await supabase.rpc("toggle_project_reaction", {
    p_project_id: id,
    p_visitor_id: visitorId,
    p_reaction: reaction,
  });
  if (error) throw error;
}
