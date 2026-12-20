const {
  DEFAULT_DESCRIPTION,
  PREVIEW_CACHE_CONTROL,
  FALLBACK_CACHE_CONTROL,
  firstValue,
  isValidBusinessId,
  plainText,
  compactText,
  absoluteHttpUrl,
  requestOrigin,
  apiBaseUrl,
  fetchPublicJson,
  renderPreviewHtml,
} = require("./_preview");

const BUSINESS_DESCRIPTION_FALLBACK =
  "Descubre el catálogo de este negocio en Marky.";

const businessImage = (business, apiBase, publicOrigin) =>
  absoluteHttpUrl(business?.profile_image, apiBase) ||
  `${publicOrigin}/android-chrome-512x512.png`;

const buildBusinessPreviewHtml = ({ business, canonicalUrl, imageUrl }) =>
  renderPreviewHtml({
    ogType: "website",
    title: compactText(business?.business_name, "Marky"),
    description: plainText(
      business?.description,
      business?.business_name ? BUSINESS_DESCRIPTION_FALLBACK : DEFAULT_DESCRIPTION,
    ).slice(0, 300),
    canonicalUrl,
    imageUrl,
  });

// Link preview for the public business profile `/<businessId>`: crawlers
// (WhatsApp, Slack…) do not run the SPA, so the logo, name and description are
// rendered here from the public profile endpoint.
const handler = async (request, response) => {
  if (request.method !== "GET" && request.method !== "HEAD") {
    response.setHeader("Allow", "GET, HEAD");
    return response.status(405).send("Method Not Allowed");
  }

  const requestedId = firstValue(request.query.businessId);
  const publicOrigin = requestOrigin(request);
  const baseUrl = apiBaseUrl();

  let business = null;
  if (isValidBusinessId(requestedId) && baseUrl) {
    business = await fetchPublicJson(
      `${baseUrl}/public/business/${encodeURIComponent(requestedId)}/`,
    );
  }

  // The lookup is case-insensitive: the canonical URL uses the stored id.
  const canonicalId = business?.business_id || requestedId || "";
  const canonicalUrl = `${publicOrigin}/${encodeURIComponent(canonicalId)}`;
  const resolved = business || { business_name: "Marky", description: DEFAULT_DESCRIPTION };
  const html = buildBusinessPreviewHtml({
    business: resolved,
    canonicalUrl,
    imageUrl: businessImage(resolved, baseUrl || publicOrigin, publicOrigin),
  });

  response.setHeader("Content-Type", "text/html; charset=utf-8");
  response.setHeader(
    "Cache-Control",
    business ? PREVIEW_CACHE_CONTROL : FALLBACK_CACHE_CONTROL,
  );
  response.setHeader("X-Robots-Tag", "noindex");
  return response.status(200).send(request.method === "HEAD" ? "" : html);
};

module.exports = handler;
module.exports.buildBusinessPreviewHtml = buildBusinessPreviewHtml;
module.exports.businessImage = businessImage;
