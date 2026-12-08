/**
 * Whether a rejected Server Action call failed on the network (no connection, server unreachable).
 * `fetch` rejects with a TypeError, worded per browser: Chromium «Failed to fetch», Firefox
 * «NetworkError when attempting to fetch resource.», Safari «Load failed». An error the server threw
 * reaches the client as a plain Error with a digest, so it is not matched and still reaches `error.tsx`.
 */
export const isNetworkError = (error: unknown) =>
  error instanceof TypeError &&
  /failed to fetch|networkerror|load failed|network connection/i.test(
    error.message,
  );

export const NO_CONNECTION =
  "Parece que no hay conexión: no se pudo confirmar el envío. Lo que llenaste sigue aquí; vuelve a pulsar el botón cuando la recuperes.";
