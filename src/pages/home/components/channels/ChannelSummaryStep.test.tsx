import { render, screen } from "@testing-library/react";
import { ThemeProvider } from "@mui/material/styles";
import { Formik } from "formik";
import lightTheme from "../../../../themes/light";
import ChannelSummaryStep from "./ChannelSummaryStep";

const renderSummary = (whatsapp: { label: string; url: string }[]) =>
  render(
    <ThemeProvider theme={lightTheme}>
      <Formik
        initialValues={{
          channels: {
            instagram: [],
            facebook: [],
            tiktok: [],
            link: [],
            whatsapp,
          },
        }}
        onSubmit={jest.fn()}
      >
        <ChannelSummaryStep
          selectedChannels={["whatsapp"]}
          onOpenDetail={jest.fn()}
        />
      </Formik>
    </ThemeProvider>,
  );

describe("ChannelSummaryStep", () => {
  it("shows each WhatsApp name with its number", () => {
    renderSummary([{ label: "Pedidos", url: "595922222222" }]);

    expect(screen.getByText("Pedidos")).toBeInTheDocument();
    expect(screen.getByText("+595922222222")).toBeInTheDocument();
  });

  it("shows a placeholder name when an entry has no name", () => {
    renderSummary([
      { label: "", url: "595911111111" },
      { label: "Ventas", url: "595922222222" },
    ]);

    expect(screen.getByText("Sin nombre")).toBeInTheDocument();
    expect(screen.getByText("Ventas")).toBeInTheDocument();
  });
});
