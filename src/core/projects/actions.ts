"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { noticeQuery } from "@/shared/notices";
import { dbError, type FormState, parseForm } from "@/shared/forms";
import { requireUser } from "@/shared/supabase/server";
import { newProjectSchema, projectSchema } from "./schema";

export async function createProject(
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const supabase = await requireUser();
  const { data, state } = parseForm(newProjectSchema, formData);
  if (state) return state;

  const { data: row, error } = await supabase
    .from("research_projects")
    .insert(data)
    .select("id")
    .single();
  if (error) return dbError(error);
  redirect(`/projects/${row.id}${noticeQuery("proyecto-creado")}`);
}

export async function updateProject(
  id: string,
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const supabase = await requireUser();
  const { data, state } = parseForm(projectSchema, formData);
  if (state) return state;

  const { error } = await supabase
    .from("research_projects")
    .update(data)
    .eq("id", id)
    .select("id")
    .single();
  if (error) return dbError(error);
  refresh();
  return { ok: true, message: "Proyecto guardado.", stamp: true };
}

// Only an empty project: the database refuses one with data, and its key is never reused.
export async function deleteProject(id: string): Promise<FormState> {
  const supabase = await requireUser();
  const { error } = await supabase
    .from("research_projects")
    .delete()
    .eq("id", id)
    .select("id")
    .single();
  if (error) return dbError(error);
  redirect(`/${noticeQuery("proyecto-borrado")}`);
}
