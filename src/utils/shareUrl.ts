import { ShowNotification } from "./utils";

const copyUrl = async (url: string) => {
  if (!navigator.clipboard?.writeText) throw new Error("Clipboard unavailable");
  await navigator.clipboard.writeText(url);
  ShowNotification({ message: "Enlace copiado", type: "success" });
};

export const shareUrl = async (url: string, title: string) => {
  try {
    if (typeof navigator.share === "function") {
      await navigator.share({ title, text: title, url });
      return;
    }
    await copyUrl(url);
  } catch (error) {
    if ((error as DOMException)?.name === "AbortError") return;
    try {
      await copyUrl(url);
    } catch {
      ShowNotification({ message: "No se pudo compartir el enlace", type: "error" });
    }
  }
};
