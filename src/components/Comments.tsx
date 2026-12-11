import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Send, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { messageSchema, requireUser } from '@/lib/community';
import { getProfilesByUserIds, type Profile } from '@/lib/profiles';

type Comment = { id: string; user_id: string; body: string; created_at: string };
export default function Comments({ projectId, postId }: { projectId?: string; postId?: string }) {
  const { user } = useAuth();
  const [rows, setRows] = useState<Comment[]>([]);
  const [profiles, setProfiles] = useState<Record<string, Profile>>({});
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    if (!projectId && !postId) return;
    const { data, error } = await supabase.from('comments').select('id,user_id,body,created_at').eq(projectId ? 'project_id' : 'post_id', projectId || postId || '').order('created_at');
    if (error) { toast.error(error.message); setLoading(false); return; }
    setRows(data || []);
    setProfiles(await getProfilesByUserIds((data || []).map(row => row.user_id)));
    setLoading(false);
  }, [projectId, postId]);
  useEffect(() => { load(); }, [load]);
  const submit = async () => {
    setBusy(true);
    try {
      const validated = messageSchema.parse(body);
      const user_id = await requireUser();
      const { error } = await supabase.from('comments').insert({ user_id, body: validated, project_id: projectId || null, post_id: postId || null });
      if (error) throw error;
      setBody(''); await load();
    } catch (e) { toast.error(e instanceof Error ? e.message : 'Could not post comment.'); }
    finally { setBusy(false); }
  };
  const remove = async (id: string) => {
    const { error } = await supabase.from('comments').delete().eq('id', id);
    if (error) toast.error(error.message); else await load();
  };
  return <section className="border-t border-border p-5">
    <h3 className="font-heading font-bold mb-4">Comments <span className="text-muted-foreground">({rows.length})</span></h3>
    {loading ? <p className="text-sm text-muted-foreground">Loading comments…</p> : rows.length === 0 ? <p className="text-sm text-muted-foreground mb-4">No comments yet.</p> : <div className="space-y-4 mb-4">
      {rows.map(row => <article key={row.id} className="flex gap-3 min-w-0">
        <div className="min-w-0 flex-1">
          {profiles[row.user_id]?.username ? <Link className="text-sm font-bold text-primary" to={`/users/${profiles[row.user_id].username}`}>@{profiles[row.user_id].username}</Link> : <span className="text-sm font-bold">Community member</span>}
          <time className="block text-xs text-muted-foreground" dateTime={row.created_at}>{new Date(row.created_at).toLocaleString()}</time>
          <p className="text-sm whitespace-pre-wrap break-words mt-1">{row.body}</p>
        </div>
        {user?.id === row.user_id && <Button variant="ghost" size="icon" title="Delete comment" aria-label="Delete comment" onClick={() => remove(row.id)}><Trash2 /></Button>}
      </article>)}
    </div>}
    {user ? <form onSubmit={e => { e.preventDefault(); submit(); }} className="space-y-2">
      <textarea aria-label="Comment" value={body} onChange={e => setBody(e.target.value)} maxLength={2000} placeholder="Write a comment…" className="w-full min-h-20 bg-background rounded-md border border-input p-3 text-sm" />
      <Button type="submit" size="sm" disabled={busy || !body.trim()}><Send />Post comment</Button>
    </form> : <Button asChild variant="outline" size="sm"><Link to="/auth">Sign in to comment</Link></Button>}
  </section>;
}
