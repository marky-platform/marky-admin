import {
  mapProductGridItem,
  mapProduct,
  mapCategoryWithProducts,
} from "./productMapper";

describe("mapProductGridItem", () => {
  it("maps snake_case backend fields to camelCase", () => {
    const result = mapProductGridItem({
      id: 1,
      name: "Pizza",
      description: "Pizza de muzzarella",
      image: "pizza.jpg",
      price: 50000,
      primary_price: "PYG 50.000",
      secondary_price: "USD 7,00",
      is_recommended: true,
      is_favorite: false,
      promotion_starts_at: "2024-01-01T00:00:00Z",
      promotion_ends_at: "2024-01-31T00:00:00Z",
      discount_percentage: "10",
      multibuy_option: "2x1",
      is_active: true,
    });

    expect(result).toMatchObject({
      id: 1,
      name: "Pizza",
      primaryPrice: "PYG 50.000",
      secondaryPrice: "USD 7,00",
      isRecommended: true,
      isFavorite: false,
      promotionStartsAt: "2024-01-01T00:00:00Z",
      promotionEndsAt: "2024-01-31T00:00:00Z",
      discountPercent: 10,
      multibuyOption: "2x1",
      is_available: true,
      is_active: true,
    });
  });

  it("maps promotion_status to promotionStatus", () => {
    const result = mapProductGridItem({
      id: 1,
      name: "Pizza",
      price: 100,
      promotion_status: "active",
    });
    expect(result.promotionStatus).toBe("active");
  });

  it("falls back to the camelCase promo fields when re-mapping an already-mapped object", () => {
    // Regression: an object that already went through mapProductGridItem
    // (e.g. re-run through the mapper via an optimistic cache merge) must
    // not lose its countdown fields just because it has no snake_case keys.
    const result = mapProductGridItem({
      id: 1,
      name: "Pizza",
      price: 100,
      promotionStartsAt: "2024-01-01T00:00:00Z",
      promotionEndsAt: "2024-01-31T00:00:00Z",
      promotionStatus: "active",
    });

    expect(result.promotionStartsAt).toBe("2024-01-01T00:00:00Z");
    expect(result.promotionEndsAt).toBe("2024-01-31T00:00:00Z");
    expect(result.promotionStatus).toBe("active");
  });

  it("falls back to is_active when is_available is missing", () => {
    const result = mapProductGridItem({
      id: 1,
      name: "Pizza",
      price: 100,
      is_active: false,
    });

    expect(result.is_available).toBe(false);
  });

  it("defaults is_available to true when neither field is present", () => {
    const result = mapProductGridItem({ id: 1, name: "Pizza", price: 100 });
    expect(result.is_available).toBe(true);
  });

  it("defaults price to 0 when missing", () => {
    const result = mapProductGridItem({ id: 1, name: "Pizza" });
    expect(result.price).toBe(0);
  });
});

describe("thumbnails (F-24)", () => {
  it("maps image_thumbnail to imageThumbnail on grid items", () => {
    const r = mapProductGridItem({
      id: 1,
      name: "P",
      price: 1,
      image: "full.jpg",
      image_thumbnail: "thumb.webp",
    });
    expect(r.imageThumbnail).toBe("thumb.webp");
    expect(r.image).toBe("full.jpg");
  });

  it("leaves imageThumbnail undefined when absent or null (fallback to image)", () => {
    expect(mapProductGridItem({ id: 1, name: "P", price: 1, image: "a" }).imageThumbnail).toBeUndefined();
    expect(
      mapProductGridItem({ id: 1, name: "P", price: 1, image_thumbnail: null }).imageThumbnail,
    ).toBeUndefined();
  });

  it("keeps an already-mapped imageThumbnail when re-mapping", () => {
    expect(
      mapProductGridItem({ id: 1, name: "P", price: 1, imageThumbnail: "t.webp" }).imageThumbnail,
    ).toBe("t.webp");
  });

  it("maps media and variant thumbnails in mapProduct (null -> undefined)", () => {
    const r = mapProduct({
      id: 1,
      name: "P",
      media: [
        { id: 1, file: "a.jpg", thumbnail: "a.webp", media_type: "image" },
        { id: 2, file: "b.jpg", thumbnail: null, media_type: "image" },
      ],
      variants: [{ id: 1, name: "V", price: 1, image: "v.jpg", thumbnail: "v.webp" }],
    }) as any;
    expect(r.media[0].thumbnail).toBe("a.webp");
    expect(r.media[1].thumbnail).toBeUndefined();
    expect(r.variants[0].thumbnail).toBe("v.webp");
  });
});

