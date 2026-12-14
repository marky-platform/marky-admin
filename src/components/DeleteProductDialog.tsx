import ReportProblemIcon from "@mui/icons-material/ReportProblem";
import React from "react";
import useDeleteProduct from "../hooks/useDeleteProduct";
import ConfirmationDialog from "./ConfirmationDialog";

interface DeleteProductDialogProps {
  open: boolean;
  productId?: number | string | null;
  image?: string;
  /** Se llama al cancelar y también al terminar el borrado (éxito o error). */
  onClose: () => void;
}

/**
 * Confirmación + borrado de un producto. El toast y la navegación a Home los
 * resuelve useDeleteProduct.
 */
const DeleteProductDialog: React.FC<DeleteProductDialogProps> = ({
  open,
  productId,
  image,
  onClose,
}) => {
  const deleteMutation = useDeleteProduct();

  return (
    <ConfirmationDialog
      open={open}
      title="¿Estás seguro de eliminar este producto?"
      content="Esta acción eliminará permanentemente el producto."
      image={image}
      imageOverlay={<ReportProblemIcon color="error" sx={{ fontSize: 28 }} />}
      confirmationCheckboxLabel="Confirmo que deseo eliminar el producto"
      confirmColor="error"
      confirmText="Eliminar"
      onClose={onClose}
      onConfirm={() => {
        if (!productId) return;
        deleteMutation.mutate(Number(productId), {
          onSuccess: onClose,
          onError: onClose,
        });
      }}
      isLoading={deleteMutation.isPending}
    />
  );
};

export default DeleteProductDialog;
