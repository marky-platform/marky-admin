import { useQueryClient } from "@tanstack/react-query";
import React from "react";
import { Navigate, useLocation, useParams } from "react-router-dom";
import usePublicProduct from "../../hooks/usePublicProduct";
import { getPublicProductPath } from "../../utils/publicUrls";
import { PublicProductDetailView } from "./PublicProductDetailPage";

// Enlace legado `/<businessId>/product/<id>`: resuelve el producto por id y
// reemplaza la URL por la canónica (sin dejar la legada en el historial),
// conservando query y hash. Si el producto aún no tiene ruta pública, muestra
// el detalle con lo ya obtenido.
const LegacyPublicProductRedirect: React.FC = () => {
  const { businessId, id } = useParams<{ businessId: string; id: string }>();
  const location = useLocation();
  const queryClient = useQueryClient();
  const numericId = id ? Number(id) : undefined;
  const { data: product, isLoading, error } = usePublicProduct(
    businessId,
    numericId,
  );

  if (product?.publicPath && businessId) {
    // Precarga la consulta canónica para que la redirección no vuelva a
    // pedir el mismo producto (misma clave que usePublicProductByPath).
    queryClient.setQueryData(
      ["public", "product", businessId, product.publicPath],
      product,
    );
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

export default LegacyPublicProductRedirect;
