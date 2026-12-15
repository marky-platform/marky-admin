import { useQuery } from "@tanstack/react-query";
import { getPublicProductByPath } from "../services/publicService";
import { Product } from "../types/product";

const usePublicProductByPath = (businessId?: string, productPath?: string) => {
  return useQuery<Product>({
    queryKey: ["public", "product", businessId, productPath],
    queryFn: () =>
      getPublicProductByPath(businessId as string, productPath as string),
    enabled: !!businessId && !!productPath,
    staleTime: 5 * 60 * 1000,
  });
};

export default usePublicProductByPath;
