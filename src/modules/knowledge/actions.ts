"use server";

import { refresh } from "next/cache";
import { dbError, type FormState, parseForm } from "@/shared/forms";
import { type Client, requireUser } from "@/shared/supabase/server";
import { applicationSchema, decisionSchema, outcomeSchema } from "./schema";

type Changes = {
  chosen_option_id?: string | null;
  decision?: string | null;
  decided_on?: string | null;
  review_on?: string | null;
  applied_in?: string | null;
  applied_on?: string | null;
  outcome?: string | null;
  outcome_notes?: string | null;
  checked_on?: string | null;
};

// The order (decision, application, outcome) and the date pairs are rules of the database: a refusal reaches the form through dbError.
async function update(
  supabase: Client,
  id: string,
  changes: Changes,
  message: string,
  stamp = false,
): Promise<FormState> {
  const { error } = await supabase
    .from("knowledge_questions")
    .update(changes)
    .eq("id", id)
    .select("id")
    .single();
  if (error) return dbError(error);
  refresh();
  return { ok: true, message, stamp };
}

/** The user's decision. No decision means no option and no date; the review date is independent. */
export async function saveDecision(
  id: string,
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const supabase = await requireUser();
  const { data, state } = parseForm(decisionSchema, formData);
  if (state) return state;
  return update(
    supabase,
    id,
    {
      decision: data.decision,
      decided_on: data.decision ? data.decided_on : null,
      chosen_option_id: data.decision ? data.chosen_option_id : null,
      review_on: data.review_on,
    },
    "Decisión guardada.",
    true,
  );
}

export async function saveApplication(
  id: string,
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const supabase = await requireUser();
  const { data, state } = parseForm(applicationSchema, formData);
  if (state) return state;
  return update(supabase, id, data, "Aplicación guardada.", true);
}

export async function removeApplication(id: string): Promise<FormState> {
  return update(
    await requireUser(),
    id,
    {
      applied_in: null,
      applied_on: null,
    },
    "Aplicación quitada.",
  );
}

export async function saveOutcome(
  id: string,
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const supabase = await requireUser();
  const { data, state } = parseForm(outcomeSchema, formData);
  if (state) return state;
  return update(supabase, id, data, "Resultado guardado.", true);
}

export async function removeOutcome(id: string): Promise<FormState> {
  return update(
    await requireUser(),
    id,
    {
      outcome: null,
      outcome_notes: null,
      checked_on: null,
    },
    "Resultado quitado.",
  );
}
