import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";

const respond = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
Deno.serve(async req => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return respond({ error: "Method not allowed" }, 405);
  const authorization = req.headers.get("Authorization");
  if (!authorization?.startsWith("Bearer ")) return respond({ error: "Sign in required" }, 401);
  const url = Deno.env.get("SUPABASE_URL")!;
  const caller = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: authorization } }, auth: { persistSession: false } });
  const { data: { user }, error: authError } = await caller.auth.getUser(authorization.slice(7));
  if (authError || !user) return respond({ error: "Sign in required" }, 401);
  const parsed = z.object({ confirmation: z.literal("DELETE") }).strict().safeParse(await req.json().catch(() => null));
  if (!parsed.success) return respond({ error: "Confirm deletion by typing DELETE" }, 400);
  // Identity always comes from the verified token, never a supplied user ID.
  const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  try {
    async function ids(table: string, filter: string): Promise<string[]> {
      const all: string[] = [];
      for (let offset = 0; ; ) {
        const { data, error } = await admin.from(table).select("id").or(filter).order("id").range(offset, offset + 499);
        if (error) throw error;
        if (!data?.length) return all;
        all.push(...data.map(row => row.id));
        offset += data.length;
      }
    }
    const projects = await ids("projects", `owner_id.eq.${user.id},user_id.eq.${user.id}`);
    const collections = await ids("collections", `owner_id.eq.${user.id}`);
    async function removeFolder(bucket: string, prefix: string) {
      // Collect first, then delete, so pagination cannot skip objects as the list shrinks.
      const paths: string[] = [];
      async function collect(folder: string) {
        for (let offset = 0; ; ) {
          const { data, error } = await admin.storage.from(bucket).list(folder, { limit: 100, offset, sortBy: { column: "name", order: "asc" } });
          if (error) throw error;
          if (!data?.length) return;
          for (const object of data) {
            const path = `${folder}/${object.name}`;
            if (object.id) paths.push(path); else await collect(path);
          }
          offset += data.length;
        }
      }
      await collect(prefix);
      for (let index = 0; index < paths.length; index += 100) {
        const { error } = await admin.storage.from(bucket).remove(paths.slice(index, index + 100));
        if (error) throw error;
      }
    }
    for (const id of projects) {
      await removeFolder("project-files", id);
      await removeFolder("project-thumbnails", id);
    }
    for (const id of collections) await removeFolder("project-thumbnails", `collections/${id}`);
    await removeFolder("project-thumbnails", `avatars/${user.id}`);
    // Account lifecycle trigger removes all Community rows in the same deletion transaction.
    const { error } = await admin.auth.admin.deleteUser(user.id);
    if (error) throw error;
    return respond({ deleted: true });
  } catch {
    return respond({ error: "Deletion could not finish. Some uploaded files may already have been removed. Please retry." }, 500);
  }
});
