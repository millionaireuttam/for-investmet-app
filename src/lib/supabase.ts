import { createClient } from "@supabase/supabase-js";

/**
 * Supabase client for the "for investment trial" project.
 * Uses the publishable key (safe for browser use; access is governed by Row Level Security).
 */
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export const supabaseConfigured = !!(url && key);

export const supabase = supabaseConfigured ? createClient(url!, key!) : null;
