import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ThemeProvider } from "@mui/material/styles";
import { Formik } from "formik";
import lightTheme from "../../../themes/light";
import ProductImageGallery from "./ProductImageGallery";
import { ShowNotification } from "../../../utils/utils";

jest.mock("../../../utils/utils", () => ({
  ...jest.requireActual("../../../utils/utils"),
  ShowNotification: jest.fn(),
}));

// URL.createObjectURL no existe en JSDOM (lo usan las vistas previas).
beforeAll(() => {
  (URL as any).createObjectURL = jest.fn(() => "blob:preview");
  (URL as any).revokeObjectURL = jest.fn();
});

const renderGallery = () => {
  let latest: any = null;
  render(
    <ThemeProvider theme={lightTheme}>
      <Formik initialValues={{ media: [] } as any} onSubmit={jest.fn()}>
        {({ values }) => {
          latest = values;
          return <ProductImageGallery />;
        }}
      </Formik>
    </ThemeProvider>,
  );
  const input = screen.getByTestId("product-media-input") as HTMLInputElement;
  return { input, getMedia: () => latest.media as any[] };
};

const pick = (input: HTMLInputElement, file: File) => {
  Object.defineProperty(input, "files", { value: [file], configurable: true });
  fireEvent.change(input);
};

describe("ProductImageGallery file picking", () => {
  beforeEach(() => jest.clearAllMocks());

  it("does not add two videos when two picks overlap the async codec check", async () => {
    const { input, getMedia } = renderGallery();
    // Sin estructura MP4 legible: el chequeo del códec es indulgente y deja pasar.
    pick(input, new File([new Uint8Array(8)], "a.webm", { type: "video/webm" }));
    pick(input, new File([new Uint8Array(8)], "b.webm", { type: "video/webm" }));

    await waitFor(() => expect(ShowNotification).toHaveBeenCalled());
    expect(ShowNotification).toHaveBeenCalledWith({
      message: "No se puede seleccionar más de 1 video.",
      type: "error",
    });
    expect(getMedia().filter((m) => m.media_type === "video")).toHaveLength(1);
  });

  it("adds an image after the async checks", async () => {
    const { input, getMedia } = renderGallery();
    pick(input, new File([new Uint8Array(8)], "a.jpg", { type: "image/jpeg" }));
    await waitFor(() => expect(getMedia()).toHaveLength(1));
    expect(ShowNotification).not.toHaveBeenCalled();
  });
});
