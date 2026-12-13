import { useQuery } from "@tanstack/react-query";
import {
  getAttributes,
  AttributesApiResponse,
} from "../services/attributesService";

// El backend decide el catálogo según el perfil autenticado; el tipo de negocio
// solo separa la caché para no mostrar el catálogo del tipo anterior.
export const useAttributes = (enabled: boolean, businessType?: string) => {
  return useQuery<AttributesApiResponse>({
    queryKey: ["attributes", businessType ?? null],
    queryFn: getAttributes,
    staleTime: 5 * 60 * 1000,
    retry: 1,
    enabled,
  });
};
