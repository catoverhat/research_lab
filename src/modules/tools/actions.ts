"use server";

import { refresh } from "next/cache";
import { dbError, type FormState, parseForm } from "@/shared/forms";
import { requireUser } from "@/shared/supabase/server";
import { decisionSchema } from "./schema";

/** The user's decision on an evaluation. No decision means no date; the database rejects a decision without one. */
export async function updateDecision(
  id: string,
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const supabase = await requireUser();
  const { data, state } = parseForm(decisionSchema, formData);
  if (state) return state;

  const { error } = await supabase
    .from("tool_evaluations")
    .update({
      decision: data.decision,
      decided_on: data.decision ? data.decided_on : null,
    })
    .eq("id", id)
    .select("id")
    .single();
  if (error) return dbError(error);
  refresh();
  return { ok: true, message: "Decisión guardada.", stamp: true };
}
