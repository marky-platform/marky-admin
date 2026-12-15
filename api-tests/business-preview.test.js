const assert = require("node:assert/strict");
const { afterEach, test } = require("node:test");

const previewHandler = require("../api/business-preview");

const originalFetch = global.fetch;
const originalApiUrl = process.env.PRODUCT_PREVIEW_API_URL;

afterEach(() => {
  global.fetch = originalFetch;
  if (originalApiUrl === undefined) delete process.env.PRODUCT_PREVIEW_API_URL;
  else process.env.PRODUCT_PREVIEW_API_URL = originalApiUrl;
});

const responseRecorder = () => {
  const result = { headers: {}, statusCode: undefined, body: undefined };
  return {
    result,
    response: {
      setHeader(name, value) {
        result.headers[name] = value;
      },
      status(code) {
        result.statusCode = code;
        return this;
      },
      send(body) {
        result.body = body;
        return this;
      },
    },
  };
};

const request = (query = { businessId: "pasteleria" }, method = "GET") => ({
  method,
  headers: { host: "marky.one", "x-forwarded-proto": "https" },
  query,
});

test("renders the business logo, name and description as escaped Open Graph tags", async () => {
  process.env.PRODUCT_PREVIEW_API_URL = "https://api.marky.test/api/v1";
  let requested;
  global.fetch = async (url) => {
    requested = url;
    return {
      ok: true,
      json: async () => ({
        business_id: "pasteleria",
        business_name: 'Dulce <Momento> & "Co"',
        description: "Tortas & más\ncaseras",
        profile_image: "/media/business_profiles/logo.png",
      }),
    };
  };
  const { response, result } = responseRecorder();

  await previewHandler(request(), response);

  assert.equal(requested, "https://api.marky.test/api/v1/public/business/pasteleria/");
  assert.equal(result.statusCode, 200);
  assert.match(result.body, /og:title" content="Dulce &lt;Momento&gt; &amp; &quot;Co&quot;"/);
  assert.match(result.body, /og:description" content="Tortas &amp; más caseras"/);
  assert.match(result.body, /og:image" content="https:\/\/api\.marky\.test\/media\/business_profiles\/logo\.png"/);
  assert.match(result.body, /og:url" content="https:\/\/marky\.one\/pasteleria"/);
  assert.match(result.body, /rel="canonical" href="https:\/\/marky\.one\/pasteleria"/);
  assert.match(result.body, /twitter:card" content="summary_large_image"/);
  assert.match(result.headers["Cache-Control"], /s-maxage=300/);
});

test("keeps an already absolute logo URL and canonicalizes the stored id case", async () => {
  process.env.PRODUCT_PREVIEW_API_URL = "https://api.marky.test/api/v1";
  global.fetch = async () => ({
    ok: true,
    json: async () => ({
      business_id: "pasteleria",
      business_name: "Dulce Momento",
      description: null,
      profile_image: "https://cdn.marky.test/logo.png",
    }),
  });
  const { response, result } = responseRecorder();
  await previewHandler(request({ businessId: "Pasteleria" }), response);

  assert.match(result.body, /og:image" content="https:\/\/cdn\.marky\.test\/logo\.png"/);
  assert.match(result.body, /og:url" content="https:\/\/marky\.one\/pasteleria"/);
  // Missing description falls back to a generic sentence, never to "null".
  assert.doesNotMatch(result.body, /content="null"/);
  assert.match(result.body, /og:description" content="Descubre el catálogo de este negocio en Marky\."/);
});

test("falls back to the Marky icon when the business has no logo or an unsafe one", () => {
  for (const profile_image of [null, "", "javascript:alert(1)"]) {
    assert.equal(
      previewHandler.businessImage({ profile_image }, "https://api.marky.test/api/v1", "https://marky.one"),
      "https://marky.one/android-chrome-512x512.png",
    );
  }
});

test("serves uncached generic metadata when the API fails or the business is unknown", async () => {
  process.env.PRODUCT_PREVIEW_API_URL = "https://api.marky.test/api/v1";
  for (const fetchImpl of [
    async () => {
      throw new Error("offline");
    },
    async () => ({ ok: false, json: async () => ({}) }),
  ]) {
    global.fetch = fetchImpl;
    const { response, result } = responseRecorder();
    await previewHandler(request(), response);
    assert.equal(result.statusCode, 200);
    assert.equal(result.headers["Cache-Control"], "no-store");
    assert.match(result.body, /og:title" content="Marky"/);
    assert.match(result.body, /og:image" content="https:\/\/marky\.one\/android-chrome-512x512\.png"/);
  }
});

test("never calls the API for ids that are not valid business ids (path traversal)", async () => {
  process.env.PRODUCT_PREVIEW_API_URL = "https://api.marky.test/api/v1";
  let called = false;
  global.fetch = async () => {
    called = true;
    return { ok: true, json: async () => ({ business_name: "Otro" }) };
  };
  for (const businessId of ["..", ".", "a/b", "a b", "a?x=1", "a#b", "%2e%2e", ""]) {
    const { response, result } = responseRecorder();
    await previewHandler(request({ businessId }), response);
    assert.equal(result.statusCode, 200, businessId);
    assert.equal(result.headers["Cache-Control"], "no-store", businessId);
    assert.match(result.body, /og:title" content="Marky"/, businessId);
  }
  assert.equal(called, false);
});

test("serves generic metadata when the API base URL is not configured", async () => {
  delete process.env.PRODUCT_PREVIEW_API_URL;
  const originalReact = process.env.REACT_APP_API_URL;
  delete process.env.REACT_APP_API_URL;
  let called = false;
  global.fetch = async () => {
    called = true;
    return { ok: true, json: async () => ({}) };
  };
  const { response, result } = responseRecorder();
  await previewHandler(request(), response);
  if (originalReact !== undefined) process.env.REACT_APP_API_URL = originalReact;
  assert.equal(called, false);
  assert.equal(result.headers["Cache-Control"], "no-store");
});

test("answers HEAD with headers only and rejects other methods", async () => {
  process.env.PRODUCT_PREVIEW_API_URL = "https://api.marky.test/api/v1";
  global.fetch = async () => ({ ok: true, json: async () => ({ business_name: "Dulce" }) });
  const head = responseRecorder();
  await previewHandler(request(undefined, "HEAD"), head.response);
  assert.equal(head.result.statusCode, 200);
  assert.equal(head.result.body, "");

  const post = responseRecorder();
  await previewHandler(request(undefined, "POST"), post.response);
  assert.equal(post.result.statusCode, 405);
  assert.equal(post.result.headers.Allow, "GET, HEAD");
});

const compile = (rewrite) => {
  // Equivalent of what path-to-regexp v6 (used by Vercel) compiles from the
  // source: each named param becomes its custom pattern or [^/#?]+?.
  const source = rewrite.source
    .replace(/\/:\w+\(/g, "/(")
    .replace(/\/:\w+/g, "/([^/#?]+?)");
  return new RegExp(`^${source}/?$`, "i");
};

test("vercel.json sends crawlers on single-segment profile URLs to the business preview", () => {
  const config = require("../vercel.json");
  const index = config.rewrites.findIndex((r) =>
    r.destination.startsWith("/api/business-preview"),
  );
  assert.ok(index >= 0);
  const rewrite = config.rewrites[index];
  const route = compile(rewrite);
  const userAgent = new RegExp(rewrite.has[0].value);

  assert.ok(route.test("/pasteleria"));
  assert.ok(route.test("/dulce-momento_2/"));
  for (const reserved of [
    "/login", "/logout", "/register", "/verify-email", "/recover-password",
    "/reset-password", "/configuration", "/account", "/home", "/product", "/api",
  ]) {
    assert.ok(!route.test(reserved), reserved);
  }
  // Static files and nested routes are never profile previews.
  assert.ok(!route.test("/favicon.ico"));
  assert.ok(!route.test("/pasteleria/torta-8f3k2z"));
  assert.ok(!route.test("/"));
  // A business that merely starts with a reserved word still gets its preview.
  assert.ok(route.test("/homero"));
  assert.ok(route.test("/product-store"));

  assert.ok(userAgent.test("WhatsApp/2.23.20.0 A"));
  assert.ok(userAgent.test("Slackbot-LinkExpanding 1.0 (+https://api.slack.com/robots)"));
  assert.ok(!userAgent.test("Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/120 Safari/537.36"));
  assert.equal(rewrite.destination, "/api/business-preview?businessId=:businessId");

  // Precedence: before the SPA fallback; the product rewrite never matches a single segment.
  const fallback = config.rewrites.findIndex((r) => r.destination === "/index.html");
  assert.ok(index < fallback);
  const productRewrite = config.rewrites.find((r) => r.destination.startsWith("/api/product-preview"));
  assert.ok(!compile(productRewrite).test("/pasteleria"));
  assert.ok(!route.test("/pasteleria/torta-8f3k2z"));
});
