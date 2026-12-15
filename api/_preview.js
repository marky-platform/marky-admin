const DEFAULT_DESCRIPTION =
  "Descubre este producto y más opciones en el catálogo de Marky.";
const DEFAULT_ORIGIN = "https://marky.one";
// Crawlers (WhatsApp/Facebook) give up after a few seconds: keep the backend
// call well under that so they always receive at least the generic preview.
const REQUEST_TIMEOUT_MS = 2500;
// Real product previews can be cached; the generic fallback must not be, or a
// transient API failure would stick in the CDN and in the crawler's own cache.
const PRODUCT_CACHE_CONTROL = "public, s-maxage=300, stale-while-revalidate=86400";
const FALLBACK_CACHE_CONTROL = "no-store";

const firstValue = (value) => (Array.isArray(value) ? value[0] : value);

const escapeHtml = (value) =>
  String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

const plainText = (value, fallback = "") => {
  const text = String(value ?? "")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return text || fallback;
};

const compactText = (value, fallback = "") => {
  const text = String(value ?? "").replace(/\s+/g, " ").trim();
  return text || fallback;
};

const absoluteHttpUrl = (value, base) => {
  if (!value) return undefined;
  try {
    const url = new URL(value, base);
    return url.protocol === "http:" || url.protocol === "https:"
      ? url.toString()
      : undefined;
  } catch {
    return undefined;
  }
};

const requestOrigin = (request) => {
  const forwardedHost = firstValue(request.headers["x-forwarded-host"]);
  const host = forwardedHost || firstValue(request.headers.host);
  const safeHost = /^[a-z0-9.-]+(?::\d+)?$/i.test(host || "")
    ? host
    : new URL(DEFAULT_ORIGIN).host;
  const forwardedProto = firstValue(request.headers["x-forwarded-proto"]);
  const protocol = forwardedProto === "http" ? "http" : "https";
  return `${protocol}://${safeHost}`;
};

// Business ids are normalized to [a-z0-9_-] (sanitizeBusinessId); anything else
// (`..`, slashes, dots) must never reach the backend URL, where it could be
// normalized into a different public endpoint.
const BUSINESS_ID_PATTERN = /^[a-z0-9_-]+$/i;
const isValidBusinessId = (value) =>
  typeof value === "string" && BUSINESS_ID_PATTERN.test(value);

const renderPreviewHtml = ({
  ogType,
  title,
  description,
  canonicalUrl,
  imageUrl,
}) => {
  const safeTitle = escapeHtml(title);
  const safeDescription = escapeHtml(description);
  const safeCanonicalUrl = escapeHtml(canonicalUrl);
  const safeImageUrl = escapeHtml(imageUrl);

  return `<!doctype html>
<html lang="es">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${safeTitle}</title>
    <meta name="description" content="${safeDescription}" />
    <link rel="canonical" href="${safeCanonicalUrl}" />
    <meta property="og:type" content="${escapeHtml(ogType)}" />
    <meta property="og:site_name" content="Marky" />
    <meta property="og:title" content="${safeTitle}" />
    <meta property="og:description" content="${safeDescription}" />
    <meta property="og:url" content="${safeCanonicalUrl}" />
    <meta property="og:image" content="${safeImageUrl}" />
    <meta property="og:image:secure_url" content="${safeImageUrl}" />
    <meta property="og:image:alt" content="${safeTitle}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${safeTitle}" />
    <meta name="twitter:description" content="${safeDescription}" />
    <meta name="twitter:image" content="${safeImageUrl}" />
  </head>
  <body>
    <a href="${safeCanonicalUrl}">${safeTitle}</a>
  </body>
</html>`;
};

const apiBaseUrl = () => {
  const configured =
    process.env.PRODUCT_PREVIEW_API_URL || process.env.REACT_APP_API_URL || "";
  if (!configured || configured.includes("<your-backend>")) {
    console.warn(
      "link-preview: PRODUCT_PREVIEW_API_URL/REACT_APP_API_URL is not set; serving generic metadata.",
    );
    return undefined;
  }
  return configured.replace(/\/+$/, "");
};

// Calls the public backend API; null on any failure so callers fall back to a
// generic preview instead of an error page.
const fetchPublicJson = async (endpoint) => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const apiResponse = await fetch(endpoint, {
      headers: { Accept: "application/json" },
      signal: controller.signal,
    });
    return apiResponse.ok ? await apiResponse.json() : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
};

module.exports = {
  DEFAULT_DESCRIPTION,
  PREVIEW_CACHE_CONTROL: PRODUCT_CACHE_CONTROL,
  FALLBACK_CACHE_CONTROL,
  firstValue,
  isValidBusinessId,
  escapeHtml,
  plainText,
  compactText,
  absoluteHttpUrl,
  requestOrigin,
  apiBaseUrl,
  fetchPublicJson,
  renderPreviewHtml,
};
