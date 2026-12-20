const {
  DEFAULT_DESCRIPTION,
  PREVIEW_CACHE_CONTROL: PRODUCT_CACHE_CONTROL,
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

const productImage = (product, apiBaseUrl, publicOrigin) => {
  const media = Array.isArray(product?.media) ? product.media : [];
  const image = media.find((item) => item?.media_type === "image");
  return (
    absoluteHttpUrl(image?.thumbnail || image?.file, apiBaseUrl) ||
    `${publicOrigin}/android-chrome-512x512.png`
  );
};

const buildPreviewHtml = ({ product, canonicalUrl, imageUrl }) =>
  renderPreviewHtml({
    ogType: "product",
    title: compactText(product?.name, "Marky"),
    description: plainText(product?.description, DEFAULT_DESCRIPTION).slice(0, 300),
    canonicalUrl,
    imageUrl,
  });

// Mirror of products/public_codes.py: `<nombre-legible>-<codigo>` where the code
// (6 chars, no look-alikes) follows the last hyphen.
const PUBLIC_PATH_PATTERN = /^[a-z0-9_-]+-[abcdefghjkmnpqrstuvwxyz23456789]{6}$/i;

// Query params of the original request (analytics source, 3D view…) minus the
// ones the rewrite adds, so a redirect never drops them.
const forwardedSearch = (query) => {
  const params = new URLSearchParams();
  Object.entries(query || {}).forEach(([key, value]) => {
    if (key === "businessId" || key === "productPath") return;
    [].concat(value).forEach((item) => params.append(key, String(item)));
  });
  const search = params.toString();
  return search ? `?${search}` : "";
};

const canonicalProductUrl = (origin, businessId, productPath) =>
  `${origin}/${encodeURIComponent(businessId || "")}/${encodeURIComponent(
    productPath || "",
  )}`;

const handler = async (request, response) => {
  if (request.method !== "GET" && request.method !== "HEAD") {
    response.setHeader("Allow", "GET, HEAD");
    return response.status(405).send("Method Not Allowed");
  }

  const businessId = firstValue(request.query.businessId);
  const productPath = firstValue(request.query.productPath);
  const publicOrigin = requestOrigin(request);
  let canonicalUrl = canonicalProductUrl(publicOrigin, businessId, productPath);
  const baseUrl = apiBaseUrl();

  let product = null;
  if (
    isValidBusinessId(businessId) &&
    PUBLIC_PATH_PATTERN.test(productPath || "") &&
    baseUrl
  ) {
    product = await fetchPublicJson(
      `${baseUrl}/public/business/${encodeURIComponent(
        businessId,
      )}/product-path/${encodeURIComponent(productPath)}/`,
    );
  }

  if (product?.public_path) {
    const currentUrl = canonicalProductUrl(
      publicOrigin,
      businessId,
      product.public_path,
    );
    if (product.public_path !== productPath) {
      // The product was renamed: tell crawlers the one current URL (the code
      // identified it; the readable prefix only decorates).
      response.setHeader("Location", `${currentUrl}${forwardedSearch(request.query)}`);
      response.setHeader("Cache-Control", PRODUCT_CACHE_CONTROL);
      return response.status(301).send("");
    }
    canonicalUrl = currentUrl;
  }

  const fallbackProduct = { name: "Marky", description: DEFAULT_DESCRIPTION };
  const resolvedProduct = product || fallbackProduct;
  const imageUrl = productImage(
    resolvedProduct,
    baseUrl || publicOrigin,
    publicOrigin,
  );
  const html = buildPreviewHtml({
    product: resolvedProduct,
    canonicalUrl,
    imageUrl,
  });

  response.setHeader("Content-Type", "text/html; charset=utf-8");
  response.setHeader(
    "Cache-Control",
    product ? PRODUCT_CACHE_CONTROL : FALLBACK_CACHE_CONTROL,
  );
  response.setHeader("X-Robots-Tag", "noindex");
  return response.status(200).send(request.method === "HEAD" ? "" : html);
};

module.exports = handler;
module.exports.buildPreviewHtml = buildPreviewHtml;
module.exports.productImage = productImage;