describe("mapProduct", () => {
  it("maps CTA fields without leaking duplicate snake_case keys", () => {
    const result = mapProduct({
      id: 1,
      name: "Pizza",
      cta_enabled: true,
      cta_type: "whatsapp",
      cta_label: "interested",
      cta_destination: "595981111111",
    }) as any;

    expect(result).toMatchObject({
      ctaEnabled: true,
      ctaType: "whatsapp",
      ctaLabel: "interested",
      ctaDestination: "595981111111",
    });
    expect(result).not.toHaveProperty("cta");
    expect(result).not.toHaveProperty("cta_enabled");
    expect(result).not.toHaveProperty("cta_type");
    expect(result).not.toHaveProperty("cta_label");
    expect(result).not.toHaveProperty("cta_destination");
  });

  it("maps model_3d to model3d without leaking the snake_case key", () => {
    const result = mapProduct({
      id: 1,
      name: "Pizza",
      model_3d: { id: 7, glb_file: "http://x/a.glb", usdz_file: null },
    }) as any;
    expect(result.model3d).toEqual({
      id: 7,
      glbFile: "http://x/a.glb",
      usdzFile: null,
    });
    expect(result).not.toHaveProperty("model_3d");
  });

  it("maps a missing or null model_3d to null", () => {
    expect(mapProduct({ id: 1, name: "P", model_3d: null }).model3d).toBeNull();
    expect(mapProduct({ id: 1, name: "P" }).model3d).toBeNull();
  });

  it("maps snake_case fields and variant prices", () => {
    const result = mapProduct({
      id: 1,
      name: "Pizza",
      description: "desc",
      price: 100,
      is_active: true,
      discount_percentage: 15,
      multibuy_option: "3x2",
      promotion_starts_at: "2024-01-01T00:00:00Z",
      promotion_ends_at: "2024-01-31T00:00:00Z",
      primary_price: "PYG 100.000",
      secondary_price: "USD 14,00",
      variants: [
        {
          id: 1,
          name: "Chico",
          primary_price: "PYG 50.000",
          secondary_price: "USD 7,00",
        },
      ],
    });

    expect(result.multibuyOption).toBe("3x2");
    expect(result.discountPercentage).toBe(15);
    expect(result.promotionStartDate).toBe("2024-01-01T00:00:00Z");
    expect(result.promotionEndDate).toBe("2024-01-31T00:00:00Z");
    expect(result.primaryPrice).toBe("PYG 100.000");
    expect(result.secondaryPrice).toBe("USD 14,00");
    expect(result.variants[0]).toMatchObject({
      primaryPrice: "PYG 50.000",
      secondaryPrice: "USD 7,00",
    });
  });

  it("maps promotion_status to promotionStatus", () => {
    const result = mapProduct({
      id: 1,
      name: "Pizza",
      description: "desc",
      price: 100,
      is_active: true,
      promotion_status: "expired",
    });
    expect(result.promotionStatus).toBe("expired");
  });

  it("maps the descriptive extras from the API payload", () => {
    const presentation = {
      version: 1,
      amount: { type: "volume", value: 500, unit: "ml" },
      dimensions: null,
      approximateYield: { minPeople: 1, maxPeople: null },
    };
    const celiac = {
      version: 1,
      crossContaminationControl: true,
      glutenFreeGrains: false,
      certifiedProtocol: false,
    };
    const result = mapProduct({
      id: 1,
      name: "Frappuccino",
      description: "desc",
      price: 100,
      is_active: true,
      featured_ingredients: "Café,Leche,Caramelo",
      allergens: "milk,mystery,egg",
      presentation,
      celiac_info: celiac,
    });

    expect(result.featuredIngredients).toEqual(["Café", "Leche", "Caramelo"]);
    expect(result.allergens).toEqual(["milk", "egg"]);
    expect(result.presentation).toEqual(presentation);
    expect(result.celiacInfo).toEqual(celiac);
  });

  it("maps a legacy product with no extras to empty values", () => {
    const result = mapProduct({
      id: 1,
      name: "Pizza",
      description: "desc",
      price: 100,
      is_active: true,
      featured_ingredients: null,
      allergens: null,
      presentation: null,
      celiac_info: null,
    });

    expect(result.featuredIngredients).toEqual([]);
    expect(result.allergens).toEqual([]);
    expect(result.presentation).toBeNull();
    expect(result.celiacInfo).toBeNull();
  });

  it("defaults variants to an empty array when missing", () => {
    const result = mapProduct({
      id: 1,
      name: "Pizza",
      description: "",
      price: 0,
      is_active: true,
    });

    expect(result.variants).toEqual([]);
  });

  it("defaults addons to an empty array when missing", () => {
    const result = mapProduct({
      id: 1,
      name: "Pizza",
      description: "",
      price: 0,
      is_active: true,
    });

    expect(result.addons).toEqual([]);
  });

  it("preserves addons when present", () => {
    const result = mapProduct({
      id: 1,
      name: "Pizza",
      description: "",
      price: 0,
      is_active: true,
      addons: [{ id: 1, name: "Queso extra", price: "2.00" }],
    });

    expect(result.addons).toEqual([{ id: 1, name: "Queso extra", price: "2.00" }]);
  });
});

