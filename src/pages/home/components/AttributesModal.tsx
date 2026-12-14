import React, { useMemo } from "react";
import { Formik, Form } from "formik";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  FormControlLabel,
  Switch,
  Box,
  Typography,
  CircularProgress,
  useMediaQuery,
} from "@mui/material";
import { useTheme } from "@mui/material/styles";
import CancelButton from "../../../components/CancelButton";
import { Attribute } from "..";
import XButton from "../../../components/XButton";
import InsetSurface from "../../../themes/InsetSurface";
import BackButton from "../../../components/BackButton";
import { useAttributes } from "../../../hooks/useAttributes";
import { getBusinessAttributeIcon } from "../../../utils/businessAttributeIcons";

interface AttributesModalProps {
  open: boolean;
  onBack?: () => void;
  onClose: () => void;
  initialAttributes: Attribute[];
  businessType?: string;
  onSubmit: (attributes: Attribute[]) => void;
}

export const MAX_ATTRIBUTES = 6;

const AttributesModal: React.FC<AttributesModalProps> = ({
  open,
  onBack,
  onClose,
  initialAttributes,
  businessType,
  onSubmit,
}) => {
  const { data: attributesData, isError } = useAttributes(open, businessType);
  const attributes = useMemo(
    () => attributesData?.results ?? [],
    [attributesData],
  );
  // Solo se parte de lo que está en el catálogo actual: así no quedan
  // selecciones invisibles ni se envían ids que el backend rechazaría.
  const initialValues = useMemo(() => {
    const saved = new Set(initialAttributes.map((attr) => attr.id));
    return {
      selectedIds: attributes
        .filter((attr) => saved.has(attr.id))
        .map((attr) => attr.id),
    };
  }, [attributes, initialAttributes]);
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="sm"
      fullScreen={isMobile}
    >
      <InsetSurface>
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          width: "100%",
          borderBottom: (theme) => `1px solid ${theme.palette.border.modal}`,
        }}
      >
        <Box display={"flex"}>
          {onBack && (
            <Box display={"flex"} sx={{ paddingY: 3 }}>
              <BackButton onClick={onBack} sx={{ marginLeft: 2 }} />
            </Box>
          )}
          <DialogTitle>Atributos</DialogTitle>
        </Box>
        <Box display={"flex"} sx={{ paddingY: 3 }}>
          <XButton
            onClick={onClose}
            sx={{
              marginRight: 2,
              ...(isMobile && {
                backgroundColor: "grey.400",
                borderRadius: "6px",
                "&:hover": { backgroundColor: "grey.400" },
              }),
            }}
          />
        </Box>
      </Box>

      <Formik
        initialValues={initialValues}
        enableReinitialize
        onSubmit={({ selectedIds }) => {
          onSubmit(attributes.filter((attr) => selectedIds.includes(attr.id)));
          onClose();
        }}
      >
        {({ values, setFieldValue, dirty }) => {
          const limitReached = values.selectedIds.length >= MAX_ATTRIBUTES;
          return (
          <Form
            style={
              isMobile
                ? { display: "flex", flexDirection: "column", flex: 1, minHeight: 0 }
                : undefined
            }
          >
            <DialogContent
              sx={
                isMobile
                  ? { flex: 1, overflowY: "auto" }
                  : { maxHeight: "80vh" }
              }
            >
              <Typography variant="body2" sx={{ color: "text.secondary", mt: 4 }}>
                Elige hasta {MAX_ATTRIBUTES} atributos. Prioriza los que más
                ayudan a tus clientes a decidir.
              </Typography>
              {isError ? (
                <Typography role="alert" variant="body2" sx={{ color: "error.main", mt: 3 }}>
                  No pudimos cargar los atributos. Cierra e inténtalo de nuevo.
                </Typography>
              ) : !attributesData ? (
                <Box display="flex" justifyContent="center" py={4}>
                  <CircularProgress size={32} aria-label="Cargando atributos" />
                </Box>
              ) : (
                <>
                  <Typography
                    role="status"
                    variant="body2"
                    sx={{ fontWeight: 700, mt: 2, mb: 3 }}
                  >
                    {values.selectedIds.length}/{MAX_ATTRIBUTES} seleccionados
                  </Typography>
                  <Box
                    sx={{
                      display: "grid",
                      gridAutoFlow: "column", // Llenar las columnas en vertical
                      gridTemplateRows: "repeat(5, auto)", // Cada columna tendrá 5 filas
                      gap: 2,
                    }}
                  >
                    {attributes.map((attr) => {
                      const isChecked = values.selectedIds.includes(attr.id);
                      const Icon = getBusinessAttributeIcon(attr.icon_key);
                      return (
                        <FormControlLabel
                          key={attr.id}
                          control={
                            <Switch
                              checked={isChecked}
                              // Al llegar al tope solo se pueden apagar.
                              disabled={!isChecked && limitReached}
                              onChange={(event) => {
                                // Se mantiene el orden del catálogo, así volver
                                // a la selección original no marca cambios.
                                setFieldValue(
                                  "selectedIds",
                                  attributes
                                    .map((item) => item.id)
                                    .filter((id) =>
                                      id === attr.id
                                        ? event.target.checked
                                        : values.selectedIds.includes(id),
                                    ),
                                );
                              }}
                            />
                          }
                          label={
                            <Box display="flex" alignItems="center" gap={1}>
                              <Icon sx={{ fontSize: 18, flexShrink: 0 }} />
                              {attr.name}
                            </Box>
                          }
                        />
                      );
                    })}
                  </Box>
                </>
              )}
            </DialogContent>

            <DialogActions
              sx={{
                borderTop: (theme) => `1px solid ${theme.palette.border.modal}`,
                display: "flex",
                gap: 2,
                padding: 4,
                flexShrink: 0,
                ...(isMobile && { "& > button": { flex: 1 } }),
              }}
            >
              <CancelButton sx={{ paddingX: 4 }} onClick={onClose}>
                Cancelar
              </CancelButton>
              <Button
                disabled={!dirty}
                sx={{ paddingX: 4 }}
                type="submit"
                variant="contained"
                color="primary"
              >
                Guardar
              </Button>
            </DialogActions>
          </Form>
          );
        }}
      </Formik>
      </InsetSurface>
    </Dialog>
  );
};

export default AttributesModal;
