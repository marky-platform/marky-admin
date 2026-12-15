import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ThemeProvider } from "@mui/material/styles";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import lightTheme from "../themes/light";
import ProductActionsMenu from "./ProductActionsMenu";
import { getBusinessAccountInfo } from "../services/businessService";
import { ShowNotification } from "../utils/utils";

// productService / businessService transitively import axiosConfig -> axios,
// whose installed version ships ESM-only and breaks CRA's default Jest
// transform. Mock them out fully.
jest.mock("../services/productService", () => ({
  getProductCategories: jest.fn(),
  getProductCategoriesWithProducts: jest.fn(),
  createProductCategory: jest.fn(),
  updateProductCategory: jest.fn(),
  updateProductCategoryAvailability: jest.fn(),
  deleteProductCategory: jest.fn(),
  addPromotionToProductCategory: jest.fn(),
  updateProductCategoryOrder: jest.fn(),
  createProduct: jest.fn(),
  updateProduct: jest.fn(),
  getProductById: jest.fn(),
  deleteProduct: jest.fn(),
}));
jest.mock("../services/businessService", () => ({
  getBusinessAccountInfo: jest.fn(),
}));
jest.mock("../utils/utils", () => ({
  ShowNotification: jest.fn(),
}));

const mockedAccountInfo = getBusinessAccountInfo as jest.Mock;
const mockedNotify = ShowNotification as jest.Mock;
const writeText = jest.fn();

const renderMenu = (
  productId: number | string = 42,
  extra: Record<string, unknown> = {},
  onParentClick?: () => void,
) =>
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <ThemeProvider theme={lightTheme}>
        <MemoryRouter>
          <div onClick={onParentClick}>
            <ProductActionsMenu product={{ id: productId, ...extra }} />
          </div>
        </MemoryRouter>
      </ThemeProvider>
    </QueryClientProvider>,
  );

const openMenuAndClickCopy = async () => {
  fireEvent.click(screen.getByRole("button"));
  fireEvent.click(await screen.findByRole("menuitem", { name: "Copiar URL" }));
};

describe("ProductActionsMenu: Copiar URL", () => {
  beforeEach(() => {
    Object.assign(navigator, { clipboard: { writeText } });
    writeText.mockResolvedValue(undefined);
  });

  it("copies the public product link and confirms with a toast", async () => {
    mockedAccountInfo.mockResolvedValue({ business_id: "dulce-momento" });
    renderMenu(42);
    // Let the account-info query resolve before the user clicks.
    await waitFor(() => expect(mockedAccountInfo).toHaveBeenCalled());
    await screen.findByRole("button");
    await new Promise((resolve) => setTimeout(resolve, 0));

    await openMenuAndClickCopy();

    await waitFor(() =>
      expect(writeText).toHaveBeenCalledWith(
        `${window.location.origin}/dulce-momento/product/42`,
      ),
    );
    expect(mockedNotify).toHaveBeenCalledWith({
      message: "Enlace copiado",
      type: "success",
    });
  });

  it("copies the canonical link when the product has a public path", async () => {
    mockedAccountInfo.mockResolvedValue({ business_id: "dulce-momento" });
    renderMenu(42, { publicPath: "torta-8f3k2z" });
    await waitFor(() => expect(mockedAccountInfo).toHaveBeenCalled());
    await screen.findByRole("button");
    await new Promise((resolve) => setTimeout(resolve, 0));

    await openMenuAndClickCopy();

    await waitFor(() =>
      expect(writeText).toHaveBeenCalledWith(
        `${window.location.origin}/dulce-momento/torta-8f3k2z`,
      ),
    );
  });

  it("shows an error and copies nothing when the business id is unavailable", async () => {
    mockedAccountInfo.mockResolvedValue(undefined);
    renderMenu(42);

    await openMenuAndClickCopy();

    await waitFor(() =>
      expect(mockedNotify).toHaveBeenCalledWith({
        message: "No se pudo copiar el enlace",
        type: "error",
      }),
    );
    expect(writeText).not.toHaveBeenCalled();
  });

  it("shows an error when the clipboard write is rejected", async () => {
    mockedAccountInfo.mockResolvedValue({ business_id: "dulce-momento" });
    writeText.mockRejectedValue(new Error("denied"));
    renderMenu(42);
    await waitFor(() => expect(mockedAccountInfo).toHaveBeenCalled());
    await new Promise((resolve) => setTimeout(resolve, 0));

    await openMenuAndClickCopy();

    await waitFor(() =>
      expect(mockedNotify).toHaveBeenCalledWith({
        message: "No se pudo copiar el enlace",
        type: "error",
      }),
    );
  });
});

