import publicApi from "./publicAxios";
import { getPublicCategories, getPublicProductByPath } from "./publicService";

jest.mock("./publicAxios", () => ({
  __esModule: true,
  default: { get: jest.fn() },
}));

const mockedGet = publicApi.get as jest.Mock;

describe("getPublicProductByPath", () => {
  it("requests the canonical endpoint and maps the product", async () => {
    mockedGet.mockResolvedValue({
      data: {
        id: 5,
        name: "Torta",
        public_code: "8f3k2z",
        public_path: "torta-8f3k2z",
        category: { id: 2, name: "Postres" },
      },
    });

    const product = await getPublicProductByPath("dulce momento", "torta-8f3k2z");

    expect(mockedGet).toHaveBeenCalledWith(
      expect.stringMatching(
        /\/public\/business\/dulce%20momento\/product-path\/torta-8f3k2z\/$/,
      ),
    );
    expect(product.publicCode).toBe("8f3k2z");
    expect(product.publicPath).toBe("torta-8f3k2z");
  });
});

describe("getPublicCategories", () => {
  it("no envía page_size (las categorías no se paginan) y conserva el sobre results", async () => {
    mockedGet.mockResolvedValue({
      data: { count: 2, next: null, previous: null, results: [{ id: 1 }, { id: 2 }] },
    });

    const data = await getPublicCategories("dulce");

    expect(mockedGet).toHaveBeenCalledWith(
      expect.stringMatching(/\/public\/business\/dulce\/categories\/$/),
    );
    expect(data.results).toHaveLength(2);
  });
});
