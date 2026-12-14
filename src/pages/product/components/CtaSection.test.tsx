import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Formik } from "formik";
import * as Yup from "yup";
import { ThemeProvider } from "@mui/material/styles";
import lightTheme from "../../../themes/light";
import { Product } from "../../../types/product";
import CtaSection from "./CtaSection";
import { ctaSchemaFields } from "../../../utils/ctaSchema";

jest.mock("../../../hooks/useHomePageData", () => ({
  useHomePageData: () => ({
    data: {
      social_links: [
        {
          id: 1,
          platform: "whatsapp",
          platform_display: "WhatsApp",
          label: "Pedidos",
          url: "595981111111",
          order: 0,
        },
      ],
    },
  }),
}));

const initialValues: Product = {
  name: "Panettone",
  description: "Desc",
  price: 10,
  category: null,
  is_active: true,
  variants: [],
  addons: [],
  ctaEnabled: false,
  ctaDestination: "",
};

const renderSection = (values: Product = initialValues) =>
  render(
    <ThemeProvider theme={lightTheme}>
      <Formik
        initialValues={values}
        validationSchema={Yup.object(ctaSchemaFields)}
        onSubmit={() => undefined}
      >
        {(formik) => (
          <>
            <CtaSection formik={formik} />
            <output data-testid="state">{JSON.stringify(formik.values)}</output>
            <output data-testid="destination-error">
              {String(formik.errors.ctaDestination ?? "")}
            </output>
          </>
        )}
      </Formik>
    </ThemeProvider>,
  );

const state = () => JSON.parse(screen.getByTestId("state").textContent || "{}");

it("enables WhatsApp with its default label and configured-number selector", () => {
  renderSection();

  fireEvent.click(screen.getByRole("checkbox", { name: "Activar CTA" }));

  expect(state()).toMatchObject({
    ctaEnabled: true,
    ctaType: "whatsapp",
    ctaLabel: "order_whatsapp",
    ctaDestination: "",
  });
  expect(screen.getByRole("radio", { name: "WhatsApp" })).toBeChecked();
  expect(screen.getByRole("combobox", { name: "Número de WhatsApp" })).toBeInTheDocument();
});

it("switches to the external-link labels and URL input", () => {
  renderSection({
    ...initialValues,
    ctaEnabled: true,
    ctaType: "whatsapp",
    ctaLabel: "order_whatsapp",
  });

  fireEvent.click(screen.getByRole("radio", { name: "Enlace externo" }));

  expect(state()).toMatchObject({
    ctaType: "external_link",
    ctaLabel: "interested",
    ctaDestination: "",
  });
  expect(screen.getByRole("textbox", { name: "URL externa" })).toBeInTheDocument();
});

it("clears every CTA value when disabled", () => {
  renderSection({
    ...initialValues,
    ctaEnabled: true,
    ctaType: "whatsapp",
    ctaLabel: "more_info",
    ctaDestination: "595981111111",
  });

  fireEvent.click(screen.getByRole("checkbox", { name: "Activar CTA" }));

  expect(state()).toMatchObject({
    ctaEnabled: false,
    ctaType: "",
    ctaLabel: "",
    ctaDestination: "",
  });
});

it("shows the URL message after switching to an empty external link", async () => {
  renderSection({
    ...initialValues,
    ctaEnabled: true,
    ctaType: "whatsapp",
    ctaLabel: "order_whatsapp",
  });

  fireEvent.click(screen.getByRole("radio", { name: "Enlace externo" }));

  // Antes de cualquier blur: la validación del cambio ya usa el tipo nuevo.
  await waitFor(() =>
    expect(screen.getByTestId("destination-error")).toHaveTextContent(
      "Ingresa la URL a la que quieres dirigir",
    ),
  );
  fireEvent.blur(screen.getByRole("textbox", { name: "URL externa" }));

  expect(
    await screen.findByText("Ingresa la URL a la que quieres dirigir", {
      selector: "p",
    }),
  ).toBeInTheDocument();
  expect(
    screen.queryByText("Selecciona un número de WhatsApp"),
  ).not.toBeInTheDocument();
});
