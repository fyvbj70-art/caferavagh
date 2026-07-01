import { createClient } from '@supabase/supabase-js';

// @ts-ignore
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || 'https://gefihjfqvsumpmxxmahd.supabase.co';
// @ts-ignore
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdlZmloamZxdnN1bXBteHhtYWhkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODExOTkxMzksImV4cCI6MjA5Njc3NTEzOX0._ebf_UjcPBA21UJb1nUOv7c2yOYBoPnTenWi9t-JvpE';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

export function generateUUID(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    try {
      return crypto.randomUUID();
    } catch (e) {
      // Fallback if randomUUID fails or is unavailable
    }
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}
