import {
  getPublicBusinessUrl,
  getPublicProductPath,
  getProductPublicUrlIfActive,
  getPublicProductUrl,
} from "./publicUrls";

describe("getPublicProductPath", () => {
  it("builds the canonical path without category from the business and the public path", () => {
    expect(
      getPublicProductPath({
        businessId: "dulce-momento",
        publicPath: "torta-de-limon-8f3k2z",
        productId: 42,
      }),
    ).toBe("/dulce-momento/torta-de-limon-8f3k2z");
  });

  it("encodes every segment", () => {
    expect(
      getPublicProductPath({
        businessId: "a b",
        publicPath: "e?f-8f3k2z",
        productId: 1,
      }),
    ).toBe("/a%20b/e%3Ff-8f3k2z");
  });

  it("falls back to the legacy path when the product has no public path", () => {
    expect(
      getPublicProductPath({
        businessId: "dulce-momento",
        publicPath: null,
        productId: 42,
      }),
    ).toBe("/dulce-momento/product/42");
    expect(
      getPublicProductPath({ businessId: "dulce-momento", productId: "7" }),
    ).toBe("/dulce-momento/product/7");
  });
});

describe("getPublicProductUrl", () => {
  it("prefixes the canonical path with the current origin", () => {
    expect(
      getPublicProductUrl({
        businessId: "dulce-momento",
        publicPath: "torta-8f3k2z",
        productId: 42,
      }),
    ).toBe(`${window.location.origin}/dulce-momento/torta-8f3k2z`);
  });

  it("uses the legacy path when there is no public path", () => {
    expect(
      getPublicProductUrl({ businessId: "dulce-momento", productId: 42 }),
    ).toBe(`${window.location.origin}/dulce-momento/product/42`);
  });
});

describe("getPublicBusinessUrl", () => {
  it("builds the profile link from the current origin", () => {
    expect(getPublicBusinessUrl("dulce-momento")).toBe(
      `${window.location.origin}/dulce-momento`,
    );
  });

  it("encodes characters that are unsafe in a path segment", () => {
    expect(getPublicBusinessUrl("a b/c")).toBe(
      `${window.location.origin}/a%20b%2Fc`,
    );
  });
});

describe("getProductPublicUrlIfActive", () => {
  const product = { id: 3, publicPath: "pizza-8f3k2z", is_active: true };

  it("returns the public URL for active products", () => {
    expect(getProductPublicUrlIfActive(product, "biz")).toBe(
      `${window.location.origin}/biz/pizza-8f3k2z`,
    );
  });

  it("treats a missing is_active as active", () => {
    expect(getProductPublicUrlIfActive({ ...product, is_active: undefined }, "biz")).toBeDefined();
  });

  it("returns undefined without businessId or for inactive products", () => {
    expect(getProductPublicUrlIfActive(product, undefined)).toBeUndefined();
    expect(getProductPublicUrlIfActive({ ...product, is_active: false }, "biz")).toBeUndefined();
  });
});
