import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function getUsuarioActual(): Promise<{ id: string; email: string } | null> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user?.email) return null;
  return { id: data.user.id, email: data.user.email };
}
