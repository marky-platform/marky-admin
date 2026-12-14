import LinkIcon from "@mui/icons-material/Link";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";
import {
  Box,
  FormControl,
  FormControlLabel,
  FormHelperText,
  MenuItem,
  Radio,
  RadioGroup,
  Select,
  TextField,
  Typography,
} from "@mui/material";
import { FormikProps } from "formik";
import CustomSwitch from "../../../components/CustomSwitch";
import { useHomePageData } from "../../../hooks/useHomePageData";
import { Product, ProductCtaType } from "../../../types/product";
import { CTA_LABELS, CTA_LABELS_BY_TYPE } from "../../../utils/productCta";

const CtaSection = ({ formik }: { formik: FormikProps<Product> }) => {
  const { data } = useHomePageData();
  const {
    values,
    errors,
    touched,
    setFieldValue,
    setFieldTouched,
    setFieldError,
    setValues,
  } = formik;
  const enabled = Boolean(values.ctaEnabled);
  const type = values.ctaType ?? "whatsapp";
  const whatsappChannels = (data?.social_links ?? []).filter(
    (channel) => channel.platform === "whatsapp",
  );

  const setType = (nextType: ProductCtaType) => {
    // Un solo cambio de valores: cada setFieldValue valida con los valores
    // previos al resto y dejaba el error del destino anterior.
    setValues({
      ...values,
      ctaType: nextType,
      ctaLabel: nextType === "whatsapp" ? "order_whatsapp" : "interested",
      ctaDestination: "",
    });
    setFieldTouched("ctaDestination", false, false);
    setFieldError("ctaDestination", undefined);
  };

  const destinationError =
    touched.ctaDestination && errors.ctaDestination
      ? String(errors.ctaDestination)
      : undefined;

  return (
    <Box
      sx={{
        border: (theme) => `1px solid ${theme.palette.border.field}`,
        borderRadius: 2,
        p: 5,
        mb: 3,
      }}
    >
      <Box sx={{ display: "flex", alignItems: "baseline", gap: 3 }}>
        <Typography variant="h6" fontWeight="bold">
          CTA
        </Typography>
        <Typography variant="body2" color="text.disabled">
          Opcional
        </Typography>
      </Box>

      <Box
        sx={{
          bgcolor: "grey.50",
          borderRadius: 4,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 3,
          px: 3,
          py: 2,
          mt: 3,
        }}
      >
        <Box sx={{ minWidth: 0, flex: 1 }}>
          <Typography variant="body2" fontWeight="bold" color="text.primary">
            ¿A dónde quieres dirigir a las personas que les interese tu producto?
          </Typography>

          {enabled && (
            <>
              <RadioGroup
                row
                aria-label="Destino del CTA"
                value={type}
                onChange={(event) => setType(event.target.value as ProductCtaType)}
                sx={{ mt: 1, columnGap: 2 }}
              >
                <FormControlLabel
                  value="whatsapp"
                  control={<Radio />}
                  label="WhatsApp"
                />
                <FormControlLabel
                  value="external_link"
                  control={<Radio />}
                  label="Enlace externo"
                />
              </RadioGroup>

              <Box
                sx={{
                  display: "flex",
                  flexDirection: { xs: "column", sm: "row" },
                  gap: 2,
                  alignItems: "flex-start",
                }}
              >
                <FormControl
                  error={Boolean(touched.ctaLabel && errors.ctaLabel)}
                  sx={{ minWidth: { xs: "100%", sm: 295 } }}
                >
                  <Select
                    inputProps={{ "aria-label": "Texto del CTA" }}
                    value={values.ctaLabel ?? CTA_LABELS_BY_TYPE[type][0]}
                    onChange={(event) =>
                      setFieldValue("ctaLabel", event.target.value)
                    }
                    startAdornment={
                      type === "whatsapp" ? (
                        <WhatsAppIcon sx={{ mr: 1 }} />
                      ) : (
                        <LinkIcon sx={{ mr: 1 }} />
                      )
                    }
                    sx={{ bgcolor: "background.default", height: 44 }}
                  >
                    {CTA_LABELS_BY_TYPE[type].map((label) => (
                      <MenuItem key={label} value={label}>
                        {CTA_LABELS[label]}
                      </MenuItem>
                    ))}
                  </Select>
                  {touched.ctaLabel && errors.ctaLabel && (
                    <FormHelperText>{String(errors.ctaLabel)}</FormHelperText>
                  )}
                </FormControl>

                {type === "whatsapp" ? (
                  <FormControl
                    error={Boolean(destinationError)}
                    sx={{ minWidth: { xs: "100%", sm: 190 } }}
                  >
                    <Select
                      displayEmpty
                      inputProps={{ "aria-label": "Número de WhatsApp" }}
                      value={values.ctaDestination ?? ""}
                      onChange={(event) =>
                        setFieldValue("ctaDestination", event.target.value)
                      }
                      onBlur={() => setFieldTouched("ctaDestination", true)}
                      sx={{ bgcolor: "background.default", height: 44 }}
                    >
                      <MenuItem value="" disabled>
                        Selecciona un número
                      </MenuItem>
                      {whatsappChannels.map((channel) => (
                        <MenuItem key={channel.url} value={channel.url}>
                          +{channel.url}
                        </MenuItem>
                      ))}
                    </Select>
                    <FormHelperText>
                      {destinationError ??
                        (whatsappChannels.length === 0
                          ? "Configura primero un canal de WhatsApp."
                          : undefined)}
                    </FormHelperText>
                  </FormControl>
                ) : (
                  <TextField
                    name="ctaDestination"
                    placeholder="https://ejemplo.com/producto"
                    value={values.ctaDestination ?? ""}
                    onChange={formik.handleChange}
                    onBlur={formik.handleBlur}
                    error={Boolean(destinationError)}
                    helperText={destinationError}
                    inputProps={{
                      inputMode: "url",
                      "aria-label": "URL externa",
                    }}
                    sx={{
                      bgcolor: "background.default",
                      minWidth: { xs: "100%", sm: 260 },
                      "& .MuiInputBase-root": { height: 44 },
                    }}
                  />
                )}
              </Box>
            </>
          )}
        </Box>

        <CustomSwitch
          checked={enabled}
          onChange={(event) => {
            const checked = event.target.checked;
            setFieldValue("ctaEnabled", checked);
            if (checked) {
              setFieldValue("ctaType", "whatsapp");
              setFieldValue("ctaLabel", "order_whatsapp");
              setFieldValue("ctaDestination", "");
            } else {
              setFieldValue("ctaType", "");
              setFieldValue("ctaLabel", "");
              setFieldValue("ctaDestination", "");
            }
          }}
          inputProps={{ "aria-label": "Activar CTA" }}
          sx={{ flexShrink: 0 }}
        />
      </Box>
    </Box>
  );
};

export default CtaSection;
