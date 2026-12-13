import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import pngToIco from "png-to-ico";
import { PDFDocument } from "@cantoo/pdf-lib";

export type ImageTargetFormat = "png" | "jpg" | "webp" | "ico" | "avif" | "tiff" | "gif" | "pdf";

export interface ImageConvertOptions {
  targetFormat: ImageTargetFormat;
  quality?: number; // 10 - 100
  width?: number | null;
  height?: number | null;
  stripMetadata?: boolean;
}

async function decodeIcoToPng(buf: Buffer): Promise<Buffer> {
  if (buf.length < 22 || buf.readUInt16LE(0) !== 0 || buf.readUInt16LE(2) !== 1) {
    throw new Error("Invalid ICO file header");
  }
  const count = buf.readUInt16LE(4);
  let bestEntry: { width: number; height: number; slice: Buffer } | null = null;

  for (let i = 0; i < count; i++) {
    const off = 6 + i * 16;
    if (off + 16 > buf.length) break;
    const w = buf[off] || 256;
    const h = buf[off + 1] || 256;
    const size = buf.readUInt32LE(off + 8);
    const dataOffset = buf.readUInt32LE(off + 12);
    if (dataOffset + size > buf.length) continue;
    const slice = buf.subarray(dataOffset, dataOffset + size);
    if (!bestEntry || w * h > bestEntry.width * bestEntry.height) {
      bestEntry = { width: w, height: h, slice };
    }
  }

  if (!bestEntry) throw new Error("No valid icon frames found in ICO file");

  const { slice } = bestEntry;
  if (slice.length > 8 && slice[0] === 0x89 && slice[1] === 0x50 && slice[2] === 0x4e && slice[3] === 0x47) {
    return Buffer.from(slice);
  }

  if (slice.length < 40) throw new Error("Corrupted ICO DIB frame");
  const headerSize = slice.readUInt32LE(0);
  const dibWidth = slice.readInt32LE(4);
  const dibHeight = Math.abs(slice.readInt32LE(8)) / 2;
  const bpp = slice.readUInt16LE(14);

  if ((bpp !== 32 && bpp !== 24) || dibWidth <= 0 || dibHeight <= 0) {
    throw new Error(`Unsupported ICO bit depth (${bpp}bpp)`);
  }

  const rgba = Buffer.alloc(dibWidth * dibHeight * 4);
  const bytesPerPixel = bpp / 8;
  const rowStride = Math.ceil((dibWidth * bytesPerPixel) / 4) * 4;
  const pixelStart = headerSize;

  for (let y = 0; y < dibHeight; y++) {
    const srcRow = pixelStart + (dibHeight - 1 - y) * rowStride;
    for (let x = 0; x < dibWidth; x++) {
      const si = srcRow + x * bytesPerPixel;
      const di = (y * dibWidth + x) * 4;
      rgba[di] = slice[si + 2];
      rgba[di + 1] = slice[si + 1];
      rgba[di + 2] = slice[si];
      rgba[di + 3] = bpp === 32 ? slice[si + 3] : 255;
    }
  }

  return sharp(rgba, { raw: { width: dibWidth, height: dibHeight, channels: 4 } }).png().toBuffer();
}

export interface ImagePreviewInfo {
  dataUrl: string;
  width: number;
  height: number;
  sizeBytes: number;
}

/**
 * Sanitizes a user-supplied output filename (without extension).
 * Strips invalid OS characters, path separators, traversal sequences, and duplicate target extensions.
 */
export function sanitizeOutputName(rawName: string | null | undefined, targetFormat: string): string {
  if (!rawName) return "";
  let clean = rawName
    .trim()
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, "")
    .replace(/\.{2,}/g, ".")
    .replace(/^[.\s]+|[.\s]+$/g, "");

  const extSuffix = `.${targetFormat.toLowerCase()}`;
  if (clean.toLowerCase().endsWith(extSuffix)) {
    clean = clean.slice(0, -extSuffix.length).replace(/[.\s]+$/g, "");
  }
  return clean.slice(0, 120);
}

