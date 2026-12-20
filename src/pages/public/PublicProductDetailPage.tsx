import { Box } from "@mui/material";
import React, { useEffect, useMemo } from "react";
import {
  Navigate,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import BackRow from "../../components/BackRow";
import LoadingSpinner from "../../components/LoadingSpinner";
import usePublicProductByPath from "../../hooks/usePublicProductByPath";
import { Product } from "../../types/product";
import usePublicBusinessProfile from "../../hooks/usePublicBusinessProfile";
import ProductDetailContent, {
  PRODUCT_PAGE_MAX_WIDTH,
} from "../product/components/ProductDetailContent";
import PublicNotFound from "./components/PublicNotFound";
import { useProductAnalytics } from "../../analytics/hooks";
import {
  getProductPublicUrlIfActive,
  getPublicProductPath,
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
export const PublicProductDetailView: React.FC<
  PublicProductDetailViewProps
> = ({ businessId, product, isLoading, error }) => {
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
        sx={{
          display: "flex",
          minHeight: "100vh",
          alignItems: "center",
          justifyContent: "center",
        }}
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
        <BackRow
          businessName={profile?.business_name}
          onClick={() => navigate(`/${businessId}`)}
        />
        <ProductDetailContent
          product={product}
          readOnly
          businessId={businessId}
          galleryStickyTop={24}
          publicUrl={publicUrl}
          initialView={initialView}
          // Solo el QR del negocio oculta el CTA; el del visor AR ("ar_qr") no.
          showProductCta={source !== "qr"}
        />
      </Box>
    </Box>
  );
};

// Canonical public detail — marky.one/<businessId>/<nombre-legible>-<codigo>.
// El producto se resuelve por el código; si el nombre de la URL quedó viejo
// (renombre posterior) se reemplaza por la ruta vigente conservando query y
// hash (origen de analítica, `?view=3d`). Los rastreadores reciben el 301 real
// en la función de Vercel; esto cubre la navegación en el navegador.
const PublicProductDetailPage: React.FC = () => {
  const { businessId, productPath } = useParams<{
    businessId: string;
    productPath: string;
  }>();
  const location = useLocation();
  const {
    data: product,
    isLoading,
    error,
  } = usePublicProductByPath(businessId, productPath);

  if (businessId && product?.publicPath && product.publicPath !== productPath) {
    return (
      <Navigate
        replace
        to={{
          pathname: getPublicProductPath({
            businessId,
            publicPath: product.publicPath,
          }),
          search: location.search,
          hash: location.hash,
        }}
      />
    );
  }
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