describe("ProductActionsMenu: Compartir", () => {
  const share = jest.fn();
  const openMenuAndClickShare = async () => {
    fireEvent.click(screen.getByRole("button"));
    fireEvent.click(await screen.findByRole("menuitem", { name: "Compartir" }));
  };
  const renderReady = async (extra: Record<string, unknown> = {}, onParentClick?: () => void) => {
    mockedAccountInfo.mockResolvedValue({ business_id: "dulce-momento" });
    renderMenu(42, { name: "Torta", publicPath: "torta-8f3k2z", ...extra }, onParentClick);
    await waitFor(() => expect(mockedAccountInfo).toHaveBeenCalled());
    await screen.findByRole("button");
    await new Promise((resolve) => setTimeout(resolve, 0));
  };

  beforeEach(() => {
    share.mockReset();
    writeText.mockReset();
    mockedNotify.mockReset();
    Object.assign(navigator, { clipboard: { writeText }, share });
    writeText.mockResolvedValue(undefined);
  });
  afterEach(() => {
    delete (navigator as any).share;
  });

  it("lists Compartir right below Copiar URL", async () => {
    await renderReady();
    fireEvent.click(screen.getByRole("button"));
    const labels = (await screen.findAllByRole("menuitem")).map((item) => item.textContent);
    expect(labels.indexOf("Compartir")).toBe(labels.indexOf("Copiar URL") + 1);
  });

  it("opens the native share sheet with the same link Copiar URL copies", async () => {
    share.mockResolvedValue(undefined);
    await renderReady();
    const link = `${window.location.origin}/dulce-momento/torta-8f3k2z`;

    await openMenuAndClickShare();
    await waitFor(() =>
      expect(share).toHaveBeenCalledWith({ title: "Torta", text: "Torta", url: link }),
    );
    expect(writeText).not.toHaveBeenCalled();

    // Copiar URL emite el mismo enlace.
    fireEvent.click(screen.getByRole("button"));
    fireEvent.click(await screen.findByRole("menuitem", { name: "Copiar URL" }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith(link));
  });

  it("does not copy the link when the native share sheet is cancelled", async () => {
    share.mockRejectedValue(new DOMException("cancelled", "AbortError"));
    await renderReady();

    await openMenuAndClickShare();
    await waitFor(() => expect(share).toHaveBeenCalled());
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(writeText).not.toHaveBeenCalled();
    expect(mockedNotify).not.toHaveBeenCalled();
  });

  it("falls back to copying the link in browsers without Web Share", async () => {
    delete (navigator as any).share;
    await renderReady();

    await openMenuAndClickShare();

    await waitFor(() =>
      expect(writeText).toHaveBeenCalledWith(
        `${window.location.origin}/dulce-momento/torta-8f3k2z`,
      ),
    );
    expect(mockedNotify).toHaveBeenCalledWith({ message: "Enlace copiado", type: "success" });
  });

  it("closes the menu and does not trigger the card click", async () => {
    share.mockResolvedValue(undefined);
    const onParentClick = jest.fn();
    await renderReady({}, onParentClick);

    fireEvent.click(screen.getByRole("button"));
    onParentClick.mockClear();
    fireEvent.click(await screen.findByRole("menuitem", { name: "Compartir" }));

    await waitFor(() => expect(screen.queryByRole("menuitem", { name: "Compartir" })).toBeNull());
    expect(onParentClick).not.toHaveBeenCalled();
  });

  it("shows an error and shares nothing when the business id is unavailable", async () => {
    mockedAccountInfo.mockResolvedValue(undefined);
    renderMenu(42, { name: "Torta" });

    await openMenuAndClickShare();

    await waitFor(() =>
      expect(mockedNotify).toHaveBeenCalledWith({
        message: "No se pudo compartir el enlace",
        type: "error",
      }),
    );
    expect(share).not.toHaveBeenCalled();
    expect(writeText).not.toHaveBeenCalled();
  });

  it("uses the legacy link for products without a public path (incomplete data)", async () => {
    share.mockResolvedValue(undefined);
    await renderReady({ publicPath: null });

    await openMenuAndClickShare();

    await waitFor(() =>
      expect(share).toHaveBeenCalledWith(
        expect.objectContaining({ url: `${window.location.origin}/dulce-momento/product/42` }),
      ),
    );
  });
});
