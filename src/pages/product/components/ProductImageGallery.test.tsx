import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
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

describe("ProductImageGallery video requirements tooltip", () => {
  const TIP =
    "El video debe ser MP4 o MOV en H.264. En iPhone: Ajustes > Cámara > Formatos > «Más compatible».";

  const setupForm = (onSubmit = jest.fn()) => {
    render(
      <ThemeProvider theme={lightTheme}>
        <Formik initialValues={{ media: [] } as any} onSubmit={onSubmit}>
          {({ handleSubmit }) => (
            <form onSubmit={handleSubmit}>
              <ProductImageGallery />
            </form>
          )}
        </Formik>
      </ThemeProvider>,
    );
    return { onSubmit };
  };

  it("shows the original short copy and keeps the long text out of the page", () => {
    setupForm();
    expect(
      screen.getByText(
        /Agrega hasta 3 imágenes y 1 video\s+para presentar mejor tu producto\./,
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText(/H\.264/)).not.toBeInTheDocument();
  });

  it("has an accessibly named info button that never submits the form", () => {
    const { onSubmit } = setupForm();
    const button = screen.getByRole("button", { name: "Requisitos del video" });
    expect(button).toHaveAttribute("type", "button");
    fireEvent.click(button);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("opens the long text with a tap on touch devices", async () => {
    setupForm();
    const button = screen.getByRole("button", { name: "Requisitos del video" });

    fireEvent.touchStart(button);
    expect(await screen.findByRole("tooltip")).toHaveTextContent(TIP);
  });

  it("opens the long text with the keyboard (Tab to the button) and on mouse hover", async () => {
    setupForm();
    const button = screen.getByRole("button", { name: "Requisitos del video" });

    userEvent.tab();
    expect(button).toHaveFocus();
    expect(await screen.findByRole("tooltip")).toHaveTextContent(TIP);
    fireEvent.keyDown(button, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("tooltip")).not.toBeInTheDocument());

    userEvent.hover(button);
    expect(await screen.findByRole("tooltip")).toHaveTextContent(TIP);
  });

  it("keeps the upload limits and codec messages intact", async () => {
    const { input } = renderGallery();
    pick(input, new File([new Uint8Array(8)], "a.webm", { type: "video/webm" }));
    pick(input, new File([new Uint8Array(8)], "b.webm", { type: "video/webm" }));
    await waitFor(() =>
      expect(ShowNotification).toHaveBeenCalledWith({
        message: "No se puede seleccionar más de 1 video.",
        type: "error",
      }),
    );
  });
});
