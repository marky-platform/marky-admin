import { QueryClient } from "@tanstack/react-query";

// Shared singleton so it can be cleared from outside the component tree
// (see sessionStore.clearSession) whenever the authenticated business
// changes, instead of only when App.tsx happens to remount.
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
    },
  },
});

// Cuando el navegador restaura una página desde el back/forward cache
// (p. ej. el botón "volver" de Mi cuenta usa navigate(-1) y la página
// anterior se había cargado completa), el documento vuelve "congelado" con
// los datos viejos de React Query y nada se vuelve a pedir. Se invalidan
// todas las queries para que las que están en pantalla se refresquen.
export const handlePageShow = (event: PageTransitionEvent) => {
  if (event.persisted) {
    queryClient.invalidateQueries();
  }
};

if (typeof window !== "undefined") {
  window.addEventListener("pageshow", handlePageShow);
}
