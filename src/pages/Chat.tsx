import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Send, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import Header from '@/components/Header';
import CommunityNav from '@/components/CommunityNav';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { canReadChat, sendMessage } from '@/lib/community';
import { supabase } from '@/integrations/supabase/client';
import { getProfilesByUserIds, type Profile } from '@/lib/profiles';
import RichText from '@/components/RichText';
import RichTextEditor from '@/components/RichTextEditor';

type Message = { id: string; user_id: string; body: string; created_at: string };
export default function Chat() {
  const { user, loading: authLoading } = useAuth();
  const [channel, setChannel] = useState<'help' | 'general'>('help');
  const [rows, setRows] = useState<Message[]>([]);
  const [profiles, setProfiles] = useState<Record<string, Profile>>({});
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    if (!canReadChat(user?.id)) { setRows([]); return; }
    const { data, error } = await supabase.from('chat_messages').select('id,user_id,body,created_at').eq('channel', channel).order('created_at', { ascending: false }).limit(100);
    if (error) { toast.error(error.message); setLoading(false); return; }
    setRows((data || []).reverse()); setProfiles(await getProfilesByUserIds((data || []).map(row => row.user_id))); setLoading(false);
  }, [user?.id, channel]);
  useEffect(() => { setRows([]); setLoading(true); load(); const timer = window.setInterval(load, 10000); return () => window.clearInterval(timer); }, [load]);
  const submit = async () => {
    setBusy(true);
    try { await sendMessage(channel, body); setBody(''); await load(); }
    catch (e) { toast.error(e instanceof Error ? e.message : 'Could not send message.'); }
    finally { setBusy(false); }
  };
  const remove = async (id: string) => { const { error } = await supabase.from('chat_messages').delete().eq('id', id); if (error) toast.error(error.message); else await load(); };
  return <div className="min-h-screen bg-background"><Header /><main className="container max-w-5xl mx-auto px-4 py-6"><CommunityNav /><h2 className="font-heading text-2xl font-extrabold mb-5">Chat</h2>
    {authLoading ? <p>Loading…</p> : !user ? <div className="py-10"><p className="text-muted-foreground mb-4">Sign in to join CattyMod Help and General Chat.</p><Button asChild><Link to="/auth">Sign in</Link></Button></div> : <>
      <div className="flex gap-2 mb-4" role="group" aria-label="Chat channels">{(['help', 'general'] as const).map(id => <Button key={id} variant={channel === id ? 'secondary' : 'outline'} aria-pressed={channel === id} onClick={() => { setChannel(id); setBody(''); }}>{id === 'help' ? 'CattyMod Help' : 'General Chat'}</Button>)}</div>
      <div className="border-y border-border max-h-[50dvh] min-h-48 overflow-y-auto py-4 space-y-5" aria-live="polite">
        {loading ? <p className="text-muted-foreground">Loading messages…</p> : rows.length === 0 ? <p className="text-muted-foreground">No messages yet.</p> : rows.map(row => <article key={row.id} className="flex gap-3 items-start"><div className="flex-1 min-w-0"><div className="flex gap-2 flex-wrap items-baseline">{profiles[row.user_id]?.username ? <Link className="text-sm font-bold text-primary" to={`/users/${profiles[row.user_id].username}`}>@{profiles[row.user_id].username}</Link> : <span className="text-sm font-bold">Community member</span>}<time className="text-xs text-muted-foreground">{new Date(row.created_at).toLocaleString()}</time></div><RichText className="text-sm mt-1">{row.body}</RichText></div>{row.user_id === user.id && <Button variant="ghost" size="icon" title="Delete message" aria-label="Delete message" onClick={() => remove(row.id)}><Trash2 /></Button>}</article>)}
      </div>
      <form className="mt-4 flex items-end gap-3" onSubmit={e => { e.preventDefault(); submit(); }}><RichTextEditor className="min-w-0 flex-1" aria-label="Message" placeholder={channel === 'help' ? 'Ask about CattyMod…' : 'Write a message…'} maxLength={2000} value={body} onChange={setBody} /><Button type="submit" disabled={busy || !body.trim()} aria-label="Send message" title="Send message" size="icon"><Send /></Button></form>
    </>}
  </main></div>;
}
