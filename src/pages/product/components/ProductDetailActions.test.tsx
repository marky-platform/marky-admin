import { render, screen } from "@testing-library/react";
import { ThemeProvider } from "@mui/material/styles";
import lightTheme from "../../../themes/light";
import { Product } from "../../../types/product";
import ProductDetailActions from "./ProductDetailActions";
import analytics from "../../../analytics/client";

jest.mock("../../../analytics/client", () => ({
  __esModule: true,
  default: { track: jest.fn() },
}));

const product: Product = {
  id: 1,
  name: "Panettone",
  description: "Desc",
  price: 10,
  category: null,
  is_active: true,
  variants: [],
  addons: [],
  ctaEnabled: true,
  ctaType: "whatsapp",
  ctaLabel: "interested",
  ctaDestination: "595981111111",
  ctaMessage: "Me interesa: Panettone",
};

const renderActions = (props: Partial<React.ComponentProps<typeof ProductDetailActions>> = {}) =>
  render(
    <ThemeProvider theme={lightTheme}>
      <ProductDetailActions
        product={product}
        publicUrl="https://marky.one/negocio/postres/panettone"
        showCta
        businessId="negocio"
        {...props}
      />
    </ThemeProvider>,
  );

it("builds the encoded WhatsApp destination and keeps Share visible", () => {
  renderActions();

  expect(screen.getByRole("button", { name: "Compartir" })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Me interesa" })).toHaveAttribute(
    "href",
    "https://wa.me/595981111111?text=Me%20interesa%3A%20Panettone",
  );
});

it("uses a natural message for the order WhatsApp option", () => {
  renderActions({
    product: {
      ...product,
      ctaLabel: "order_whatsapp",
      ctaMessage: "Pedir en WhatsApp: Panettone",
    },
  });

  expect(screen.getByRole("link", { name: "Pedir en WhatsApp" })).toHaveAttribute(
    "href",
    "https://wa.me/595981111111?text=Quiero%20hacer%20un%20pedido%3A%20Panettone",
  );
});

it("tracks a CTA click with its product", () => {
  renderActions();

  screen.getByRole("link", { name: "Me interesa" }).click();

  expect(analytics.track).toHaveBeenCalledWith("action_click", {
    businessId: "negocio",
    productId: 1,
    actionType: "cta",
  });
});

it("hides only the CTA for a QR-origin view", () => {
  renderActions({ showCta: false });

  expect(screen.getByRole("button", { name: "Compartir" })).toBeInTheDocument();
  expect(screen.queryByRole("link")).not.toBeInTheDocument();
});

it("opens a valid external URL in a protected new tab", () => {
  renderActions({
    product: {
      ...product,
      ctaType: "external_link",
      ctaLabel: "buy_now",
      ctaDestination: "https://checkout.example.com/panettone",
    },
  });

  expect(screen.getByRole("link", { name: "Comprar ahora" })).toHaveAttribute(
    "target",
    "_blank",
  );
  expect(screen.getByRole("link", { name: "Comprar ahora" })).toHaveAttribute(
    "rel",
    "noopener noreferrer",
  );
});
