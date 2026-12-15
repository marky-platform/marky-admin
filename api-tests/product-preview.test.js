const assert = require("node:assert/strict");
const { afterEach, test } = require("node:test");

const previewHandler = require("../api/product-preview");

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

test("renders escaped product Open Graph metadata and the first image", async () => {
  process.env.PRODUCT_PREVIEW_API_URL = "https://api.marky.test/api/v1";
  global.fetch = async () => ({
    ok: true,
    json: async () => ({
      public_path: "especial-8f3k2z",
      name: 'Torta <Especial> & "Rica"',
      description: "Chocolate & crema",
      media: [
        {
          media_type: "image",
          file: "https://cdn.marky.test/torta.jpg",
          thumbnail: "https://cdn.marky.test/torta.webp",
        },
      ],
    }),
  });
  const { response, result } = responseRecorder();

  await previewHandler(
    {
      method: "GET",
      headers: { host: "marky.one", "x-forwarded-proto": "https" },
      query: {
        businessId: "pasteleria",
        productPath: "especial-8f3k2z",
      },
    },
    response,
  );

  assert.equal(result.statusCode, 200);
  assert.match(
    result.body,
    /og:title" content="Torta &lt;Especial&gt; &amp; &quot;Rica&quot;"/,
  );
  assert.match(result.body, /og:description" content="Chocolate &amp; crema"/);
  assert.match(result.body, /og:image" content="https:\/\/cdn\.marky\.test\/torta\.webp"/);
  assert.match(
    result.body,
    /og:url" content="https:\/\/marky\.one\/pasteleria\/especial-8f3k2z"/,
  );
});

test("falls back to generic Marky metadata when the product API fails", async () => {
  process.env.PRODUCT_PREVIEW_API_URL = "https://api.marky.test/api/v1";
  global.fetch = async () => {
    throw new Error("offline");
  };
  const { response, result } = responseRecorder();

  await previewHandler(
    {
      method: "GET",
      headers: { host: "marky.one" },
      query: {
        businessId: "pasteleria",
        productPath: "especial-8f3k2z",
      },
    },
    response,
  );

  assert.equal(result.statusCode, 200);
  assert.match(result.body, /og:title" content="Marky"/);
  assert.match(
    result.body,
    /og:image" content="https:\/\/marky\.one\/android-chrome-512x512\.png"/,
  );
});

test("uses only HTTP images and falls back for unsafe schemes", () => {
  assert.equal(
    previewHandler.productImage(
      { media: [{ media_type: "image", file: "javascript:alert(1)" }] },
      "https://api.marky.test/api/v1",
      "https://marky.one",
    ),
    "https://marky.one/android-chrome-512x512.png",
  );
});


const productRequest = (method = "GET") => ({
  method,
  headers: { host: "marky.one" },
  query: {
    businessId: "pasteleria",
    productPath: "especial-8f3k2z",
  },
});

test("caches real product previews but never the generic fallback", async () => {
  process.env.PRODUCT_PREVIEW_API_URL = "https://api.marky.test/api/v1";
  global.fetch = async () => ({
    ok: true,
    json: async () => ({ name: "Torta", public_path: "especial-8f3k2z" }),
  });
  const ok = responseRecorder();
  await previewHandler(productRequest(), ok.response);
  assert.match(ok.result.headers["Cache-Control"], /s-maxage=300/);

  global.fetch = async () => ({ ok: false, json: async () => ({}) });
  const missing = responseRecorder();
  await previewHandler(productRequest(), missing.response);
  assert.equal(missing.result.headers["Cache-Control"], "no-store");
  assert.match(missing.result.body, /og:title" content="Marky"/);
});

test("aborts a slow product API and serves the uncached fallback", async () => {
  process.env.PRODUCT_PREVIEW_API_URL = "https://api.marky.test/api/v1";
  let aborted = false;
  global.fetch = (_url, { signal }) =>
    new Promise((_resolve, reject) => {
      signal.addEventListener("abort", () => {
        aborted = true;
        reject(new Error("aborted"));
      });
    });
  const { response, result } = responseRecorder();
  const started = Date.now();
  await previewHandler(productRequest(), response);

  assert.equal(aborted, true);
  assert.ok(Date.now() - started < 4000);
  assert.equal(result.statusCode, 200);
  assert.equal(result.headers["Cache-Control"], "no-store");
});

test("answers HEAD with headers only and rejects other methods", async () => {
  process.env.PRODUCT_PREVIEW_API_URL = "https://api.marky.test/api/v1";
  global.fetch = async () => ({
    ok: true,
    json: async () => ({ name: "Torta", public_path: "especial-8f3k2z" }),
  });
  const head = responseRecorder();
  await previewHandler(productRequest("HEAD"), head.response);
  assert.equal(head.result.statusCode, 200);
  assert.equal(head.result.body, "");
  assert.equal(head.result.headers["Content-Type"], "text/html; charset=utf-8");

  const post = responseRecorder();
  await previewHandler(productRequest("POST"), post.response);
  assert.equal(post.result.statusCode, 405);
  assert.equal(post.result.headers.Allow, "GET, HEAD");
});

test("answers a real 301 to the current URL when the readable name is stale, keeping the query", async () => {
  process.env.PRODUCT_PREVIEW_API_URL = "https://api.marky.test/api/v1";
  let requested;
  global.fetch = async (url) => {
    requested = url;
    return {
      ok: true,
      json: async () => ({ name: "Torta nueva", public_path: "torta-nueva-8f3k2z" }),
    };
  };
  const { response, result } = responseRecorder();
  await previewHandler(
    {
      method: "GET",
      headers: { host: "marky.one" },
      query: {
        businessId: "pasteleria",
        productPath: "torta-vieja-8f3k2z",
        mk_source: "ar_qr",
        view: "3d",
      },
    },
    response,
  );

  assert.equal(
    requested,
    "https://api.marky.test/api/v1/public/business/pasteleria/product-path/torta-vieja-8f3k2z/",
  );
  assert.equal(result.statusCode, 301);
  assert.equal(
    result.headers.Location,
    "https://marky.one/pasteleria/torta-nueva-8f3k2z?mk_source=ar_qr&view=3d",
  );
});

test("does not redirect when the URL is already the current one and uses it as canonical", async () => {
  process.env.PRODUCT_PREVIEW_API_URL = "https://api.marky.test/api/v1";
  global.fetch = async () => ({
    ok: true,
    json: async () => ({ name: "Torta", public_path: "especial-8f3k2z" }),
  });
  const { response, result } = responseRecorder();
  await previewHandler(productRequest(), response);
  assert.equal(result.statusCode, 200);
  assert.equal(result.headers.Location, undefined);
  assert.match(result.body, /rel="canonical" href="https:\/\/marky\.one\/pasteleria\/especial-8f3k2z"/);
});

test("never calls the API for traversal-like business ids or paths", async () => {
  process.env.PRODUCT_PREVIEW_API_URL = "https://api.marky.test/api/v1";
  let called = false;
  global.fetch = async () => {
    called = true;
    return { ok: true, json: async () => ({ name: "Otro", public_path: "x-8f3k2z" }) };
  };
  const cases = [
    { businessId: "..", productPath: "especial-8f3k2z" },
    { businessId: "a/b", productPath: "especial-8f3k2z" },
    { businessId: "pasteleria", productPath: "../especial-8f3k2z" },
    { businessId: "pasteleria", productPath: "a.b-8f3k2z" },
  ];
  for (const query of cases) {
    const { response, result } = responseRecorder();
    await previewHandler({ method: "GET", headers: { host: "marky.one" }, query }, response);
    assert.equal(result.statusCode, 200, JSON.stringify(query));
    assert.equal(result.headers["Cache-Control"], "no-store", JSON.stringify(query));
  }
  assert.equal(called, false);
});

test("skips the API for malformed paths and serves the generic preview", async () => {
  process.env.PRODUCT_PREVIEW_API_URL = "https://api.marky.test/api/v1";
  let called = false;
  global.fetch = async () => {
    called = true;
    return { ok: true, json: async () => ({}) };
  };
  const { response, result } = responseRecorder();
  await previewHandler(
    {
      method: "GET",
      headers: { host: "marky.one" },
      query: { businessId: "pasteleria", productPath: "sin-codigo-valido-X" },
    },
    response,
  );
  assert.equal(called, false);
  assert.equal(result.statusCode, 200);
  assert.equal(result.headers["Cache-Control"], "no-store");
});

test("vercel.json only sends crawler requests for canonical product URLs", () => {
  const config = require("../vercel.json");
  const rewrite = config.rewrites.find(
    (r) => r.destination.startsWith("/api/product-preview"),
  );
  // Equivalent of what path-to-regexp v6 (used by Vercel) compiles from the
  // source: each named param becomes its custom pattern or [^/#?]+?.
  const source = rewrite.source
    .replace(/\/:\w+\(/g, "/(")
    .replace(/\/:\w+/g, "/([^/#?]+?)");
  const route = new RegExp(`^${source}/?$`, "i");
  const userAgent = new RegExp(rewrite.has[0].value);

  assert.ok(route.test("/pasteleria/especial-8f3k2z"));
  assert.ok(route.test("/pasteleria/panetone-de-chocolate-8f3k2z"));
  assert.ok(!route.test("/reset-password/abc/token-123"));
  assert.ok(!route.test("/product/edit/12"));
  assert.ok(!route.test("/product/12"));
  assert.ok(!route.test("/account/configuration"));
  assert.ok(!route.test("/pasteleria/product/12"));
  assert.ok(!route.test("/pasteleria"));
  assert.ok(!route.test("/pasteleria/especial-8f3k2z/extra"));

  assert.ok(userAgent.test("WhatsApp/2.23.20.0 A"));
  assert.ok(userAgent.test("facebookexternalhit/1.1"));
  assert.ok(userAgent.test("Mozilla/5.0 (compatible; Discordbot/2.0)"));
  assert.ok(
    !userAgent.test(
      "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1",
    ),
  );
  assert.match(
    rewrite.destination,
    /businessId=:businessId&productPath=:productPath/,
  );
});
