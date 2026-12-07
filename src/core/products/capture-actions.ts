"use server";
// Product captures (docs/product-capture.md). The browser uploads the photos straight to the bucket
// (a phone photo is larger than a Server Action accepts); these actions create the capture, close it
// and delete it. The rules of its states live in the base (guard_capture_status).

import { refresh } from "next/cache";
import { z } from "zod";
import { dbError, type FormState, parseForm } from "@/shared/forms";
import { type Client, requireUser } from "@/shared/supabase/server";
import { CAPTURE_BUCKET } from "./capture-photo";
import { captureSchema } from "./schema";

const captureId = z.guid();

/** The user's folder in the bucket: the storage policies only let each user into their own. */
async function ownerFolder(supabase: Client) {
  const { data } = await supabase.auth.getClaims();
  return data?.claims.sub ?? null;
}

/**
 * The photos in a capture's folder: all of them, the newest of each slot, and the older ones a retry
 * left behind (foto-1.png replaced by foto-1.jpg).
 */
async function photosOf(supabase: Client, folder: string) {
  const { data, error } = await supabase.storage
    .from(CAPTURE_BUCKET)
    .list(folder, { sortBy: { column: "updated_at", order: "desc" } });
  const all = (data ?? [])
    .filter((f) => /^foto-[1-3]\./.test(f.name))
    .map((f) => ({ slot: f.name.slice(0, 6), path: `${folder}/${f.name}` }));
  const newest = new Map<string, string>();
  for (const { slot, path } of all)
    if (!newest.has(slot)) newest.set(slot, path);
  const kept = new Set(newest.values());
  return {
    all: all.map((f) => f.path),
    newest: [...kept],
    stale: all.map((f) => f.path).filter((path) => !kept.has(path)),
    error,
  };
}

/** Creates a capture, still uploading, and says where its photos go. */
export async function startCapture(
  formData: FormData,
): Promise<
  | { id: string; number: number; name: string | null; folder: string }
  | NonNullable<FormState>
> {
  const supabase = await requireUser();
  const { data, state } = parseForm(captureSchema, formData);
  if (state) return state;
  const owner = await ownerFolder(supabase);
  if (!owner) return { error: "La sesión caducó: vuelve a entrar." };

  const { data: row, error } = await supabase
    .from("product_captures")
    .insert(data)
    .select("id, number, name")
    .single();
  if (error) return dbError(error);
  return { ...row, folder: `${owner}/${row.id}` };
}

/** Closes the upload: the capture becomes pending with the photos that are in the bucket, whatever the browser says. */
export async function finishCapture(
  id: string,
): Promise<NonNullable<FormState>> {
  const supabase = await requireUser();
  const owner = await ownerFolder(supabase);
  if (!owner || !captureId.safeParse(id).success)
    return { error: "No se pudo guardar: la captura no es válida." };

  const { newest, stale, error } = await photosOf(supabase, `${owner}/${id}`);
  if (error) return { error: `No se pudo guardar: ${error.message}` };
  if (newest.length === 0)
    return {
      error:
        "No llegó ninguna foto. Revisa la conexión y vuelve a pulsar «Guardar captura».",
    };
  // One photo per slot: the agent reads the folder as it is.
  if (stale.length > 0) {
    const { error: removeError } = await supabase.storage
      .from(CAPTURE_BUCKET)
      .remove(stale);
    if (removeError)
      return { error: `No se pudo guardar: ${removeError.message}` };
  }

  const { error: updateError } = await supabase
    .from("product_captures")
    .update({ status: "pending", photo_count: newest.length })
    .eq("id", id);
  if (updateError) return dbError(updateError);
  return { ok: true };
}

/**
 * Deletes a capture that was not processed: the row first, in one statement that skips a processed
 * one (the record of where its product came from, with its photos), then its photos. If the photos
 * fail, they stay as a folder without a row, which the agent reports.
 */
export async function deleteCapture(id: string): Promise<FormState> {
  const supabase = await requireUser();
  const owner = await ownerFolder(supabase);
  if (!owner || !captureId.safeParse(id).success)
    return { error: "La captura no es válida." };

  const { data: deleted, error: deleteError } = await supabase
    .from("product_captures")
    .delete()
    .eq("id", id)
    .neq("status", "processed")
    .select("id");
  if (deleteError) return dbError(deleteError);
  if (deleted.length === 0)
    return {
      error:
        "Esa captura ya no existe o ya se procesó: una procesada no se borra, es el registro de su producto.",
    };
  refresh();

  const { all, error } = await photosOf(supabase, `${owner}/${id}`);
  const { error: removeError } =
    all.length > 0
      ? await supabase.storage.from(CAPTURE_BUCKET).remove(all)
      : { error: null };
  if (error || removeError)
    return {
      error:
        "La captura se borró, pero sus fotos no: siguen en el bucket y el agente las verá como una carpeta sin captura.",
    };
  return { ok: true };
}
