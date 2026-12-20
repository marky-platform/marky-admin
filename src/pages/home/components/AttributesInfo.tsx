// AttributesInfo.tsx
import React from "react";
import { Box, Typography } from "@mui/material";
import { Attribute } from "..";
import { getBusinessAttributeIcon } from "../../../utils/businessAttributeIcons";
import { clickableProps } from "../../../utils/a11y";

interface AttributesInfoProps {
  attributes: Attribute[];
  onOpen: () => void;
  readOnly?: boolean;
}

const AttributesInfo: React.FC<AttributesInfoProps> = ({
  attributes,
  onOpen,
  readOnly = false,
}) => {
  const isEmpty = !attributes || attributes.length === 0;
  if (isEmpty && readOnly) return null;
  return (
    <Box {...(readOnly ? {} : clickableProps)}
      onClick={readOnly ? undefined : onOpen}
      sx={{
        border: (theme) =>
          isEmpty ? `1px dashed ${theme.palette.border.dashed}` : "none",
        backgroundColor: isEmpty ? "surface.tintFaint" : "transparent",
        borderRadius: isEmpty ? "6px" : 0,
        py: isEmpty ? 4 : 0,
        px: isEmpty ? 3 : 0,
        cursor: readOnly ? "default" : "pointer",
        textAlign: isEmpty ? "center" : "left",
      }}
    >
      {isEmpty ? (
        <Typography
          sx={{
            color: "primary.main",
            fontWeight: 700,
            fontSize: 14,
            lineHeight: "22px",
          }}
        >
          Agrega tus atributos
        </Typography>
      ) : (
        <Box
          sx={{
            display: "flex",
            flexWrap: "wrap",
            columnGap: 6,
            rowGap: 2,
          }}
        >
          {attributes.map((attr) => {
            const Icon = getBusinessAttributeIcon(attr.icon_key);
            return (
              <Box
                key={attr.id}
                display="flex"
                alignItems="center"
                gap={1}
                sx={{ flexShrink: 0 }}
              >
                <Icon sx={{ fontSize: 18, color: "text.body", flexShrink: 0 }} />
                <Typography
                  sx={{
                    fontSize: 12,
                    lineHeight: "16px",
                    color: "text.body",
                    whiteSpace: "nowrap",
                    fontWeight: 400,
                  }}
                >
                  {attr.name}
                </Typography>
              </Box>
            );
          })}
        </Box>
      )}
    </Box>
  );
};

export default AttributesInfo;
