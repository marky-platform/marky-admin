import { render, screen } from "@testing-library/react";
import { ThemeProvider } from "@mui/material/styles";
import lightTheme from "../../../themes/light";
import BusinessAvatar from "./BusinessAvatar";

describe("BusinessAvatar", () => {
  const originalCreate = URL.createObjectURL;
  const originalRevoke = URL.revokeObjectURL;
  const createObjectURL = jest.fn();
  const revokeObjectURL = jest.fn();

  beforeEach(() => {
    // CRA usa resetMocks: la implementación se define en cada test.
    createObjectURL.mockImplementation(() => "blob:preview");
    URL.createObjectURL = createObjectURL;
    URL.revokeObjectURL = revokeObjectURL;
  });
  afterAll(() => {
    URL.createObjectURL = originalCreate;
    URL.revokeObjectURL = originalRevoke;
  });

  const renderAvatar = (photo: unknown) =>
    render(
      <ThemeProvider theme={lightTheme}>
        <BusinessAvatar photo={photo} size={80} />
      </ThemeProvider>,
    );

  it("previews a selected File and revokes its URL when replaced by the server URL", () => {
    const file = new File(["x"], "logo.png", { type: "image/png" });
    const { rerender } = renderAvatar(file);

    expect(screen.getByRole("img")).toHaveAttribute("src", "blob:preview");

    rerender(
      <ThemeProvider theme={lightTheme}>
        <BusinessAvatar photo="https://cdn.example/logo.png" size={80} />
      </ThemeProvider>,
    );

    expect(revokeObjectURL).toHaveBeenCalledWith("blob:preview");
    expect(screen.getByRole("img")).toHaveAttribute(
      "src",
      "https://cdn.example/logo.png",
    );
  });

  it("treats the backend default image as no photo", () => {
    renderAvatar("https://cdn.example/business_profiles/default.png");

    expect(screen.getByRole("img", { name: "Marky" })).toBeInTheDocument();
    expect(createObjectURL).not.toHaveBeenCalled();
  });
});
