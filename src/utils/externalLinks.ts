// Abre una URL externa en una pestaña nueva. Único punto de la app que
// invoca window.open — reutilizado por canales multi-entrada y ubicaciones,
// para no olvidar los flags de seguridad en ninguno de esos sitios.
export const openExternalUrl = (url: string): void => {
  if (!url) return;
  window.open(url, "_blank", "noopener,noreferrer");
};

// Mismo tope que `Branch.address` en el backend.
export const LOCATION_URL_MAX_LENGTH = 2048;

/**
 * Una ubicación es cualquier enlace HTTPS válido (Google Maps de cualquier
 * país, Apple Maps, Waze…). Solo HTTPS: descarta `javascript:` y `http:`.
 * Chequeo rápido para el formulario: el backend (`is_valid_location_url`)
 * es la validación definitiva.
 */
export const isValidLocationUrl = (value: string): boolean => {
  if (!value || value.length > LOCATION_URL_MAX_LENGTH) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:";
  } catch {
    return false;
  }
};
