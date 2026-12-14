import { render, screen, within } from "@testing-library/react";
import { ThemeProvider } from "@mui/material/styles";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import lightTheme from "../../../themes/light";
import ProductDetailContent, {
  PRODUCT_PAGE_MAX_WIDTH,
} from "./ProductDetailContent";
import { Product } from "../../../types/product";

// The related-products grid fetches the catalog; these tests are about the
// product body, so keep it empty (RelatedProducts has its own tests).
// ProductActionsMenu reads the business id (Copiar URL) via
// useBusinessAccountInfo -> businessService -> axiosConfig -> axios, whose
// installed version ships ESM-only and breaks CRA's default Jest transform.
jest.mock("../../../services/businessService", () => ({
  getBusinessAccountInfo: jest.fn(),
}));

jest.mock("../../../services/publicService", () => ({
  getPublicCatalog: jest.fn().mockResolvedValue({ results: [] }),
}));

// productService transitively imports axiosConfig -> axios, whose installed
// version ships ESM-only and breaks CRA's default Jest transform.
jest.mock("../../../services/productService", () => ({
  getProductCategories: jest.fn(),
  getProductCategoriesWithProducts: jest
    .fn()
    .mockResolvedValue({ results: [] }),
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

const legacyProduct: Product = {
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

const fullProduct: Product = {
  ...legacyProduct,
  featuredIngredients: ["Café", "Leche", "Caramelo"],
  allergens: ["tree_nuts", "milk"],
  presentation: {
    version: 1,
    amount: { type: "weight", value: 1.5, unit: "kg" },
    dimensions: {
      shape: "round",
      diameterCm: 22,
      lengthCm: null,
      widthCm: null,
      heightCm: null,
    },
    approximateYield: { minPeople: 12, maxPeople: 15 },
  },
  celiacInfo: {
    version: 1,
    crossContaminationControl: true,
    glutenFreeGrains: true,
    certifiedProtocol: false,
  },
};

const renderContent = (
  product: Product,
  props: Partial<React.ComponentProps<typeof ProductDetailContent>> = {},
) =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ThemeProvider theme={lightTheme}>
        <MemoryRouter>
          <ProductDetailContent product={product} {...props} />
        </MemoryRouter>
      </ThemeProvider>
    </QueryClientProvider>,
  );

describe("ProductDetailContent: new product information", () => {
  it("shows every new section when the product has all the data", () => {
    renderContent(fullProduct, { readOnly: true });

    expect(screen.getByText("Peso")).toBeInTheDocument();
    expect(screen.getByText("1,5 kg")).toBeInTheDocument();
    expect(screen.getByText("Tamaño")).toBeInTheDocument();
    expect(screen.getByText("22 cm de diámetro")).toBeInTheDocument();
    expect(screen.getByText("Rendimiento")).toBeInTheDocument();
    expect(screen.getByText("12–15 personas")).toBeInTheDocument();

    expect(screen.getByText("Ingredientes principales")).toBeInTheDocument();
    const ingredients = within(
      screen.getByRole("list", { name: "Ingredientes principales" }),
    );
    expect(
      ingredients.getAllByRole("listitem").map((li) => li.textContent),
    ).toEqual(["Café", "Leche", "Caramelo"]);

    expect(
      screen.getByRole("heading", { name: "Información alimentaria" }),
    ).toBeInTheDocument();
    const allergens = within(
      screen.getByRole("list", { name: "Alérgenos presentes" }),
    );
    expect(
      allergens.getAllByRole("listitem").map((li) => li.textContent),
    ).toEqual(["Frutos secos", "Leche"]);
    expect(
      screen.getByText("Apto para celíacos (SIN TACC)"),
    ).toBeInTheDocument();
    const declarations = within(
      screen.getByRole("list", { name: "Declaraciones SIN TACC" }),
    );
    expect(
      declarations.getAllByRole("listitem").map((li) => li.textContent),
    ).toEqual([
      "Sin trigo, avena, cebada ni centeno",
      "Control de contaminación cruzada",
    ]);
    expect(
      screen.getByText("Información declarada por el negocio."),
    ).toBeInTheDocument();
  });

  it("hides only the sections that have no data (partial product)", () => {
    renderContent(
      {
        ...legacyProduct,
        allergens: ["egg"],
        presentation: {
          version: 1,
          amount: null,
          dimensions: null,
          approximateYield: { minPeople: 1, maxPeople: null },
        },
      },
      { readOnly: true },
    );

    expect(screen.getByText("1 persona")).toBeInTheDocument();
    expect(screen.queryByText("Peso")).not.toBeInTheDocument();
    expect(screen.queryByText("Volumen")).not.toBeInTheDocument();
    expect(screen.queryByText("Tamaño")).not.toBeInTheDocument();
    expect(
      screen.queryByText("Ingredientes principales"),
    ).not.toBeInTheDocument();
    expect(screen.getByText("Huevo")).toBeInTheDocument();
    expect(
      screen.queryByText("Apto para celíacos (SIN TACC)"),
    ).not.toBeInTheDocument();
  });

  it("renders repeated ingredients from old data without duplicate-key warnings", () => {
    const consoleError = jest
      .spyOn(console, "error")
      .mockImplementation(() => undefined);

    renderContent(
      { ...legacyProduct, featuredIngredients: ["Café", "Leche", "Café"] },
      { readOnly: true },
    );

    expect(
      within(
        screen.getByRole("list", { name: "Ingredientes principales" }),
      ).getAllByRole("listitem"),
    ).toHaveLength(3);
    const keyWarnings = consoleError.mock.calls.filter((call) =>
      String(call[0]).includes("same key"),
    );
    expect(keyWarnings).toHaveLength(0);
    consoleError.mockRestore();
  });

  it("renders a legacy product without any of the new fields or empty labels", () => {
    renderContent(legacyProduct, { readOnly: true });

    expect(screen.getByText("Galleta de chocolate")).toBeInTheDocument();
    expect(screen.getByText("Una galleta rica")).toBeInTheDocument();
    expect(screen.getByText("en categoría:")).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Información alimentaria" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText("Ingredientes principales"),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText(/Rendimiento|Tamaño|Peso|Volumen|Cantidad/),
    ).not.toBeInTheDocument();
    expect(screen.queryByText(/null|undefined/)).not.toBeInTheDocument();
  });

  it("shows the SIN TACC card with no pills when the switch is on but nothing is declared", () => {
    renderContent(
      {
        ...legacyProduct,
        celiacInfo: {
          version: 1,
          crossContaminationControl: false,
          glutenFreeGrains: false,
          certifiedProtocol: false,
        },
      },
      { readOnly: true },
    );

    expect(
      screen.getByText("Apto para celíacos (SIN TACC)"),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("list", { name: "Declaraciones SIN TACC" }),
    ).not.toBeInTheDocument();
  });

  it("keeps admin-only controls out of the read-only view", () => {
    const { unmount } = renderContent(fullProduct);
    expect(screen.getAllByRole("button").length).toBeGreaterThan(0);
    unmount();

    renderContent(fullProduct, { readOnly: true });
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});

describe("ProductDetailContent: CTA", () => {
  const withCta: Product = {
    ...legacyProduct,
    ctaEnabled: true,
    ctaType: "external_link",
    ctaLabel: "interested",
    ctaDestination: "https://example.com",
  };

  it("previews the CTA, disabled, in the owner view", () => {
    renderContent(withCta);
    expect(screen.getByText(/Vista previa/)).toBeInTheDocument();
  });

  it("shows no preview label on the public page", () => {
    renderContent(withCta, { readOnly: true, showProductCta: true });
    expect(screen.queryByText(/Vista previa/)).not.toBeInTheDocument();
  });
});

describe("ProductDetailContent page width", () => {
  it("caps the desktop product-detail content at 1440px", () => {
    expect(PRODUCT_PAGE_MAX_WIDTH).toBe(1440);
  });
});

const rulesFor = (el: Element | null) => {
  const cls = Array.from(el?.classList ?? []).find((c) => c.startsWith("css-"));
  return Array.from(document.styleSheets)
    .flatMap((sheet) => Array.from(sheet.cssRules))
    .filter((rule) => cls && rule.cssText.includes(`.${cls}`))
    .map((rule) => rule.cssText);
};

describe("ProductDetailContent information order", () => {
  const productWithEverything: Product = {
    ...fullProduct,
    price: 2,
    variants: [{ id: 1, name: "Grande", price: 3 } as any],
    addons: [{ id: 1, name: "Extra queso", price: 1 } as any],
  };

  it("lists sections in the plan order in the DOM", () => {
    renderContent(productWithEverything, { readOnly: true });

    const anchors = [
      screen.getByText("Galleta de chocolate"),
      screen.getByText("en categoría:"),
      screen.getByText("Una galleta rica"),
      screen.getByText("Peso"),
      screen.getByText("Ingredientes principales"),
      screen.getByText(/^\$|Gs|USD|2/, { selector: "h2" }),
      screen.getByRole("heading", { name: "Información alimentaria" }),
    ];
    for (let i = 0; i < anchors.length - 1; i++) {
      expect(
        anchors[i].compareDocumentPosition(anchors[i + 1]) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    }
  });

  it("keeps the description before details at every breakpoint", () => {
    renderContent(productWithEverything, { readOnly: true });
    const specs = screen.getByTestId("product-detail-specs");
    const rules = rulesFor(specs);
    const description = screen.getByText("Una galleta rica");

    expect(
      description.compareDocumentPosition(specs) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(rules.some((r) => /order:\s*-1/.test(r))).toBe(false);
  });
  it("renders each detail as its own boxed cell, columns at md+ and rows below", () => {
    renderContent(productWithEverything, { readOnly: true });
    const specs = screen.getByTestId("product-detail-specs");
    expect(
      within(specs).getByRole("heading", { name: "Detalles" }),
    ).toBeInTheDocument();
    const cells = within(specs).getAllByTestId("product-detail-spec");
    expect(cells.length).toBeGreaterThan(0);

    const rules = rulesFor(
      within(specs).getByTestId("product-detail-spec-list"),
    );
    expect(
      rules.some((r) =>
        new RegExp(
          `min-width:\\s*900px[^}]*grid-template-columns:\\s*repeat\\(${cells.length}`,
        ).test(r),
      ),
    ).toBe(true);
    // xs/sm: una sola columna, filas termino/valor.
    expect(
      rules.some((r) => /grid-template-columns:\s*minmax\(0,\s*1fr\)/.test(r)),
    ).toBe(true);
    const cellRules = rulesFor(cells[0]);
    expect(
      cellRules.some((r) =>
        /min-width:\s*900px[^}]*flex-direction:\s*column/.test(r),
      ),
    ).toBe(true);
  });

  it("renders main ingredient pills with the larger 12x4 padding", () => {
    renderContent(productWithEverything, { readOnly: true });
    const list = screen.getByRole("list", { name: "Ingredientes principales" });
    const pill = within(list).getAllByRole("listitem")[0];
    const css = rulesFor(pill).join(" ");
    expect(css).toMatch(/padding-left:\s*12px/);
    expect(css).toMatch(/padding-top:\s*4px/);
  });
});
