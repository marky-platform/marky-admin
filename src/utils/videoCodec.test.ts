import { detectVideoCodecs, getVideoCodecError } from "./videoCodec";

const ascii = (s: string) => Array.from(s, (c) => c.charCodeAt(0));
const u32 = (n: number) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
const box = (type: string, payload: number[] = []) => [
  ...u32(8 + payload.length),
  ...ascii(type),
  ...payload,
];
const zeros = (n: number) => new Array(n).fill(0);

const videoMoov = (codec: string, qtDataHandler = false) => {
  const hdlr = box("hdlr", [...zeros(4), ...ascii("mhlr"), ...ascii("vide"), ...zeros(12)]);
  const stsd = box("stsd", [...zeros(4), ...u32(1), ...box(codec, zeros(8))]);
  let minfChildren = box("stbl", stsd);
  if (qtDataHandler) {
    // QuickTime agrega un `hdlr` 'alis' dentro de `minf` que no es el tipo de pista.
    minfChildren = [
      ...box("hdlr", [...zeros(4), ...ascii("dhlr"), ...ascii("alis"), ...zeros(12)]),
      ...minfChildren,
    ];
  }
  return box("moov", box("trak", box("mdia", [...hdlr, ...box("minf", minfChildren)])));
};

const isobmffFile = (
  name: string,
  type: string,
  { brand = "mp42", codec = "avc1", moovFirst = true, qtDataHandler = false } = {},
) => {
  const ftyp = box("ftyp", [...ascii(brand), ...zeros(4), ...ascii(brand)]);
  const moov = videoMoov(codec, qtDataHandler);
  const mdat = box("mdat", zeros(32));
  const bytes = [...ftyp, ...(moovFirst ? [...moov, ...mdat] : [...mdat, ...moov])];
  return new File([new Uint8Array(bytes)], name, { type });
};

const iphoneMov = (codec: string) =>
  isobmffFile("IMG_0001.mov", "video/quicktime", {
    brand: "qt  ",
    codec,
    moovFirst: false,
    qtDataHandler: true,
  });

describe("detectVideoCodecs", () => {
  it("reads the codec of an MP4 with moov before mdat", async () => {
    expect(await detectVideoCodecs(isobmffFile("a.mp4", "video/mp4"))).toEqual(["avc1"]);
  });

  it("reads the codec of an iPhone-style MOV with moov after mdat", async () => {
    expect(await detectVideoCodecs(iphoneMov("hvc1"))).toEqual(["hvc1"]);
  });

  it("returns null when there is no moov", async () => {
    const file = new File([new Uint8Array(box("ftyp", ascii("mp42")))], "a.mp4", {
      type: "video/mp4",
    });
    expect(await detectVideoCodecs(file)).toBeNull();
  });
});

describe("getVideoCodecError", () => {
  it("accepts H.264 MP4 and MOV", async () => {
    expect(await getVideoCodecError(isobmffFile("a.mp4", "video/mp4"))).toBeNull();
    expect(await getVideoCodecError(iphoneMov("avc1"))).toBeNull();
  });

  it("rejects HEVC with the iPhone hint", async () => {
    const error = await getVideoCodecError(iphoneMov("hvc1"));
    expect(error).toContain("HEVC (H.265)");
    expect(error).toContain("«Más compatible»");
    expect(await getVideoCodecError(isobmffFile("b.mp4", "video/mp4", { codec: "hev1" }))).toContain(
      "HEVC",
    );
  });

  it("rejects other non-H.264 codecs such as ProRes", async () => {
    expect(await getVideoCodecError(iphoneMov("apcn"))).toContain("no es compatible");
  });

  it("does not inspect WebM, images or unparseable files", async () => {
    expect(
      await getVideoCodecError(new File([new Uint8Array(8)], "a.webm", { type: "video/webm" })),
    ).toBeNull();
    expect(
      await getVideoCodecError(new File([new Uint8Array(8)], "a.jpg", { type: "image/jpeg" })),
    ).toBeNull();
    expect(
      await getVideoCodecError(new File([new Uint8Array(8)], "a.mp4", { type: "video/mp4" })),
    ).toBeNull();
  });
});
