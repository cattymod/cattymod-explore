import { z } from 'zod';
import { supabase } from '@/integrations/supabase/client';

export const SECTIONS = [
  { id: 'jr', label: 'CattyMod Jr Projects' },
  { id: 'game-jams', label: 'Game Jams' },
  { id: 'extensions', label: 'Extensions' },
  { id: 'custom-mods', label: 'Custom Mods' },
  { id: 'feedback', label: 'Feedback' },
] as const;
export const messageSchema = z.string().trim().min(1, 'Write a message first.').max(2000, 'Messages must be 2,000 characters or fewer.');
export const postSchema = z.object({
  title: z.string().trim().min(1, 'A title is required.').max(120),
  body: z.string().trim().max(10000),
  javascript: z.string().max(100000),
  section: z.enum(['game-jams', 'extensions', 'custom-mods', 'feedback']),
});
export function canReadChat(userId?: string | null) { return Boolean(userId); }
export async function requireUser() {
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) throw new Error('Please sign in first.');
  return data.user.id;
}
export async function createPost(input: z.input<typeof postSchema>) {
  const row = postSchema.parse(input);
  const user_id = await requireUser();
  const { error } = await supabase.from('community_posts').insert({ title: row.title || '', section: row.section || '', body: row.body, javascript: row.javascript, user_id });
  if (error) throw error;
}
export async function sendMessage(channel: 'help' | 'general', body: string) {
  const validated = messageSchema.parse(body);
  const user_id = await requireUser();
  const { error } = await supabase.from('chat_messages').insert({ channel, body: validated, user_id });
  if (error) throw error;
}
