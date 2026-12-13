import { describe, expect, it } from 'vitest';
import { isSupabaseConfigured } from '../lib/supabase';

describe('Supabase configuration', () => {
  it('does not claim to be live without public project settings', () => {
    if (!import.meta.env.VITE_SUPABASE_URL || !import.meta.env.VITE_SUPABASE_ANON_KEY) {
      expect(isSupabaseConfigured).toBe(false);
    }
  });
});
