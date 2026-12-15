import { render, screen, waitFor } from "@testing-library/react";
import { ThemeProvider } from "@mui/material/styles";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import lightTheme from "../../themes/light";
import PublicProductDetailPage from "./PublicProductDetailPage";
import usePublicProductByPath from "../../hooks/usePublicProductByPath";
import { ROUTES } from "../../routes/paths";

jest.mock("../../hooks/usePublicProductByPath", () => ({
  __esModule: true,
  default: jest.fn(),
}));

jest.mock("../../hooks/usePublicBusinessProfile", () => ({
  __esModule: true,
  default: () => ({ data: { business_name: "Mi Negocio" } }),
}));
jest.mock("../product/components/ProductDetailContent", () => ({
  __esModule: true,
  PRODUCT_PAGE_MAX_WIDTH: 1440,
  default: ({ product }: any) => <div data-testid="detail">{product.name}</div>,
}));

const mockedHook = usePublicProductByPath as jest.Mock;

const setup = (entry: string) => {
  const router = createMemoryRouter(
    [{ path: ROUTES.PUBLIC_PRODUCT_CANONICAL, element: <PublicProductDetailPage /> }],
    { initialEntries: [entry] },
  );
  render(
    <ThemeProvider theme={lightTheme}>
      <RouterProvider router={router} />
    </ThemeProvider>,
  );
  return router;
};

describe("PublicProductDetailPage canonical redirect", () => {
  beforeEach(() => mockedHook.mockReset());

  it("resolves the product by the trailing code path and does not redirect when current", () => {
    mockedHook.mockReturnValue({
      data: { id: 1, name: "Torta", publicPath: "torta-8f3k2z" },
      isLoading: false,
      error: null,
    });
    const router = setup("/dulce-momento/torta-8f3k2z?mk_source=qr");
    expect(mockedHook).toHaveBeenCalledWith("dulce-momento", "torta-8f3k2z");
    expect(screen.getByTestId("detail")).toHaveTextContent("Torta");
    expect(router.state.historyAction).toBe("POP");
  });

  it("replaces a stale name with the current path, keeping query and hash", async () => {
    mockedHook.mockReturnValue({
      data: { id: 1, name: "Torta nueva", publicPath: "torta-nueva-8f3k2z" },
      isLoading: false,
      error: null,
    });
    const router = setup("/dulce-momento/torta-vieja-8f3k2z?mk_source=ar_qr&view=3d#a");
    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/dulce-momento/torta-nueva-8f3k2z"),
    );
    expect(router.state.location.search).toBe("?mk_source=ar_qr&view=3d");
    expect(router.state.location.hash).toBe("#a");
    expect(router.state.historyAction).toBe("REPLACE");
  });

  it("does not redirect while loading or on an error", () => {
    mockedHook.mockReturnValue({ data: undefined, isLoading: false, error: { response: { status: 404 } } });
    const router = setup("/dulce-momento/nada-aaaaaa");
    expect(router.state.location.pathname).toBe("/dulce-momento/nada-aaaaaa");
  });
});
