/**
 * Detección del códec de video en archivos MP4/MOV (mismo criterio que
 * `marky_backend/utils/video_codec.py` + `validate_video_codec`).
 *
 * .mp4/.mov son solo contenedores: el iPhone graba por defecto en HEVC (H.265),
 * que Chrome/Firefox no reproducen en muchos equipos. Se leen solo las
 * cabeceras de los átomos y el `moov`, nunca el archivo completo.
 */

const MAX_MOOV_BYTES = 32 * 1024 * 1024;
const CONTAINERS = new Set(["trak", "mdia", "minf", "stbl"]);
const BROWSER_SAFE_VIDEO_CODECS = new Set(["avc1", "avc3"]);
const HEVC_CODECS = new Set(["hvc1", "hev1", "dvh1", "dvhe"]);
const ISOBMFF_MIME_TYPES = new Set(["video/mp4", "video/quicktime"]);

export const COMPATIBLE_VIDEO_HINT =
  "Sube el video en MP4 con códec H.264. En iPhone: Ajustes > Cámara > Formatos > «Más compatible», o expórtalo con un conversor antes de subirlo.";

// FileReader en vez de Blob.arrayBuffer(): el jsdom de los tests no lo implementa.
const readSlice = (file: Blob, start: number, end: number): Promise<DataView> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(new DataView(reader.result as ArrayBuffer));
    reader.onerror = () => reject(reader.error);
    reader.readAsArrayBuffer(file.slice(start, end));
  });

const fourcc = (view: DataView, offset: number): string =>
  String.fromCharCode(
    view.getUint8(offset),
    view.getUint8(offset + 1),
    view.getUint8(offset + 2),
    view.getUint8(offset + 3),
  );

type Box = { type: string; start: number; end: number };

/** Átomos dentro de view[start, end): payload en [start, end). */
const iterBoxes = (view: DataView, start: number, end: number): Box[] => {
  const boxes: Box[] = [];
  let off = start;
  while (off + 8 <= end) {
    let size = view.getUint32(off);
    const type = fourcc(view, off + 4);
    let header = 8;
    if (size === 1) {
      if (off + 16 > end) break;
      size = Number(view.getBigUint64(off + 8));
      header = 16;
    } else if (size === 0) {
      size = end - off;
    }
    if (size < header || off + size > end) break;
    boxes.push({ type, start: off + header, end: off + size });
    off += size;
  }
  return boxes;
};

const readMoov = async (file: Blob): Promise<DataView | null> => {
  let off = 0;
  while (off + 8 <= file.size) {
    const head = await readSlice(file, off, Math.min(off + 16, file.size));
    if (head.byteLength < 8) return null;
    let size = head.getUint32(0);
    const type = fourcc(head, 4);
    let header = 8;
    if (size === 1) {
      if (head.byteLength < 16) return null;
      size = Number(head.getBigUint64(8));
      header = 16;
    } else if (size === 0) {
      size = file.size - off;
    }
    if (size < header) return null;
    if (type === "moov") {
      const length = size - header;
      if (length > MAX_MOOV_BYTES || off + size > file.size) return null;
      return readSlice(file, off + header, off + size);
    }
    off += size;
  }
  return null;
};

const trackVideoCodecs = (view: DataView, trak: Box, found: string[]) => {
  let handler: string | null = null;
  let stsd: Box | null = null;
  const stack: Array<{ parent: string; box: Box }> = [{ parent: "trak", box: trak }];
  while (stack.length) {
    const { parent, box } = stack.pop()!;
    for (const child of iterBoxes(view, box.start, box.end)) {
      // Solo el `hdlr` de `mdia` indica el tipo de pista; QuickTime trae otro
      // dentro de `minf` (data handler, p. ej. 'alis').
      if (child.type === "hdlr" && parent === "mdia" && child.end - child.start >= 12) {
        handler = fourcc(view, child.start + 8);
      } else if (child.type === "stsd") {
        stsd = child;
      } else if (CONTAINERS.has(child.type)) {
        stack.push({ parent: child.type, box: child });
      }
    }
  }
  if (handler !== "vide" || !stsd) return;
  for (const entry of iterBoxes(view, stsd.start + 8, stsd.end)) {
    found.push(entry.type);
  }
};

/**
 * Fourcc de las pistas de video (p. ej. ["avc1"] o ["hvc1"]), o null si la
 * estructura no se puede leer.
 */
export const detectVideoCodecs = async (file: Blob): Promise<string[] | null> => {
  try {
    const moov = await readMoov(file);
    if (!moov) return null;
    const found: string[] = [];
    for (const box of iterBoxes(moov, 0, moov.byteLength)) {
      if (box.type === "trak") trackVideoCodecs(moov, box, found);
    }
    return found;
  } catch {
    return null;
  }
};

/**
 * Mensaje de error si el MP4/MOV lleva un códec que no todos los navegadores
 * reproducen (HEVC, ProRes...). Si el archivo no se puede analizar devuelve
 * null y deja la decisión final al backend.
 */
export const getVideoCodecError = async (file: File): Promise<string | null> => {
  if (!ISOBMFF_MIME_TYPES.has(file.type)) return null;
  const codecs = await detectVideoCodecs(file);
  if (!codecs || codecs.length === 0) return null;
  if (codecs.some((codec) => HEVC_CODECS.has(codec))) {
    return `El video ${file.name} está en formato HEVC (H.265), que muchos navegadores no pueden reproducir. ${COMPATIBLE_VIDEO_HINT}`;
  }
  if (!codecs.every((codec) => BROWSER_SAFE_VIDEO_CODECS.has(codec))) {
    return `El formato del video ${file.name} no es compatible con todos los navegadores. ${COMPATIBLE_VIDEO_HINT}`;
  }
  return null;
};
