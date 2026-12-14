import { hasLiveSession, sourceKey } from "./session";
import { storageGet, storageSet } from "./storage";
import type { AnalyticsSource } from "./types";

export const SOURCE_PARAM = "mk_source";

export const ANALYTICS_SOURCES: readonly AnalyticsSource[] = [
  "public_link",
  "qr",
  "ar_qr",
];

export const isAnalyticsSource = (value: unknown): value is AnalyticsSource =>
  typeof value === "string" &&
  (ANALYTICS_SOURCES as readonly string[]).includes(value);

// Lee la fuente actual sin consumir el query param ni alterar la sesión. Sirve
// para decidir UI antes de que el cliente de analytics cree/resuelva la sesión.
// Una fuente guardada de una sesión vencida no cuenta: analytics la descartará
// al rotar la sesión, así que la UI debe tratarla igual (Link).
export const peekSource = (
  businessId: string,
  now: number = Date.now(),
): AnalyticsSource => {
  try {
    const param = new URLSearchParams(window.location.search).get(SOURCE_PARAM);
    if (isAnalyticsSource(param)) return param;
  } catch {
    /* sigue con lo guardado */
  }
  if (!hasLiveSession(businessId, now)) return "public_link";
  const stored = storageGet(sourceKey(businessId));
  return isAnalyticsSource(stored) ? stored : "public_link";
};

// Agrega ?mk_source=<fuente> a una URL pública (compartir/copiar/QR).
export const withSourceParam = (url: string, source: AnalyticsSource): string => {
  const parsed = new URL(url);
  parsed.searchParams.set(SOURCE_PARAM, source);
  return parsed.toString();
};

// Quita mk_source de la URL visible sin recargar ni tocar el estado del router.
const stripSourceParam = () => {
  try {
    const url = new URL(window.location.href);
    if (!url.searchParams.has(SOURCE_PARAM)) return;
    url.searchParams.delete(SOURCE_PARAM);
    window.history.replaceState(
      window.history.state,
      "",
      `${url.pathname}${url.search}${url.hash}`,
    );
  } catch {
    /* opcional */
  }
};

// Fuente de la sesión actual del negocio: mk_source válido (se persiste y se
// quita de la URL) > fuente ya guardada para la sesión > Link. Solo los QR (el del
// negocio y el del visor AR) traen una señal explícita; navegación directa,
// favoritos o un mk_source desconocido son Link. El referrer no se usa ni se guarda.
export const resolveSource = (businessId: string): AnalyticsSource => {
  try {
    const param = new URLSearchParams(window.location.search).get(SOURCE_PARAM);
    if (param !== null) {
      stripSourceParam();
      if (isAnalyticsSource(param)) {
        storageSet(sourceKey(businessId), param);
        return param;
      }
    }
  } catch {
    /* sigue con lo guardado */
  }
  const stored = storageGet(sourceKey(businessId));
  if (isAnalyticsSource(stored)) return stored;
  storageSet(sourceKey(businessId), "public_link");
  return "public_link";
};
