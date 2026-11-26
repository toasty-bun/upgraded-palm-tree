import { createClient } from "@supabase/supabase-js";

// Values come from .env.local (local dev) or Render environment variables.
// The anon key is safe in frontend code: it can only do what your Row Level
// Security policies allow.
const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabaseReady = Boolean(url && anonKey);

export const supabase = supabaseReady ? createClient(url, anonKey) : null;
