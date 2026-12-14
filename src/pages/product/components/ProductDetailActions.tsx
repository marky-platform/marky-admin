import LinkIcon from "@mui/icons-material/Link";
import ShareIcon from "@mui/icons-material/Share";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";
import { Box, Button } from "@mui/material";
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
}: {
  product: Product;
  publicUrl?: string;
  showCta: boolean;
  businessId?: string;
}) => {
  if (!publicUrl) return null;
  const ctaHref = showCta ? getProductCtaHref(product) : undefined;

  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: { xs: "column", md: "row" },
        gap: 2,
        width: "100%",
      }}
    >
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
      {ctaHref && product.ctaLabel && product.ctaType && (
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
          startIcon={
            product.ctaType === "whatsapp" ? <WhatsAppIcon /> : <LinkIcon />
          }
          sx={{ flex: 1, minHeight: 44, px: 2.5, width: "100%" }}
        >
          {CTA_LABELS[product.ctaLabel]}
        </Button>
      )}
    </Box>
  );
};

export default ProductDetailActions;
