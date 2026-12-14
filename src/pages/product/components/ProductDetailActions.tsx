import LinkIcon from "@mui/icons-material/Link";
import ShareIcon from "@mui/icons-material/Share";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";
import { Box, Button, Typography } from "@mui/material";
import { Product } from "../../../types/product";
import analytics from "../../../analytics/client";
import {
  CTA_LABELS,
  getProductCtaHref,
} from "../../../utils/productCta";
import { shareUrl } from "../../../utils/shareUrl";

const ProductDetailActions = ({
  product,
  publicUrl,
  showCta,
  businessId,
  preview = false,
}: {
  product: Product;
  publicUrl?: string;
  showCta: boolean;
  businessId?: string;
  /** Vista del dueño: CTA desactivado y sin medición. */
  preview?: boolean;
}) => {
  const ctaHref = showCta ? getProductCtaHref(product) : undefined;
  // Sin URL pública (producto inactivo) el público no ve nada; el dueño sí
  // puede previsualizar el CTA.
  if (!publicUrl && !(preview && ctaHref)) return null;
  const ctaIcon =
    product.ctaType === "whatsapp" ? <WhatsAppIcon /> : <LinkIcon />;
  const ctaSx = { flex: 1, minHeight: 44, px: 2.5, width: "100%" };

  return (
    <Box sx={{ width: "100%" }}>
      <Box
        sx={{
          display: "flex",
          flexDirection: { xs: "column", md: "row" },
          gap: 2,
          width: "100%",
        }}
      >
        {publicUrl && (
          <Button
            variant="contained"
            startIcon={<ShareIcon />}
            onClick={() => void shareUrl(publicUrl, product.name)}
            sx={{
              flexShrink: 0,
              bgcolor: "grey.200",
              color: "text.primary",
              boxShadow: "none",
              minHeight: 44,
              px: 2.5,
              width: { xs: "100%", md: "auto" },
              "&:hover": { bgcolor: "grey.300", boxShadow: "none" },
            }}
          >
            Compartir
          </Button>
        )}
        {ctaHref && product.ctaLabel && product.ctaType && (
          preview ? (
            <Button disabled variant="contained" startIcon={ctaIcon} sx={ctaSx}>
              {CTA_LABELS[product.ctaLabel]}
            </Button>
          ) : (
            <Button
              component="a"
              href={ctaHref}
              onClick={() => {
                if (businessId) {
                  analytics.track("action_click", {
                    businessId,
                    productId: product.id,
                    actionType: "cta",
                  });
                }
              }}
              target="_blank"
              rel="noopener noreferrer"
              variant="contained"
              startIcon={ctaIcon}
              sx={ctaSx}
            >
              {CTA_LABELS[product.ctaLabel]}
            </Button>
          )
        )}
      </Box>
      {preview && ctaHref && (
        <Typography
          variant="caption"
          color="text.secondary"
          display="block"
          textAlign="right"
          sx={{ mt: 1 }}
        >
          Vista previa
        </Typography>
      )}
    </Box>
  );
};

export default ProductDetailActions;
