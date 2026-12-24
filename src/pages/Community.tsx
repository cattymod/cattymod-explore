import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Code, Plus, Send, Trash2, MessageCircle } from 'lucide-react';
import { toast } from 'sonner';
import Header from '@/components/Header';
import CommunityNav from '@/components/CommunityNav';
import Comments from '@/components/Comments';
import ProjectCard from '@/components/ProjectCard';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useAuth } from '@/hooks/useAuth';
import { SECTIONS, createPost } from '@/lib/community';
import { getProjects, toggleReaction, type Project } from '@/lib/projects';
import { getProfilesByUserIds, type Profile } from '@/lib/profiles';
import { supabase } from '@/integrations/supabase/client';
import RichText from '@/components/RichText';
import RichTextEditor from '@/components/RichTextEditor';

type Post = { id: string; user_id: string; section: string; title: string; body: string; javascript: string; created_at: string };
export default function Community() {
  const { section = '' } = useParams();
  const { user } = useAuth();
  const [posts, setPosts] = useState<Post[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [profiles, setProfiles] = useState<Record<string, Profile>>({});
  const [selected, setSelected] = useState<Post | null>(null);
  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [javascript, setJavascript] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const definition = SECTIONS.find(item => item.id === section);
  const load = useCallback(async (showLoading = true) => {
    if (showLoading) setLoading(true);
    if (section === 'jr') {
      const rows = (await getProjects()).filter(p => p.category === 'jr');
      setProjects(rows); setProfiles(await getProfilesByUserIds(rows.flatMap(p => p.owner_id ? [p.owner_id] : [])));
    } else if (SECTIONS.some(s => s.id === section)) {
      const { data, error } = await supabase.from('community_posts').select('*').eq('section', section).order('created_at', { ascending: false });
      if (error) toast.error(error.message);
      setPosts(data || []); setProfiles(await getProfilesByUserIds((data || []).map(p => p.user_id)));
    }
    setLoading(false);
  }, [section]);
  useEffect(() => { setSelected(null); setCreating(false); load(); }, [load]);
  const publish = async () => {
    setBusy(true);
    try {
      if (section !== 'game-jams' && section !== 'extensions' && section !== 'custom-mods' && section !== 'feedback') return;
      await createPost({ section, title, body, javascript });
      setCreating(false); setTitle(''); setBody(''); setJavascript(''); await load();
    } catch (e) { toast.error(e instanceof Error ? e.message : 'Could not publish.'); }
    finally { setBusy(false); }
  };
  const remove = async (id: string) => {
    if (!confirm('Delete this post and its comments?')) return;
    const { error } = await supabase.from('community_posts').delete().eq('id', id);
    if (error) toast.error(error.message); else { setSelected(null); await load(); }
  };
  const codeSection = section === 'extensions' || section === 'custom-mods';
  const fieldClass = 'w-full rounded-md border border-input bg-background p-3 text-sm';
  return <div className="min-h-screen bg-background"><Header /><main className="container max-w-5xl mx-auto px-4 py-6">
    <CommunityNav />
    <div className="flex items-start justify-between gap-3 mb-6">
      <h2 className="font-heading text-2xl font-extrabold">{definition?.label || 'Section not found'}</h2>
      {definition && (section === 'jr' ? <Button asChild><Link to="/upload?category=jr"><Plus />Share project</Link></Button> : user ? <Button onClick={() => setCreating(true)}><Plus />{section === 'game-jams' ? 'New game jam' : section === 'feedback' ? 'Give feedback' : 'New post'}</Button> : <Button asChild variant="outline"><Link to="/auth">Sign in to post</Link></Button>)}
    </div>
    {loading ? <p className="text-muted-foreground py-8">Loading…</p> : section === 'jr' ? <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">{projects.map(p => <ProjectCard key={p.id} project={p} ownerUsername={p.owner_id ? profiles[p.owner_id]?.username : null} onChanged={() => load()} onReact={async (id, reaction) => { await toggleReaction(id, reaction); await load(false); }} />)}{projects.length === 0 && <p className="col-span-full py-10 text-muted-foreground">No CattyMod Jr projects yet.</p>}</div> : <div className="divide-y divide-border">
      {posts.length === 0 && <p className="py-10 text-muted-foreground">No posts yet.</p>}
      {posts.map(post => <article key={post.id} className="py-5 flex gap-3 items-start min-w-0">
        <div className="mt-1 text-primary">{codeSection ? <Code /> : <MessageCircle />}</div>
        <div className="min-w-0 flex-1"><Button variant="link" className="h-auto p-0 text-left whitespace-normal break-words text-lg font-bold" onClick={() => setSelected(post)}>{post.title}</Button>
          <RichText className="text-sm text-muted-foreground mt-1 line-clamp-2">{post.body}</RichText>
          <div className="mt-2 text-xs text-muted-foreground">{profiles[post.user_id]?.username ? <Link to={`/users/${profiles[post.user_id].username}`} className="text-primary">@{profiles[post.user_id].username}</Link> : 'Community member'} · {new Date(post.created_at).toLocaleDateString()}</div>
        </div>
      </article>)}
    </div>}
    <Dialog open={creating} onOpenChange={setCreating}><DialogContent className="max-h-[85dvh] overflow-y-auto"><DialogHeader><DialogTitle>{section === 'game-jams' ? 'New game jam' : 'New post'}</DialogTitle></DialogHeader>
      <form className="space-y-4" onSubmit={e => { e.preventDefault(); publish(); }}>
        <label className="block text-sm font-semibold">Title<input required maxLength={120} value={title} onChange={e => setTitle(e.target.value)} className={fieldClass + ' mt-1'} /></label>
        <div className="block text-sm font-semibold"><span>{section === 'game-jams' ? 'Theme, dates and rules' : 'Description'}</span><RichTextEditor className="mt-1" value={body} maxLength={10000} onChange={setBody} aria-label="Post description" /></div>
        {codeSection && <label className="block text-sm font-semibold">JavaScript<textarea value={javascript} maxLength={100000} onChange={e => setJavascript(e.target.value)} placeholder="Paste JavaScript…" className={fieldClass + ' mt-1 min-h-48 font-mono'} spellCheck={false} /></label>}
        <Button type="submit" disabled={busy || !title.trim()}><Send />Publish</Button>
      </form>
    </DialogContent></Dialog>
    <Dialog open={Boolean(selected)} onOpenChange={open => { if (!open) setSelected(null); }}><DialogContent className="max-w-2xl max-h-[85dvh] overflow-y-auto">
      <DialogHeader><DialogTitle className="pr-6 break-words">{selected?.title}</DialogTitle></DialogHeader>
      {selected && <><RichText className="text-sm">{selected.body}</RichText>{selected.javascript && <><pre className="overflow-x-auto max-h-80 rounded-md bg-muted p-4 text-xs"><code>{selected.javascript}</code></pre><Button variant="outline" onClick={async () => { try { await navigator.clipboard.writeText(selected.javascript); toast.success('JavaScript copied'); } catch { toast.error('Could not copy JavaScript'); } }}><Code />Copy JavaScript</Button></>}
        {user?.id === selected.user_id && <Button variant="ghost" className="text-destructive" onClick={() => remove(selected.id)}><Trash2 />Delete post</Button>}
        <Comments postId={selected.id} />
      </>}
    </DialogContent></Dialog>
  </main></div>;
}
