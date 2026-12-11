import { describe, it, expect, vi } from 'vitest';
vi.mock('@/integrations/supabase/client', () => ({ supabase: {} }));
import { canReadChat, messageSchema, postSchema, SECTIONS } from './community';

describe('community rules', () => {
  it('requires login to read Help and General Chat', () => {
    expect(canReadChat(null)).toBe(false);
    expect(canReadChat(undefined)).toBe(false);
    expect(canReadChat('signed-in-user')).toBe(true);
  });
  it('rejects empty comments and chat messages', () => {
    expect(messageSchema.safeParse('   ').success).toBe(false);
    expect(messageSchema.parse(' Hello ')).toBe('Hello');
  });
  it('supports each requested public community section', () => {
    expect(SECTIONS.map(s => s.id)).toEqual(['jr', 'game-jams', 'extensions', 'custom-mods', 'feedback']);
    for (const section of ['game-jams', 'extensions', 'custom-mods', 'feedback']) {
      expect(postSchema.safeParse({ section, title: 'My post', body: '', javascript: '' }).success).toBe(true);
    }
    expect(postSchema.safeParse({ section: 'invalid', title: 'Post', body: '', javascript: '' }).success).toBe(false);
  });
  it('keeps pasted JavaScript as unchanged text', () => {
    const javascript = 'window.example = "test";';
    expect(postSchema.parse({ section: 'extensions', title: 'Extension', body: '', javascript }).javascript).toBe(javascript);
  });
});
