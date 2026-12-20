interface PublicProductPathParams {
  businessId: string;
  /** Último segmento canónico `<nombre-legible>-<codigo>` (API `public_path`). */
  publicPath?: string | null;
  productId?: string | number | null;
}

// Ruta pública canónica de un producto: `/<businessId>/<nombre-legible>-<codigo>`.
// Sin categoría: el código identifica al producto de por vida y el prefijo solo
// decora (si queda viejo, la página redirige a la ruta vigente). Si falta el
// segmento cae a la ruta legada `/<businessId>/product/<id>`, que sigue siendo
// válida. Única fuente para menú, ficha, relacionados, catálogo y QR.
export const getPublicProductPath = ({
  businessId,
  publicPath,
  productId,
}: PublicProductPathParams): string => {
  const business = encodeURIComponent(businessId);
  if (!publicPath) {
    return `/${business}/product/${encodeURIComponent(String(productId ?? ""))}`;
  }
  return `/${business}/${encodeURIComponent(publicPath)}`;
};

// Enlace público (sin sesión) de un producto. Usa el origen actual para que
// el enlace funcione en cualquier entorno (local, staging, producción) donde
// se sirve esta misma app.
export const getPublicProductUrl = (params: PublicProductPathParams): string =>
  `${window.location.origin}${getPublicProductPath(params)}`;

// Enlace público de un producto solo si se puede abrir: hay negocio y el
// producto no está inactivo (la ruta pública de uno inactivo da 404).
export const getProductPublicUrlIfActive = (
  product: {
    is_active?: boolean;
    publicPath?: string | null;
    id?: string | number | null;
  },
  businessId?: string | null,
): string | undefined =>
  !businessId || product.is_active === false
    ? undefined
    : getPublicProductUrl({
        businessId,
        publicPath: product.publicPath,
        productId: product.id,
      });

// Enlace público del perfil de un negocio: `/<businessId>`. Única fuente para
// compartir, copiar enlace y generar el QR.
export const getPublicBusinessUrl = (businessId: string): string =>
  `${window.location.origin}/${encodeURIComponent(businessId)}`;

// Parámetro que abre el detalle público directamente en el ítem 3D de la
// galería (lo usa el QR de "Ver en tu celular").
export const VIEW_3D_PARAM = "view";
export const VIEW_3D_VALUE = "3d";

export const withModel3dView = (url: string): string => {
  const parsed = new URL(url);
  parsed.searchParams.set(VIEW_3D_PARAM, VIEW_3D_VALUE);
  return parsed.toString();
};
