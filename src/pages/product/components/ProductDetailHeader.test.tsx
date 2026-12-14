import { fireEvent, render, screen } from "@testing-library/react";
import { ThemeProvider } from "@mui/material/styles";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import lightTheme from "../../../themes/light";
import ProductDetailHeader from "./ProductDetailHeader";
import { Product } from "../../../types/product";

// productService transitively imports axiosConfig -> axios, whose installed
// version ships ESM-only and breaks CRA's default Jest transform. Mock it out,
// same as ProductCard.test.tsx does.
// ProductActionsMenu reads the business id (Copiar URL) via
// useBusinessAccountInfo -> businessService -> axiosConfig -> axios, whose
// installed version ships ESM-only and breaks CRA's default Jest transform.
jest.mock("../../../services/businessService", () => ({
  getBusinessAccountInfo: jest.fn(),
}));

jest.mock("../../../services/productService", () => ({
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

const product: Product = {
  id: 42,
  name: "Galleta de chocolate",
  description: "Una galleta rica",
  price: 2,
  category: { id: 1, name: "Postres" },
  is_active: true,
  variants: [],
  addons: [],
  stopper: "",
};

const renderProductDetailHeader = (
  props: Partial<React.ComponentProps<typeof ProductDetailHeader>> = {},
) => {
  const queryClient = new QueryClient();
  return render(
    <QueryClientProvider client={queryClient}>
      <ThemeProvider theme={lightTheme}>
        <MemoryRouter>
          <ProductDetailHeader product={product} {...props} />
        </MemoryRouter>
      </ThemeProvider>
    </QueryClientProvider>,
  );
};

describe("ProductDetailHeader readOnly rendering (public page)", () => {
  it("renders the actions menu by default (admin)", () => {
    renderProductDetailHeader();
    expect(screen.getAllByRole("button")).toHaveLength(1);
  });

  it("renders no actions menu when readOnly", () => {
    renderProductDetailHeader({ readOnly: true });
    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });

  it("still renders the product name and category when readOnly", () => {
    renderProductDetailHeader({ readOnly: true });
    expect(screen.getByText("Galleta de chocolate")).toBeInTheDocument();
    expect(screen.getByText("Postres")).toBeInTheDocument();
  });
});

describe("ProductDetailHeader: eliminar", () => {
  it("opens the confirmation dialog from the actions menu", () => {
    renderProductDetailHeader();

    fireEvent.click(
      screen.getByRole("button", { name: "Más acciones del producto" }),
    );
    fireEvent.click(screen.getByRole("menuitem", { name: "Eliminar" }));

    expect(
      screen.getByText("¿Estás seguro de eliminar este producto?"),
    ).toBeInTheDocument();
  });
});

describe("ProductDetailHeader: mover y promoción", () => {
  const openMenuItem = (name: string) => {
    renderProductDetailHeader();
    fireEvent.click(
      screen.getByRole("button", { name: "Más acciones del producto" }),
    );
    fireEvent.click(screen.getByRole("menuitem", { name }));
  };

  it("opens the move-to-category modal", () => {
    openMenuItem("Mover a categoría");
    expect(
      screen.getByText("Mover producto a categoría"),
    ).toBeInTheDocument();
  });

  it("opens the promotion modal", () => {
    openMenuItem("Producto en promoción");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });
});
