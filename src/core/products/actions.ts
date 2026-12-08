"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { noticeQuery } from "@/shared/notices";
import { money } from "@/shared/format";
import { dbError, type FormState, parseForm } from "@/shared/forms";
import { type Client, requireUser } from "@/shared/supabase/server";
import {
  mergeSuppliersSchema,
  priceSchema,
  productSchema,
  renameSupplierSchema,
  voidPriceSchema,
} from "./schema";

/**
 * Id of the ingredient with that name, creating it if needed (names are unique per owner).
 * If the product write after it fails, the ingredient stays: a reusable name, not half-written data.
 */
async function ingredientId(supabase: Client, name: string | null) {
  if (!name) return { id: null, error: null };
  const { data, error } = await supabase
    .from("ingredients")
    .upsert({ name }, { onConflict: "owner_id,name" })
    .select("id")
    .single();
  return { id: data?.id ?? null, error };
}

export async function createProduct(
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const supabase = await requireUser();
  const { data, state } = parseForm(productSchema, formData);
  if (state) return state;

  const { ingredient, ...product } = data;
  const ingredientRow = await ingredientId(supabase, ingredient);
  if (ingredientRow.error) return dbError(ingredientRow.error);

  const { data: row, error } = await supabase
    .from("products")
    .insert({ ...product, ingredient_id: ingredientRow.id })
    .select("id")
    .single();
  if (error) return dbError(error);
  redirect(`/products/${row.id}${noticeQuery("producto-creado")}`);
}

// The database keeps the size and unit of a product in use (trigger lock_used_product_presentation).
export async function updateProduct(
  id: string,
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const supabase = await requireUser();
  const { data, state } = parseForm(productSchema, formData);
  if (state) return state;

  const { ingredient, ...product } = data;
  const ingredientRow = await ingredientId(supabase, ingredient);
  if (ingredientRow.error) return dbError(ingredientRow.error);

  const { error } = await supabase
    .from("products")
    .update({ ...product, ingredient_id: ingredientRow.id })
    .eq("id", id);
  if (error) return dbError(error);
  refresh();
  return { ok: true, message: "Producto guardado.", stamp: true };
}

export async function deleteProduct(id: string): Promise<FormState> {
  const supabase = await requireUser();
  const { error } = await supabase.from("products").delete().eq("id", id);
  if (error) return dbError(error);
  redirect(`/products${noticeQuery("producto-borrado")}`);
}

// A price is never edited or deleted (the database refuses both): a wrong one is voided with its
// reason (voidPrice) and the right one is added. add_product_price stores the price and its supplier in one transaction.
export async function addPrice(
  productId: string,
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const supabase = await requireUser();
  const { data, state } = parseForm(priceSchema, formData);
  if (state) return state;

  const { error } = await supabase.rpc("add_product_price", {
    p_product_id: productId,
    p_price: data.price,
    p_observed_on: data.observed_on,
    // undefined leaves the SQL default (null): the argument is simply not sent.
    p_supplier: data.supplier ?? undefined,
    p_in_stock: data.in_stock ?? undefined,
    p_notes: data.notes ?? undefined,
  });
  if (error) return dbError(error);
  refresh();
  return { ok: true, message: `Precio añadido: ${money(data.price)}` };
}

// The database sets the date and keeps the void final (trigger guard_price_void); RLS hides a price that is not yours.
export async function voidPrice(
  priceId: string,
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const supabase = await requireUser();
  const { data, state } = parseForm(voidPriceSchema, formData);
  if (state) return state;

  const { error } = await supabase
    .from("product_prices")
    .update({ void_reason: data.void_reason })
    .eq("id", priceId)
    .select("id")
    .single();
  if (error) return dbError(error);
  refresh();
  return { ok: true, message: "Precio anulado." };
}

export async function renameSupplier(
  id: string,
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const supabase = await requireUser();
  const { data, state } = parseForm(renameSupplierSchema, formData);
  if (state) return state;

  const { error } = await supabase
    .from("suppliers")
    .update(data)
    .eq("id", id)
    .select("id")
    .single();
  if (error)
    return dbError(
      error,
      "Ya existe un proveedor con ese nombre: únelo con él.",
    );
  refresh();
  return { ok: true, message: "Proveedor renombrado.", stamp: true };
}

/** The database refuses to delete a supplier that has prices (voided ones too). */
export async function deleteSupplier(id: string): Promise<FormState> {
  const supabase = await requireUser();
  const { error } = await supabase
    .from("suppliers")
    .delete()
    .eq("id", id)
    .select("id")
    .single();
  if (error) return dbError(error);
  refresh();
  return { ok: true, message: "Proveedor borrado." };
}

// merge_suppliers moves every price of `fromId` and deletes it in one transaction.
export async function mergeSuppliers(
  fromId: string,
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const supabase = await requireUser();
  const { data, state } = parseForm(mergeSuppliersSchema, formData);
  if (state) return state;

  const { data: moved, error } = await supabase.rpc("merge_suppliers", {
    p_from: fromId,
    p_into: data.into,
  });
  if (error) return dbError(error);
  const { data: good } = await supabase
    .from("suppliers")
    .select("name")
    .eq("id", data.into)
    .single();
  refresh();
  return {
    ok: true,
    message: `Unidos: ${moved} ${moved === 1 ? "precio pasó" : "precios pasaron"} a «${good?.name ?? "el proveedor elegido"}».`,
  };
}
