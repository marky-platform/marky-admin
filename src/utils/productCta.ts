import {
  Product,
  ProductCtaLabel,
  ProductCtaType,
} from "../types/product";

export const CTA_LABELS: Record<ProductCtaLabel, string> = {
  order_whatsapp: "Pedir en WhatsApp",
  interested: "Me interesa",
  more_info: "Más información",
  buy_now: "Comprar ahora",
};

export const CTA_LABELS_BY_TYPE: Record<
  ProductCtaType,
  ProductCtaLabel[]
> = {
  whatsapp: ["order_whatsapp", "interested", "more_info"],
  external_link: ["interested", "more_info", "buy_now"],
};

// Texto prellenado de WhatsApp por etiqueta. `buy_now` es solo de enlace
// externo, así que no llega a usarse.
const WHATSAPP_MESSAGES: Record<ProductCtaLabel, (name: string) => string> = {
  order_whatsapp: (name) => `Quiero hacer un pedido: ${name}`,
  interested: (name) => `Me interesa: ${name}`,
  more_info: (name) => `Quiero más información sobre: ${name}`,
  buy_now: (name) => `${CTA_LABELS.buy_now}: ${name}`,
};

export const getProductCtaHref = (product: Product): string | undefined => {
  if (
    !product.ctaEnabled ||
    !product.ctaType ||
    !product.ctaLabel ||
    !product.ctaDestination
  ) {
    return undefined;
  }
  if (!CTA_LABELS_BY_TYPE[product.ctaType].includes(product.ctaLabel)) {
    return undefined;
  }
  if (product.ctaType === "external_link") {
    return /^https?:\/\/[^\s]+$/i.test(product.ctaDestination)
      ? product.ctaDestination
      : undefined;
  }
  const number = product.ctaDestination.replace(/\D/g, "");
  if (!number) return undefined;
  const message =
    product.ctaMessage ??
    WHATSAPP_MESSAGES[product.ctaLabel](product.name);
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
};
