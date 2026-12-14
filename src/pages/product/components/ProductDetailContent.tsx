import { Box } from "@mui/material";
import React from "react";
import { Product } from "../../../types/product";
import ProductAddonsList from "./ProductAddonsList";
import ProductDetailGallery from "./ProductDetailGallery";
import ProductDetailDescription from "./ProductDetailDescription";
import ProductDetailHeader from "./ProductDetailHeader";
import ProductDetailIngredients from "./ProductDetailIngredients";
import ProductDetailPricing from "./ProductDetailPricing";
import ProductDetailSpecs from "./ProductDetailSpecs";
import ProductFoodInfo from "./ProductFoodInfo";
import RelatedProducts from "./RelatedProducts";
import ProductVariantsList from "./ProductVariantsList";
import ProductDetailActions from "./ProductDetailActions";

export const PRODUCT_INFO_MAX_WIDTH = 600;
export const PRODUCT_PAGE_MAX_WIDTH = 1440;

/**
 * The product-detail body shared by the admin page (ProductDetailPage,
 * wrapped in Header + back row) and the public page (its own chrome + this
 * same content, `readOnly`).
 */
const ProductDetailContent: React.FC<{
  product: Product;
  readOnly?: boolean;
  /** Public page only: selects the anonymous catalog and public routes for
   * the related-products grid. */
  businessId?: string;
  /** Desktop (md+) sticky offset of the gallery, in px: header height plus a
   * gap on the admin page, just the gap on the public page (no header). */
  galleryStickyTop?: number;
  /** URL pública del producto (solo si está activo): QR "Ver en tu celular". */
  publicUrl?: string;
  /** "3d" abre la galería en el modelo 3D (`?view=3d` en la página pública). */
  initialView?: "3d";
  /** Public page only: QR-origin sessions intentionally hide the product CTA. */
  showProductCta?: boolean;
}> = ({
  product,
  readOnly = false,
  businessId,
  galleryStickyTop,
  publicUrl,
  initialView,
  showProductCta = false,
}) => {
  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: { xs: "1fr", md: "minmax(0, 1fr) minmax(0, 1fr)" },
        columnGap: { xs: 0, md: "40px" },
        rowGap: 8,
      }}
    >
      {/* COLUMN 1 */}
      <Box sx={{ display: "flex", alignItems: "flex-start", minWidth: 0 }}>
        {/* key: al navegar a un relacionado la galería vuelve a su estado
            inicial (ítem seleccionado, disponibilidad de AR). */}
        <ProductDetailGallery
          key={product.id}
          product={product}
          stickyTop={galleryStickyTop}
          publicUrl={publicUrl}
          initialView={initialView}
        />
      </Box>
      {/* COLUMN 2 */}
      <Box sx={{ minWidth: 0 }}>
        <Box
          sx={{
            display: "flex",
            flexDirection: "column",
            gap: 8,
            maxWidth: PRODUCT_INFO_MAX_WIDTH,
          }}
        >
          <Box
            sx={{
              display: "flex",
              flexDirection: "column",
              gap: { xs: 4, md: 6 },
            }}
          >
            {/* La descripción permanece inmediatamente debajo del encabezado
                y la categoría tanto en mobile como en desktop. */}
            <ProductDetailHeader
              product={product}
              readOnly={readOnly}
              sx={{ order: -1, mb: { md: -2 } }}
            />
            <ProductDetailDescription product={product} />
            <ProductDetailSpecs product={product} />
            <ProductDetailIngredients product={product} />
            <ProductDetailPricing product={product} />
            {readOnly && (
              <ProductDetailActions
                product={product}
                publicUrl={publicUrl}
                showCta={showProductCta}
                businessId={businessId}
              />
            )}
          </Box>

          <ProductFoodInfo product={product} />

          {product.variants.length > 0 && (
            <ProductVariantsList variants={product.variants} />
          )}
          {product.addons.length > 0 && (
            <ProductAddonsList addons={product.addons} />
          )}
        </Box>
      </Box>
      {/* Related products: full width under both columns */}
      <Box sx={{ gridColumn: "1 / -1", minWidth: 0 }}>
        <RelatedProducts product={product} businessId={businessId} />
      </Box>
    </Box>
  );
};

export default ProductDetailContent;