export async function getImagePreview(inputPath: string): Promise<ImagePreviewInfo> {
  const [raw, stat] = await Promise.all([fs.readFile(inputPath), fs.stat(inputPath)]);
  const ext = path.extname(inputPath).toLowerCase();
  const src = ext === ".ico" ? await decodeIcoToPng(raw) : raw;

  const instance = sharp(src).rotate();
  const meta = await instance.metadata();
  const thumbBuf = await instance
    .resize(120, 120, { fit: "cover", position: "centre" })
    .webp({ quality: 78 })
    .toBuffer();

  return {
    dataUrl: `data:image/webp;base64,${thumbBuf.toString("base64")}`,
    width: meta.width ?? 0,
    height: meta.height ?? 0,
    sizeBytes: stat.size,
  };
}

export async function convertImagesToPdf(
  inputPaths: string[],
  outputPath: string,
  quality = 88
): Promise<{ outputPath: string; sizeBytes: number }> {
  const doc = await PDFDocument.create();
  for (const inputPath of inputPaths) {
    const raw = await fs.readFile(inputPath);
    const ext = path.extname(inputPath).toLowerCase();
    const src = ext === ".ico" ? await decodeIcoToPng(raw) : raw;
    const jpgBuf = await sharp(src).flatten({ background: "#FFFFFF" }).jpeg({ quality }).toBuffer();
    const embedded = await doc.embedJpg(jpgBuf);
    const { width, height } = embedded.scale(1);
    const page = doc.addPage([width, height]);
    page.drawImage(embedded, { x: 0, y: 0, width, height });
  }
  const pdfBytes = await doc.save({ useObjectStreams: true });
  await fs.mkdir(path.dirname(outputPath), { recursive: true });
  await fs.writeFile(outputPath, pdfBytes);
  return { outputPath, sizeBytes: pdfBytes.byteLength };
}

export async function convertImageFile(
  inputPath: string,
  outputPath: string,
  options: ImageConvertOptions
): Promise<{ outputPath: string; sizeBytes: number }> {
  if (options.targetFormat === "pdf") {
    return convertImagesToPdf([inputPath], outputPath, options.quality ?? 88);
  }

  const raw = await fs.readFile(inputPath);
  const ext = path.extname(inputPath).toLowerCase();

  const sourceBuffer = ext === ".ico" ? await decodeIcoToPng(raw) : raw;
  const quality = Math.min(Math.max(options.quality ?? 88, 10), 100);
  let pipeline = sharp(sourceBuffer, { animated: options.targetFormat === "gif" });

  if (options.stripMetadata === false) {
    pipeline = pipeline.withMetadata();
  }

  if (options.width || options.height) {
    pipeline = pipeline.resize({
      width: options.width || undefined,
      height: options.height || undefined,
      fit: "inside",
      withoutEnlargement: false,
    });
  }

  let outBuffer: Buffer;
  switch (options.targetFormat) {
    case "ico": {
      const squarePng = await sharp(sourceBuffer)
        .resize(256, 256, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
        .png()
        .toBuffer();
      outBuffer = await pngToIco(squarePng);
      break;
    }
    case "png":
      outBuffer = await pipeline.png({ compressionLevel: 8 }).toBuffer();
      break;
    case "jpg":
      outBuffer = await pipeline.flatten({ background: "#FFFFFF" }).jpeg({ quality, mozjpeg: true }).toBuffer();
      break;
    case "webp":
      outBuffer = await pipeline.webp({ quality }).toBuffer();
      break;
    case "avif":
      outBuffer = await pipeline.avif({ quality: Math.min(quality, 80) }).toBuffer();
      break;
    case "tiff":
      outBuffer = await pipeline.tiff({ quality }).toBuffer();
      break;
    case "gif":
      outBuffer = await pipeline.gif().toBuffer();
      break;
    default:
      throw new Error(`Unsupported target image format: ${options.targetFormat}`);
  }

  await fs.mkdir(path.dirname(outputPath), { recursive: true });
  await fs.writeFile(outputPath, outBuffer);
  return { outputPath, sizeBytes: outBuffer.byteLength };
}
