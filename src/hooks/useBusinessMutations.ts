import { useQueryClient } from "@tanstack/react-query";
import { useApiMutation } from "./useApiMutation";
import {
  updateBusiness,
  updateProfileImage,
  patchBusinessAccountInfo,
  BusinessAccountInfo,
  BusinessAccountInfoUpdatePayload,
  BusinessData,
} from "../services/businessService";

export const useUpdateBusiness = () => {
  const queryClient = useQueryClient();
  return useApiMutation<BusinessData, Error, Partial<BusinessData>>({
    mutationFn: updateBusiness,
    successMessage: "Negocio actualizado exitosamente",
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["homePageData"] });
    },
    // Un rechazo puede deberse a un catálogo desactualizado: se vuelve a pedir
    // junto con lo guardado, que además revierte la vista optimista.
    onError: () => {
      queryClient.invalidateQueries({ queryKey: ["attributes"] });
      queryClient.invalidateQueries({ queryKey: ["homePageData"] });
    },
  });
};

export const useUpdateBusinessProfileImage = () => {
  const queryClient = useQueryClient();
  return useApiMutation<{ profile_image_display: string }, Error, FormData>({
    mutationFn: updateProfileImage,
    successMessage: "Imagen de perfil actualizada exitosamente",
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["homePageData"],
      });
    },
  });
};

export const useUpdateBusinessAccountInfo = () => {
  const queryClient = useQueryClient();
  return useApiMutation<
    BusinessAccountInfo,
    Error,
    BusinessAccountInfoUpdatePayload
  >({
    mutationFn: patchBusinessAccountInfo,
    successMessage: "Datos de cuenta actualizados exitosamente",
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["businessAccountInfo"] });
      queryClient.invalidateQueries({
        queryKey: ["productCategoriesWithProducts"],
      });
      queryClient.invalidateQueries({ queryKey: ["homePageData"] });
    },
  });
};
