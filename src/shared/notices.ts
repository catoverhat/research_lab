// What a page says after an action redirected to it (created, deleted): a closed list, so the URL
// carries a key (`?aviso=producto-creado`) and never text that someone could put there.
export const NOTICES = {
  "producto-creado": "Producto creado.",
  "producto-borrado": "Producto borrado.",
  "proyecto-creado": "Proyecto creado.",
  "proyecto-borrado": "Proyecto borrado.",
  "experimento-creado": "Experimento creado.",
  "experimento-borrado": "Experimento borrado.",
  "receta-creada": "Receta creada.",
  "version-creada": "Versión nueva creada.",
  "version-borrada": "Versión borrada.",
} as const;

export type NoticeKey = keyof typeof NOTICES;

/** The text of a key, or undefined for anything that is not one (`__proto__`, `constructor`, null…). */
export const noticeText = (key: string | null): string | undefined =>
  key !== null && Object.hasOwn(NOTICES, key)
    ? NOTICES[key as NoticeKey]
    : undefined;

/**
 * The query of a redirect with its notice. A suffix, not a function of the whole path: typed routes
 * cannot be composed generically (without `as Route`), but a template literal of a path and this
 * suffix keeps its literal type, so a typo in the path or in the key fails in `pnpm typecheck`:
 * `redirect(`/products/${id}${noticeQuery("producto-creado")}`)`.
 */
export const noticeQuery = <K extends NoticeKey>(key: K): `?aviso=${K}` =>
  `?aviso=${key}`;
