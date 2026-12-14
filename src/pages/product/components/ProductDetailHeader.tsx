import { Box, Typography } from "@mui/material";
import type { SxProps, Theme } from "@mui/material/styles";
import React, { useState } from "react";
import { Product } from "../../../types/product";
import ProductStopperTag from "../../../components/ProductStopperTag";
import ProductActionsMenu from "../../../components/ProductActionsMenu";
import DeleteProductDialog from "../../../components/DeleteProductDialog";
import ProductPromotionModal from "../../../components/ProductPromotionModal";
import MoveToCategoryModal from "./MoveToCategoryModal";

// Disponibilidad, nombre + acciones, stopper y categoría.
const ProductDetailHeader: React.FC<{
  product: Product;
  readOnly?: boolean;
  sx?: SxProps<Theme>;
}> = ({ product, readOnly = false, sx }) => {
  const isAvailable = product.is_available ?? product.is_active ?? true;
  const [openDeleteDialog, setOpenDeleteDialog] = useState(false);
  const [openMoveModal, setOpenMoveModal] = useState(false);
  const [openPromotionModal, setOpenPromotionModal] = useState(false);
  const image = product.media?.find(
    (m) => m.media_type === "image" && typeof m.file === "string",
  )?.file as string | undefined;
  // Los modales son los de la grilla: esperan la forma de sus filas.
  const gridItem = {
    id: product.id ?? "",
    name: product.name,
    price: product.price,
    discountPercent: Number(product.discountPercentage ?? 0),
    multibuyOption: product.multibuyOption || null,
    promotionStartsAt: product.promotionStartDate,
    promotionEndsAt: product.promotionEndDate,
  };

  return (
    <Box sx={sx}>
      {/* Disponibilidad (punto + texto) */}
      <Box display="flex" alignItems="center" gap={1} sx={{ mb: 1 }}>
        <Box
          sx={{
            width: 8,
            height: 8,
            borderRadius: "50%",
            bgcolor: isAvailable ? "success.main" : "grey.500",
          }}
        />
        <Typography variant="body1" fontWeight={400}>
          {isAvailable ? "Disponible" : "No disponible"}
        </Typography>
      </Box>

      {/* Nombre del producto + menú de acciones */}
      <Box display="flex" alignItems="flex-start" gap={2} sx={{ mb: 1 }}>
        <Typography
          variant="h2"
          fontWeight={700}
          color="text.primary"
          sx={{
            flex: 1,
            display: "-webkit-box",
            WebkitLineClamp: 3,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
          }}
        >
          {product.name}
        </Typography>
        {!readOnly && (
          <>
            <ProductActionsMenu
              product={product}
              onMoveClick={() => setOpenMoveModal(true)}
              onPromotionClick={() => setOpenPromotionModal(true)}
              onDeleteClick={() => setOpenDeleteDialog(true)}
              triggerSx={{
                backgroundColor: "grey.400",
                borderRadius: 1.5,
                p: 2,
              }}
            />
            <DeleteProductDialog
              open={openDeleteDialog}
              productId={product.id}
              image={image}
              onClose={() => setOpenDeleteDialog(false)}
            />
            <MoveToCategoryModal
              open={openMoveModal}
              product={gridItem}
              currentCategory={product.category ?? { id: null, name: "" }}
              onClose={() => setOpenMoveModal(false)}
            />
            <ProductPromotionModal
              open={openPromotionModal}
              product={gridItem}
              onClose={() => setOpenPromotionModal(false)}
            />
          </>
        )}
      </Box>

      {/* Stopper + categoría en la misma fila */}
      <Box display="flex" alignItems="center" gap={2}>
        <ProductStopperTag stopper={product.stopper} />

        {product.category && (
          <Typography variant="body2" color="text.secondary">
            en categoría:{" "}
            <Box component="span" color="primary.main">
              {product.category.name}
            </Box>
          </Typography>
        )}
      </Box>
    </Box>
  );
};

export default ProductDetailHeader;
