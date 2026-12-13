import { render, screen } from "@testing-library/react";
import { ThemeProvider } from "@mui/material/styles";
import React from "react";
import lightTheme from "../../../themes/light";
import {
  FALLBACK_ATTRIBUTE_ICON,
  getBusinessAttributeIcon,
} from "../../../utils/businessAttributeIcons";
import AttributesInfo from "./AttributesInfo";

it("resolves icons by icon_key, not by the visible name", () => {
  render(
    <ThemeProvider theme={lightTheme}>
      <AttributesInfo
        readOnly
        onOpen={() => {}}
        attributes={[
          { id: 1, code: "wifi", name: "Internet gratis", icon_key: "wifi" },
          { id: 2, code: "nuevo", name: "Wifi", icon_key: "desconocido" },
        ]}
      />
    </ThemeProvider>,
  );

  // En Jest, CRA reemplaza cada SVG por un <svg> con el nombre del archivo.
  expect(screen.getByText("wifi.svg")).toBeInTheDocument();
  expect(screen.getByTestId("CheckCircleRoundedIcon")).toBeInTheDocument();
});

it("has a specific icon for every key of both catalogs", () => {
  [
    "wifi", "parking", "valet-parking", "pet-friendly", "coworking",
    "delivery", "in-store-pickup", "digital-payment", "reservations",
    "made-to-order", "advance-order", "pickup", "events-catering",
    "customizable", "pos", "own-production",
  ].forEach((key) =>
    expect(getBusinessAttributeIcon(key)).not.toBe(FALLBACK_ATTRIBUTE_ICON),
  );
  expect(getBusinessAttributeIcon("constructor")).toBe(FALLBACK_ATTRIBUTE_ICON);
  expect(getBusinessAttributeIcon(undefined)).toBe(FALLBACK_ATTRIBUTE_ICON);
});
