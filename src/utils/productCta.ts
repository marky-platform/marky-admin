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
    product.ctaLabel === "order_whatsapp"
      ? `Quiero hacer un pedido: ${product.name}`
      : product.ctaMessage ?? `${CTA_LABELS[product.ctaLabel]}: ${product.name}`;
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
};
