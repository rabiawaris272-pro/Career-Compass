import { createClient } from '@supabase/supabase-js';

export const SUPABASE_URL = 'https://hyurhtruhiuxchdepfzn.supabase.co';
export const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_RHOGJz3sqZA1_W-l-NPCyg_MGaNOOf4';

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

export interface SupabaseErrorLike {
  message?: string;
  code?: string;
  details?: string | null;
  hint?: string | null;
  status?: number;
}

export function formatSupabaseError(context: string, error: SupabaseErrorLike | unknown): string {
  if (!error) return `${context}: Unknown Supabase error`;
  if (typeof error === 'string') return `${context}: ${error}`;
  const err = error as SupabaseErrorLike;
  const parts = [err.message || 'Request failed'];
  if (err.code) parts.push(`code: ${err.code}`);
  if (err.status) parts.push(`status: ${err.status}`);
  if (err.details) parts.push(err.details);
  if (err.hint) parts.push(`hint: ${err.hint}`);
  return `${context} — ${parts.join(' | ')}`;
}
