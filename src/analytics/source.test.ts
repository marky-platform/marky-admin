import { resolveSession, SESSION_TIMEOUT_MS } from "./session";
import { peekSource, resolveSource, withSourceParam } from "./source";
import { resetStorageMemory } from "./storage";

const setReferrer = (value: string) =>
  Object.defineProperty(document, "referrer", { configurable: true, get: () => value });

describe("source", () => {
  beforeEach(() => {
    localStorage.clear();
    resetStorageMemory();
    window.history.replaceState(null, "", "/");
    setReferrer("");
  });

  it("tags urls", () => {
    expect(withSourceParam("https://marky.one/biz", "qr")).toBe(
      "https://marky.one/biz?mk_source=qr",
    );
  });

  it("persists mk_source=qr for the session and strips it from the URL", () => {
    window.history.replaceState(null, "", "/biz?mk_source=qr&x=1");
    expect(resolveSource("biz")).toBe("qr");
    expect(window.location.search).toBe("?x=1");
    expect(resolveSource("biz")).toBe("qr");
  });

  it("persists mk_source=ar_qr as its own source", () => {
    window.history.replaceState(null, "", "/biz?mk_source=ar_qr");
    expect(peekSource("biz")).toBe("ar_qr");
    expect(resolveSource("biz")).toBe("ar_qr");
    expect(window.location.search).toBe("");
    expect(resolveSource("biz")).toBe("ar_qr");
  });

  it("accepts an explicit public_link tag", () => {
    window.history.replaceState(null, "", "/biz?mk_source=public_link");
    expect(resolveSource("biz")).toBe("public_link");
  });

  it("falls back to Link for values outside the allowlist", () => {
    window.history.replaceState(null, "", "/biz?mk_source=evil");
    expect(resolveSource("biz")).toBe("public_link");
  });

  it("falls back to Link for direct visits and never reads the referrer", () => {
    setReferrer("https://www.facebook.com/some/path?token=1");
    expect(resolveSource("biz")).toBe("public_link");
    const stored = JSON.stringify({ ...localStorage });
    expect(stored).not.toContain("facebook");
  });

  it("keeps the first source for the session when a later URL has none", () => {
    window.history.replaceState(null, "", "/biz?mk_source=qr");
    expect(resolveSource("biz")).toBe("qr");
    window.history.replaceState(null, "", "/biz/product/3");
    expect(resolveSource("biz")).toBe("qr");
  });

  it("forgets the source when the session rotates", () => {
    window.history.replaceState(null, "", "/biz?mk_source=qr");
    resolveSession("biz", 1000);
    expect(resolveSource("biz")).toBe("qr");
    resolveSession("biz", 1000 + 31 * 60 * 1000);
    expect(resolveSource("biz")).toBe("public_link");
  });

  describe("peekSource", () => {
    it("reads mk_source without stripping it or persisting anything", () => {
      window.history.replaceState(null, "", "/biz?mk_source=qr&x=1");
      expect(peekSource("biz")).toBe("qr");
      expect(window.location.search).toBe("?mk_source=qr&x=1");
      expect(localStorage.length).toBe(0);
      // Analytics still resolves (and consumes) the same source afterwards.
      expect(resolveSource("biz")).toBe("qr");
    });

    it("returns the stored source of a live session", () => {
      const now = Date.now();
      resolveSession("biz", now);
      window.history.replaceState(null, "", "/biz?mk_source=qr");
      resolveSource("biz");
      expect(peekSource("biz", now + 1000)).toBe("qr");
    });

    it("ignores the stored source of an expired session", () => {
      const now = Date.now();
      resolveSession("biz", now);
      window.history.replaceState(null, "", "/biz?mk_source=qr");
      resolveSource("biz");
      const later = now + SESSION_TIMEOUT_MS + 1;
      expect(peekSource("biz", later)).toBe("public_link");
      // Agrees with what analytics resolves once the session rotates.
      resolveSession("biz", later);
      expect(resolveSource("biz")).toBe("public_link");
    });
  });
});
