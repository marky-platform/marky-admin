import { isValidLocationUrl, LOCATION_URL_MAX_LENGTH } from "./externalLinks";

describe("isValidLocationUrl", () => {
  it.each([
    "https://maps.app.goo.gl/abc123",
    "https://www.google.com/maps/place/Local",
    "https://www.google.com.py/maps/place/Asunci%C3%B3n",
    "https://waze.com/ul/h6ez5n",
  ])("accepts %s", (url) => {
    expect(isValidLocationUrl(url)).toBe(true);
  });

  it.each([
    "",
    "Av. Siempre Viva 123",
    "Dirección principal",
    "http://maps.google.com/maps",
    ["javascript", "alert(1)"].join(":"),
  ])("rejects %p", (value) => {
    expect(isValidLocationUrl(value)).toBe(false);
  });

  it("accepts long full Google Maps URLs up to the backend limit", () => {
    const base = "https://www.google.com/maps/place/Local/data=";
    const long = base + "!4m6".repeat(150);
    expect(long.length).toBeGreaterThan(255);
    expect(isValidLocationUrl(long)).toBe(true);
    expect(
      isValidLocationUrl(base + "x".repeat(LOCATION_URL_MAX_LENGTH)),
    ).toBe(false);
  });
});