describe("mapCategoryWithProducts", () => {
  it("maps nested products and forwards availability", () => {
    const result = mapCategoryWithProducts({
      id: 1,
      name: "Pizzas",
      is_active: true,
      products: [{ id: 1, name: "Muzzarella", price: 100 }],
    });

    expect(result.is_available).toBe(true);
    expect(result.products[0]).toMatchObject({ id: 1, name: "Muzzarella" });
  });

  it("defaults products to an empty array when missing", () => {
    const result = mapCategoryWithProducts({
      id: 1,
      name: "Pizzas",
      is_active: true,
    });

    expect(result.products).toEqual([]);
  });
});

describe("slug mapping", () => {
  it("mapProductGridItem keeps the product slug and the given category slug", () => {
    const result = mapProductGridItem({ id: 1, name: "Pizza", slug: "pizza" }, "salados");
    expect(result.slug).toBe("pizza");
    expect(result.categorySlug).toBe("salados");
  });

  it("mapProductGridItem tolerates a null slug", () => {
    expect(mapProductGridItem({ id: 1, name: "Pizza", slug: null }).slug).toBeNull();
    expect(mapProductGridItem({ id: 1, name: "Pizza" }).slug).toBeNull();
  });

  it("mapProduct derives categorySlug from category.slug", () => {
    const result = mapProduct({
      id: 1,
      slug: "pizza",
      category: { id: 2, name: "Salados", slug: "salados" },
    });
    expect(result.slug).toBe("pizza");
    expect(result.categorySlug).toBe("salados");
  });

  it("mapProduct uses sin-categoria when the product has no category", () => {
    const result = mapProduct({ id: 1, slug: "pizza", category: null });
    expect(result.categorySlug).toBe("sin-categoria");
  });

  it("mapProduct keeps null slugs as null", () => {
    const result = mapProduct({
      id: 1,
      slug: null,
      category: { id: 2, name: "Salados", slug: null },
    });
    expect(result.slug).toBeNull();
    expect(result.categorySlug).toBeNull();
  });

  it("mapCategoryWithProducts propagates the category slug to its products", () => {
    const result = mapCategoryWithProducts({
      id: 2,
      name: "Salados",
      slug: "salados",
      products: [{ id: 1, name: "Pizza", slug: "pizza" }],
    });
    expect(result.slug).toBe("salados");
    expect(result.products[0].categorySlug).toBe("salados");
  });

  it("mapCategoryWithProducts handles the uncategorized group", () => {
    const result = mapCategoryWithProducts({
      id: null,
      name: "Sin categoría",
      slug: "sin-categoria",
      products: [{ id: 1, name: "Pizza", slug: "pizza" }],
    });
    expect(result.products[0].categorySlug).toBe("sin-categoria");
  });
});

describe("contrato con ProductLiteSerializer (F-33)", () => {
  // Payload con las claves reales del backend: isFavorite/isRecommended vienen
  // en camelCase (el fixture histórico usaba is_recommended/is_favorite).
  const backendItem = {
    id: 7,
    name: "Pizza",
    slug: "pizza",
    description: "d",
    price: "50000.00",
    isFavorite: true,
    isRecommended: false,
    image: "http://x/pizza.png",
    image_thumbnail: "http://x/pizza-thumb.webp",
    multibuy_option: null,
    discount_percentage: "0.00",
    promotion_starts_at: null,
    promotion_ends_at: null,
    promotion_status: "inactive",
    is_available: true,
    primary_price: "PYG 50.000",
    secondary_price: null,
    primary_price_with_discount: null,
    secondary_price_with_discount: null,
  };

  it("mapea isFavorite/isRecommended reales y la miniatura", () => {
    const result = mapProductGridItem(backendItem, "pizzas");
    expect(result).toMatchObject({
      id: 7,
      isFavorite: true,
      isRecommended: false,
      imageThumbnail: "http://x/pizza-thumb.webp",
      primaryPrice: "PYG 50.000",
      promotionStatus: "inactive",
      is_available: true,
      categorySlug: "pizzas",
    });
  });
});
