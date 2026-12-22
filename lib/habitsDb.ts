import { supabase } from "./supabase";

export async function loadHabits(userId: string) {
  const { data, error } = await supabase
    .from("habits_store")
    .select("store")
    .eq("user_id", userId)
    .maybeSingle();
  // Only a missing row should trigger migration from this user's local cache.
  if (error) throw error;
  return data ? (data.store ?? {}) : null;
}

export async function saveHabits(userId: string, store: any) {
  const { error } = await supabase
    .from("habits_store")
    .upsert(
      { user_id: userId, store, updated_at: new Date().toISOString() },
      { onConflict: "user_id" }
    );
  if (error) console.error("saveHabits error:", error.message, error.code);
  return { error };
}
