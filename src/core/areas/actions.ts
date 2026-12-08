"use server";

import { refresh } from "next/cache";
import { dbError, type FormState, parseForm } from "@/shared/forms";
import { requireUser } from "@/shared/supabase/server";
import { areaSchema, renameAreaSchema } from "./schema";

export async function createArea(
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const supabase = await requireUser();
  const { data, state } = parseForm(areaSchema, formData);
  if (state) return state;

  const { error } = await supabase.from("areas").insert(data);
  if (error) return dbError(error);
  refresh();
  return { ok: true, message: "Área creada." };
}

export async function renameArea(
  id: string,
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const supabase = await requireUser();
  const { data, state } = parseForm(renameAreaSchema, formData);
  if (state) return state;

  // .select().single(): zero rows (not yours, or gone) is an error, not a false "saved".
  const { error } = await supabase
    .from("areas")
    .update(data)
    .eq("id", id)
    .select("id")
    .single();
  if (error) return dbError(error);
  refresh();
  return { ok: true, message: "Área renombrada.", stamp: true };
}

/** The database refuses to delete an area that still has projects. */
export async function deleteArea(id: string): Promise<FormState> {
  const supabase = await requireUser();
  const { error } = await supabase
    .from("areas")
    .delete()
    .eq("id", id)
    .select("id")
    .single();
  if (error) return dbError(error);
  refresh();
  return { ok: true, message: "Área borrada." };
}
