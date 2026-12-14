import type { Attribute } from "./attributesService";
import publicApi from "./publicAxios";
import { PaginatedProductCategoriesResponse, PaginatedResponse } from "./types";
import { SocialLink, BusinessLocation } from "./businessService";
import { ProductCategory } from "./productService";
import { CategoryWithProducts } from "../types/categoryWithProducts";
import { Product } from "../types/product";
import { mapCategoryWithProducts, mapProduct } from "../mappers/productMapper";

const baseURL = `${process.env.REACT_APP_API_URL}/public/business`;

export interface PublicBusinessProfile {
  business_id: string;
  business_name: string;
  social_links: SocialLink[];
  description: string | null;
  categories: { id: number; name: string }[];
  profile_image: string | null;
  headquarter_attributes: Attribute[] | null;
  locations: BusinessLocation[];
  business_type?: "commercial" | "entrepreneur";
}

export async function getPublicBusinessProfile(
  businessId: string,
): Promise<PublicBusinessProfile> {
  const response = await publicApi.get(`${baseURL}/${businessId}/`);
  return response.data;
}

export async function getPublicCatalog(
  businessId: string,
  params?: any,
): Promise<PaginatedProductCategoriesResponse<CategoryWithProducts>> {
  const response = await publicApi.get(`${baseURL}/${businessId}/catalog/`, {
    params,
  });
  const data = response.data as PaginatedProductCategoriesResponse<any>;
  const mappedResults = Array.isArray(data.results)
    ? data.results.map((cat) => mapCategoryWithProducts(cat))
    : [];

  return {
    ...data,
    results: mappedResults,
  } as PaginatedProductCategoriesResponse<CategoryWithProducts>;
}

export async function getPublicCategories(
  businessId: string,
): Promise<PaginatedResponse<ProductCategory>> {
  // Las categorías no se paginan en el backend (tope por negocio), así que no
  // hay `page_size` que enviar; la respuesta conserva el sobre `results`.
  const response = await publicApi.get(`${baseURL}/${businessId}/categories/`);
  return response.data;
}

export async function getPublicProduct(
  businessId: string,
  productId: number,
): Promise<Product> {
  const response = await publicApi.get(
    `${baseURL}/${businessId}/products/${productId}/`,
  );
  return mapProduct(response.data);
}

export async function getPublicProductBySlug(
  businessId: string,
  categorySlug: string,
  productSlug: string,
): Promise<Product> {
  const response = await publicApi.get(
    `${baseURL}/${encodeURIComponent(businessId)}/categories/${encodeURIComponent(
      categorySlug,
    )}/products/${encodeURIComponent(productSlug)}/`,
  );
  return mapProduct(response.data);
}
