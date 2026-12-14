import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import { Box, ButtonBase, Typography } from "@mui/material";
import React, { useEffect, useMemo } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import LoadingSpinner from "../../components/LoadingSpinner";
import usePublicProductBySlug from "../../hooks/usePublicProductBySlug";
import { Product } from "../../types/product";
import usePublicBusinessProfile from "../../hooks/usePublicBusinessProfile";
import ProductDetailContent, {
  PRODUCT_PAGE_MAX_WIDTH,
} from "../product/components/ProductDetailContent";
import PublicNotFound from "./components/PublicNotFound";
import { useProductAnalytics } from "../../analytics/hooks";
import {
  getProductPublicUrlIfActive,
  VIEW_3D_PARAM,
  VIEW_3D_VALUE,
} from "../../utils/publicUrls";
import { peekSource } from "../../analytics/source";

interface PublicProductDetailViewProps {
  businessId?: string;
  product?: Product;
  isLoading: boolean;
  error: unknown;
}

// Public, unauthenticated product detail view. The back row always returns to
// the business's public page (not navigate(-1)), so a deep link still lands
// somewhere sensible.
export const PublicProductDetailView: React.FC<PublicProductDetailViewProps> = ({
  businessId,
  product,
  isLoading,
  error,
}) => {
  const navigate = useNavigate();
  const { data: profile } = usePublicBusinessProfile(businessId);
  // `?view=3d` (QR de escritorio) abre la galería directo en el modelo 3D.
  const [searchParams] = useSearchParams();
  const source = useMemo(
    () => (businessId ? peekSource(businessId) : "public_link"),
    [businessId],
  );
  const initialView =
    searchParams.get(VIEW_3D_PARAM) === VIEW_3D_VALUE ? "3d" : undefined;

  // Visita (deep link), apertura, vista válida y tiempo activo. Solo corre con
  // un producto resuelto: ni la carga ni el error se miden.
  useProductAnalytics(businessId, product?.id);

  // Navegar entre productos relacionados reutiliza esta página: volver arriba.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [product?.id]);

  useEffect(() => {
    if (product?.name) {
      document.title = profile?.business_name
        ? `${product.name} · ${profile.business_name}`
        : product.name;
    }
  }, [product?.name, profile?.business_name]);

  if (isLoading) {
    return (
      <Box
        sx={{ display: "flex", minHeight: "100vh", alignItems: "center", justifyContent: "center" }}
      >
        <LoadingSpinner message="Cargando producto..." size={50} />
      </Box>
    );
  }

  const status = (error as any)?.response?.status;
  if (error || !product) {
    if (status === 404) {
      return <PublicNotFound message="No encontramos este producto." />;
    }
    return <PublicNotFound message="Ocurrió un error al cargar el producto." />;
  }

  const publicUrl = getProductPublicUrlIfActive(product, businessId);

  return (
    <Box sx={{ display: "flex", flexDirection: "column", minHeight: "100vh" }}>
      <Box
        sx={{
          flex: 1,
          px: { xs: 4, md: "72px" },
          pb: "100px",
          pt: 8,
          mx: "auto",
          maxWidth: { xs: "none", md: PRODUCT_PAGE_MAX_WIDTH },
          width: "100%",
        }}
      >
        {/* Toda la fila (flecha + texto) vuelve a la página del comercio. */}
        <ButtonBase
          role="link"
          onClick={() => navigate(`/${businessId}`)}
          sx={{
            display: "flex",
            width: "fit-content",
            maxWidth: "100%",
            textAlign: "left",
            gap: 3,
            mb: 3,
            p: 2,
            ml: -2,
            borderRadius: 1,
            "&:hover, &.Mui-focusVisible": { bgcolor: "grey.300" },
          }}
        >
          <ArrowBackIcon sx={{ color: "text.black" }} />
          <Typography
            component="span"
            variant="h4"
            fontWeight={500}
            color="text.primary"
          >
            {profile?.business_name
              ? `Volver a ${profile.business_name}`
              : "Volver"}
          </Typography>
        </ButtonBase>
        <ProductDetailContent
          product={product}
          readOnly
          businessId={businessId}
          galleryStickyTop={24}
          publicUrl={publicUrl}
          initialView={initialView}
          showProductCta={source !== "qr"}
        />
      </Box>
    </Box>
  );
};

// Canonical public detail — marky.one/<businessId>/<categorySlug>/<productSlug>.
const PublicProductDetailPage: React.FC = () => {
  const { businessId, categorySlug, productSlug } = useParams<{
    businessId: string;
    categorySlug: string;
    productSlug: string;
  }>();
  const { data: product, isLoading, error } = usePublicProductBySlug(
    businessId,
    categorySlug,
    productSlug,
  );
  return (
    <PublicProductDetailView
      businessId={businessId}
      product={product}
      isLoading={isLoading}
      error={error}
    />
  );
};

export default PublicProductDetailPage;
