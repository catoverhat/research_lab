// What the product pages read. Writes are in actions.ts: a Server Action is a public endpoint.
import { productLabel } from "@/shared/format";
import { type Client, must } from "@/shared/supabase/server";

/** Every product with its name as shown, its ingredient and its latest price; and the ingredient names for the new-product form. */
export async function loadProducts(supabase: Client) {
  const [products, latest, ingredients] = await Promise.all([
    supabase
      .from("products")
      .select("id, brand, name, package_size, unit, ingredients(name)")
      .order("brand")
      .order("name")
      .order("package_size"),
    supabase
      .from("v_product_unit_cost")
      .select("product_id, price, currency, observed_on, supplier, unit_cost"),
    supabase.from("ingredients").select("name").order("name"),
  ]);
  const latestByProduct = new Map(must(latest).map((p) => [p.product_id, p]));
  return {
    products: must(products).map((p) => ({
      ...p,
      label: productLabel(p),
      ingredient: p.ingredients?.name ?? null,
      price: latestByProduct.get(p.id),
    })),
    ingredientNames: must(ingredients).map((i) => i.name),
  };
}

/**
 * One product with its prices (newest first, each with its notes; the voided ones included, marked) and the names its forms offer;
 * null when it does not exist.
 */
export async function loadProduct(supabase: Client, productId: string) {
  const [product, history, extras, ingredients, suppliers] = await Promise.all([
    supabase
      .from("products")
      .select(
        "*, ingredients(name), product_prices(count), formulation_ingredients(formulations(id, code, version, project_id, experiments(status)))",
      )
      .eq("id", productId)
      .maybeSingle(),
    supabase
      .from("v_price_history")
      .select(
        "price_id, price, currency, observed_on, supplier, in_stock, unit_cost, voided_on, void_reason",
      )
      .eq("product_id", productId)
      .order("observed_on", { ascending: false })
      .order("created_at", { ascending: false })
      .order("price_id"),
    // The view has no notes; they come per price.
    supabase
      .from("product_prices")
      .select("id, notes")
      .eq("product_id", productId),
    supabase.from("ingredients").select("name").order("name"),
    supabase.from("suppliers").select("name").order("name"),
  ]);
  const p = must(product);
  if (!p) return null;
  const extrasById = new Map(must(extras).map((e) => [e.id, e]));
  return {
    product: p,
    prices: must(history).map((h) => {
      const extra = h.price_id ? extrasById.get(h.price_id) : undefined;
      return {
        ...h,
        notes: extra?.notes ?? null,
      };
    }),
    ingredientNames: must(ingredients).map((i) => i.name),
    supplierNames: must(suppliers).map((s) => s.name),
    // The recipes that use it (the reason it cannot be deleted), with their experiments' statuses.
    recipes: p.formulation_ingredients
      .flatMap((r) => (r.formulations ? [r.formulations] : []))
      .sort(
        (a, b) => a.code.localeCompare(b.code, "es") || a.version - b.version,
      ),
  };
}

/** What the capture form offers: the supplier names, and the number the next capture will likely get (the base assigns it). */
export async function loadCaptureForm(supabase: Client) {
  const [suppliers, last] = await Promise.all([
    supabase.from("suppliers").select("name").order("name"),
    supabase
      .from("product_captures")
      .select("number")
      .order("number", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);
  return {
    supplierNames: must(suppliers).map((s) => s.name),
    nextNumber: (must(last)?.number ?? 0) + 1,
  };
}

/** Every capture, newest first, with the product it became. */
export async function loadCaptures(supabase: Client) {
  const rows = must(
    await supabase
      .from("product_captures")
      .select(
        "id, number, name, supplier, notes, photo_count, status, outcome_note, created_at, products(id, brand, name, package_size, unit)",
      )
      .order("created_at", { ascending: false })
      .order("id"),
  );
  return rows.map(({ products, ...c }) => ({
    ...c,
    product: products && { id: products.id, label: productLabel(products) },
  }));
}

/** The captures the notice on Productos counts: pending, to review, and uploads that may not have finished. */
export async function loadCaptureNotice(supabase: Client) {
  return must(
    await supabase
      .from("product_captures")
      .select("status, created_at")
      .in("status", ["uploading", "pending", "needs_review"]),
  );
}

/** Every supplier with how many prices it has, voided ones included (with any, it cannot be deleted: it is merged). */
export async function loadSuppliers(supabase: Client) {
  const rows = must(
    await supabase
      .from("suppliers")
      .select("id, name, product_prices(count)")
      .order("name"),
  );
  return rows.map(({ product_prices, ...s }) => ({
    ...s,
    prices: product_prices[0]?.count ?? 0,
  }));
}
