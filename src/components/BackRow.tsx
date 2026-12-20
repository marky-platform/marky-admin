import React from "react";
import { ButtonBase, Typography } from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";

interface BackRowProps {
  businessName?: string;
  onClick: () => void;
}

/** Fila "Volver a [comercio]": toda la fila (flecha + texto) es clicable. */
const BackRow: React.FC<BackRowProps> = ({ businessName, onClick }) => (
  <ButtonBase
    role="link"
    onClick={onClick}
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
      {businessName ? `Volver a ${businessName}` : "Volver"}
    </Typography>
  </ButtonBase>
);

export default BackRow;
