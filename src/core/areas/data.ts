import { must, type Client } from "@/shared/supabase/server";

/** The owner's areas, by name. */
export async function listAreas(supabase: Client) {
  return must(await supabase.from("areas").select("id, name").order("name"));
}
