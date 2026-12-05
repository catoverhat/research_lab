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
 * One product with its prices (newest first, each with its notes and source URL) and the names its forms offer;
 * null when it does not exist.
 */
export async function loadProduct(supabase: Client, productId: string) {
  const [product, history, extras, ingredients, suppliers] = await Promise.all([
    supabase
      .from("products")
      .select(
        "*, ingredients(name), product_prices(count), formulation_ingredients(count)",
      )
      .eq("id", productId)
      .maybeSingle(),
    supabase
      .from("v_price_history")
      .select(
        "price_id, price, currency, observed_on, supplier, in_stock, unit_cost",
      )
      .eq("product_id", productId)
      .order("observed_on", { ascending: false })
      .order("created_at", { ascending: false })
      .order("price_id"),
    // The view has no notes or source; they come per price.
    supabase
      .from("product_prices")
      .select("id, notes, sources(url)")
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
        url: extra?.sources?.url ?? null,
      };
    }),
    ingredientNames: must(ingredients).map((i) => i.name),
    supplierNames: must(suppliers).map((s) => s.name),
  };
}
