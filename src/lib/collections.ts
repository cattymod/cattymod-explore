import { supabase } from "@/integrations/supabase/client";
import type { Project } from "@/lib/projects";

export interface Collection {
  id: string;
  name: string;
  description: string;
  thumbnail_url: string;
  owner_id: string;
  who_can_add: "owner" | "everyone";
  created_at: string;
  project_count?: number;
}

export async function getCollections(): Promise<Collection[]> {
  const { data, error } = await supabase
    .from("collections")
    .select("*, collection_projects(count)")
    .order("created_at", { ascending: false });
  if (error || !data) return [];
  return data.map((c: any) => ({
    ...c,
    project_count: c.collection_projects?.[0]?.count ?? 0,
  }));
}

export async function getCollection(id: string): Promise<Collection | null> {
  const { data } = await supabase.from("collections").select("*").eq("id", id).maybeSingle();
  return (data as Collection) ?? null;
}

export async function getCollectionProjects(collectionId: string): Promise<Project[]> {
  const { data, error } = await supabase
    .from("collection_projects")
    .select("project_id, projects(*)")
    .eq("collection_id", collectionId)
    .order("created_at", { ascending: false });
  if (error || !data) return [];
  return data
    .map((row: any) => row.projects)
    .filter(Boolean)
    .map((p: any) => ({
      id: p.id,
      name: p.name,
      description: p.description || "",
      extensions: p.extensions || "",
      thumbnail_url: p.thumbnail_url,
      likes: p.likes,
      reaction: null,
      reactionCounts: { "❤️": 0, "👍": 0, "🎉": 0, "🤣": 0 },
      views: p.views ?? 0,
      created_at: p.created_at,
      sb3_url: p.sb3_url || "",
      sb3_filename: p.sb3_filename || "",
    }));
}

export async function createCollection(input: {
  name: string;
  description: string;
  thumbnailFile: File | null;
  who_can_add: "owner" | "everyone";
}): Promise<string> {
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) throw new Error("Sign in required");

  const id = crypto.randomUUID();
  let thumbnail_url = "/default-thumbnail.png";

  if (input.thumbnailFile) {
    const path = `collections/${id}/${input.thumbnailFile.name}`;
    const { error } = await supabase.storage
      .from("project-thumbnails")
      .upload(path, input.thumbnailFile);
    if (!error) {
      const { data } = supabase.storage.from("project-thumbnails").getPublicUrl(path);
      thumbnail_url = data.publicUrl;
    }
  }

  const { error } = await supabase.from("collections").insert({
    id,
    name: input.name,
    description: input.description,
    thumbnail_url,
    owner_id: userData.user.id,
    who_can_add: input.who_can_add,
  });
  if (error) throw error;
  return id;
}

export async function updateCollection(
  id: string,
  patch: Partial<Pick<Collection, "name" | "description" | "who_can_add">> & {
    thumbnailFile?: File | null;
  }
): Promise<void> {
  const update: any = { ...patch };
  delete update.thumbnailFile;

  if (patch.thumbnailFile) {
    const path = `collections/${id}/${patch.thumbnailFile.name}`;
    const { error } = await supabase.storage
      .from("project-thumbnails")
      .upload(path, patch.thumbnailFile, { upsert: true });
    if (!error) {
      const { data } = supabase.storage.from("project-thumbnails").getPublicUrl(path);
      update.thumbnail_url = data.publicUrl;
    }
  }

  const { error } = await supabase.from("collections").update(update).eq("id", id);
  if (error) throw error;
}

export async function deleteCollection(id: string): Promise<void> {
  const { error } = await supabase.from("collections").delete().eq("id", id);
  if (error) throw error;
}

export async function addProjectsToCollection(
  collectionId: string,
  projectIds: string[]
): Promise<void> {
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) throw new Error("Sign in required");
  const rows = projectIds.map((pid) => ({
    collection_id: collectionId,
    project_id: pid,
    added_by: userData.user!.id,
  }));
  const { error } = await supabase.from("collection_projects").insert(rows);
  if (error) throw error;
}

export async function removeProjectFromCollection(
  collectionId: string,
  projectId: string
): Promise<void> {
  const { error } = await supabase
    .from("collection_projects")
    .delete()
    .eq("collection_id", collectionId)
    .eq("project_id", projectId);
  if (error) throw error;
}
