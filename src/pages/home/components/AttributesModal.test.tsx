import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ThemeProvider } from "@mui/material/styles";
import React from "react";
import lightTheme from "../../../themes/light";
import { getAttributes, Attribute } from "../../../services/attributesService";
import AttributesModal from "./AttributesModal";

jest.mock("../../../services/attributesService", () => ({
  getAttributes: jest.fn(),
}));
const mockGetAttributes = getAttributes as jest.MockedFunction<
  typeof getAttributes
>;

const attribute = (id: number, name: string): Attribute => ({
  id,
  name,
  code: `code-${id}`,
  icon_key: "default",
});

const page = (results: Attribute[]) => ({
  count: results.length,
  next: null,
  previous: null,
  results,
});

const commercial = [1, 2, 3, 4, 5, 6, 7, 8].map((id) =>
  attribute(id, `Comercial ${id}`),
);
const entrepreneur = [attribute(20, "POS"), attribute(2, "Comercial 2")];

const setup = (initialAttributes: Attribute[], businessType = "commercial") => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const onSubmit = jest.fn();
  const ui = (type: string) => (
    <QueryClientProvider client={client}>
      <ThemeProvider theme={lightTheme}>
        <AttributesModal
          open
          onClose={() => {}}
          onSubmit={onSubmit}
          initialAttributes={initialAttributes}
          businessType={type}
        />
      </ThemeProvider>
    </QueryClientProvider>
  );
  const view = render(ui(businessType));
  return { onSubmit, rerender: (type: string) => view.rerender(ui(type)) };
};

const toggle = (name: string) => screen.getByRole("checkbox", { name });
const save = () => fireEvent.click(screen.getByRole("button", { name: "Guardar" }));

beforeEach(() => {
  mockGetAttributes.mockReset();
  mockGetAttributes.mockResolvedValue(page(commercial));
});

it("renders the title, helper text and the catalog returned by the API", async () => {
  setup([]);

  expect(await screen.findByText("Comercial 1")).toBeInTheDocument();
  expect(screen.getByText("Atributos")).toBeInTheDocument();
  expect(screen.getByText(/Elige hasta 6 atributos/)).toBeInTheDocument();
  expect(screen.getAllByRole("checkbox")).toHaveLength(commercial.length);
});

it("shows the icon of each attribute next to its name", async () => {
  mockGetAttributes.mockResolvedValue(
    page([{ id: 1, code: "wifi", name: "Red Wi-Fi", icon_key: "wifi" }]),
  );
  setup([]);

  // En Jest, CRA reemplaza cada SVG por un <svg> con el nombre del archivo.
  expect(await screen.findByText("wifi.svg")).toBeInTheDocument();
  expect(toggle("Red Wi-Fi")).toBeInTheDocument();
});

it("counts the selection and caps it at 6 while still allowing turning off", async () => {
  setup(commercial.slice(0, 5));

  expect(await screen.findByText("5/6 seleccionados")).toBeInTheDocument();
  fireEvent.click(toggle("Comercial 6"));

  expect(await screen.findByText("6/6 seleccionados")).toBeInTheDocument();
  expect(toggle("Comercial 7")).toBeDisabled();
  expect(toggle("Comercial 1")).not.toBeDisabled();

  fireEvent.click(toggle("Comercial 1"));
  expect(await screen.findByText("5/6 seleccionados")).toBeInTheDocument();
  expect(toggle("Comercial 7")).not.toBeDisabled();
});

it("never counts or submits attributes outside the catalog", async () => {
  const { onSubmit } = setup([attribute(99, "Antiguo"), commercial[0]]);

  expect(await screen.findByText("1/6 seleccionados")).toBeInTheDocument();
  expect(screen.queryByText("Antiguo")).not.toBeInTheDocument();
  fireEvent.click(toggle("Comercial 3"));
  save();

  await waitFor(() =>
    expect(onSubmit).toHaveBeenCalledWith([commercial[0], commercial[2]]),
  );
});

it("fetches a separate catalog when the business type changes", async () => {
  const { rerender } = setup([commercial[0], commercial[1]]);
  expect(await screen.findByText("2/6 seleccionados")).toBeInTheDocument();

  mockGetAttributes.mockResolvedValue(page(entrepreneur));
  rerender("entrepreneur");

  expect(await screen.findByText("POS")).toBeInTheDocument();
  expect(screen.queryByText("Comercial 1")).not.toBeInTheDocument();
  expect(await screen.findByText("1/6 seleccionados")).toBeInTheDocument();
  expect(mockGetAttributes).toHaveBeenCalledTimes(2);
});

it("reports a loading failure and keeps Guardar disabled", async () => {
  mockGetAttributes.mockRejectedValue(new Error("boom"));
  // El hook reintenta una vez antes de dar el error.
  setup([]);

  expect(
    await screen.findByRole("alert", {}, { timeout: 4000 }),
  ).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Guardar" })).toBeDisabled();
});
