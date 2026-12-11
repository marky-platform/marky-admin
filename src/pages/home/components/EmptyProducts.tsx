import { Box, Button, Typography } from "@mui/material";
import { useNavigate } from "react-router-dom";
import { ROUTES } from "../../../routes/paths";
import EmptyProductsImage from "../../../assets/images/empty-products-transparent.png";
import ThemeIllustration from "../../../components/ThemeIllustration";

interface EmptyProductsProps {
  businessName?: string;
  /** Abre la creación de categoría; sin él no se muestra la acción secundaria. */
  onCreateCategory?: () => void;
  /** Confirmación breve (p. ej. categoría recién creada, que aún no tiene productos). */
  notice?: string;
}

const EmptyProducts: React.FC<EmptyProductsProps> = ({
  businessName,
  onCreateCategory,
  notice,
}) => {
  const navigate = useNavigate();

  return (
    <Box
      display="flex"
      flexDirection="column"
      alignItems="center"
      textAlign="center"
      gap={3}
      sx={{
        border: (theme) => `1px solid ${theme.palette.border.soft}`,
        borderRadius: "20px",
        px: 3,
        pt: { xs: 10, md: 15 },
        pb: { xs: 10, md: 22.5 },
        bgcolor: "surface.main",
      }}
    >
      <ThemeIllustration
        src={EmptyProductsImage}
        // Decorativa: el título de abajo ya dice lo mismo.
        alt=""
        sx={{
          maxWidth: 201,
          width: "100%",
        }}
      />
      <Box display="flex" flexDirection="column" gap={1}>
        <Typography
          sx={{
            fontSize: 24,
            lineHeight: "32px",
            fontWeight: 700,
            color: "text.heading",
            maxWidth: 448,
          }}
        >
          {businessName
            ? `${businessName}, tu catálogo comienza aquí`
            : "Tu catálogo comienza aquí"}
        </Typography>
        <Typography
          sx={{ fontSize: 16, lineHeight: "22px", fontWeight: 500, color: "text.disabled" }}
        >
          Agrega tu primer producto para empezar a mostrar tu propuesta
          gastronómica.
        </Typography>
      </Box>
      {notice && (
        <Typography
          role="status"
          sx={{ fontSize: 14, fontWeight: 500, color: "success.main" }}
        >
          {notice}
        </Typography>
      )}
      <Box
        display="flex"
        gap={3}
        sx={{
          flexDirection: { xs: "column", md: "row" },
          width: { xs: "100%", md: "auto" },
        }}
      >
        {onCreateCategory && (
          <Button
            variant="grey1"
            onClick={onCreateCategory}
            sx={{ paddingX: 4, boxShadow: 0, color: "text.title" }}
          >
            Crear una categoría
          </Button>
        )}
        <Button
          variant="contained"
          color="primary"
          onClick={() => navigate(ROUTES.PRODUCT_CREATE)}
          sx={{ paddingX: 4, boxShadow: 0 }}
        >
          Agregar mi primer producto
        </Button>
      </Box>
    </Box>
  );
};

export default EmptyProducts;
