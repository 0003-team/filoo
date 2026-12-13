import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import pngToIco from "png-to-ico";

export type ImageTargetFormat = "png" | "jpg" | "webp" | "ico" | "avif" | "tiff" | "gif";

export interface ImageConvertOptions {
  targetFormat: ImageTargetFormat;
  quality?: number; // 10 - 100
  width?: number | null;
  height?: number | null;
}

/**
 * Decodes the largest frame from a Windows .ico file (supports both PNG-compressed
 * and standard 32-bit/24-bit DIB/BMP icon frames) into a PNG buffer for Sharp.
 */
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
  // Case 1: Embedded PNG frame (89 50 4E 47)
  if (slice.length > 8 && slice[0] === 0x89 && slice[1] === 0x50 && slice[2] === 0x4e && slice[3] === 0x47) {
    return Buffer.from(slice);
  }

  // Case 2: Standard DIB / BITMAPINFOHEADER frame (32-bit BGRA or 24-bit BGR, bottom-up)
  if (slice.length < 40) throw new Error("Corrupted ICO DIB frame");
  const headerSize = slice.readUInt32LE(0);
  const dibWidth = slice.readInt32LE(4);
  const dibHeight = Math.abs(slice.readInt32LE(8)) / 2; // ICO height is doubled (XOR + AND masks)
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
      rgba[di] = slice[si + 2];     // R
      rgba[di + 1] = slice[si + 1]; // G
      rgba[di + 2] = slice[si];     // B
      rgba[di + 3] = bpp === 32 ? slice[si + 3] : 255; // A
    }
  }

  return sharp(rgba, { raw: { width: dibWidth, height: dibHeight, channels: 4 } }).png().toBuffer();
}

export async function convertImageFile(
  inputPath: string,
  outputPath: string,
  options: ImageConvertOptions
): Promise<{ outputPath: string; sizeBytes: number }> {
  const raw = await fs.readFile(inputPath);
  const ext = path.extname(inputPath).toLowerCase();

  const sourceBuffer = ext === ".ico" ? await decodeIcoToPng(raw) : raw;
  const quality = Math.min(Math.max(options.quality ?? 88, 10), 100);
  let pipeline = sharp(sourceBuffer, { animated: options.targetFormat === "gif" });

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
