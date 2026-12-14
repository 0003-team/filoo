import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { convertImageFile, convertImagesToPdf, getImagePreview, sanitizeOutputName } from "../electron/lib/image-conv";
import { convertDataFile } from "../electron/lib/data-conv";
import { compareSemver } from "../electron/lib/updater";
import { detectCategoryFromFile, parseCliAction, resolveUniqueOutputPath } from "../electron/lib/context-menu";

describe("Filoo offline converters", () => {
  it("compares semver versions accurately for update checks", () => {
    expect(compareSemver("1.1.0", "1.0.2")).toBeGreaterThan(0);
    expect(compareSemver("v1.0.2", "1.0.2")).toBe(0);
    expect(compareSemver("1.0.1", "1.1.0")).toBeLessThan(0);
  });

  it("parses CLI quick-convert/open-file args and resolves unique sibling output paths", async () => {
    expect(parseCliAction(["Filoo.exe", "--quick-convert", "image", "ico", "C:\\pics\\logo.png"])).toEqual({
      type: "quick-convert",
      category: "image",
      format: "ico",
      filePath: "C:\\pics\\logo.png",
    });
    expect(parseCliAction(["Filoo.exe", "--open-file", "D:\\clips\\demo.mkv"])).toEqual({
      type: "open-file",
      filePath: "D:\\clips\\demo.mkv",
    });
    expect(parseCliAction(["Filoo.exe"])).toEqual({ type: "none" });

    expect(detectCategoryFromFile("song.flac")).toBe("audio");
    expect(detectCategoryFromFile("movie.mkv")).toBe("video");
    expect(detectCategoryFromFile("sheet.xlsx")).toBe("data");
    expect(detectCategoryFromFile("photo.webp")).toBe("image");

    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "ff-uniq-"));
    const first = await resolveUniqueOutputPath(tmpDir, "photo", "ico");
    expect(path.basename(first)).toBe("photo.ico");
    await fs.writeFile(first, "existing");
    const second = await resolveUniqueOutputPath(tmpDir, "photo", "ico");
    expect(path.basename(second)).toBe("photo (1).ico");
    await fs.rm(tmpDir, { recursive: true, force: true });
  });

  it("sanitizes custom output filenames safely", () => {
    expect(sanitizeOutputName("my-logo.png", "png")).toBe("my-logo");
    expect(sanitizeOutputName("  ../bad:name*?.webp  ", "webp")).toBe("badname");
    expect(sanitizeOutputName("گزارش-فروش", "pdf")).toBe("گزارش-فروش");
    expect(sanitizeOutputName("", "png")).toBe("");
  });

  it("converts PNG to WebP, JPG, PDF, and multi-size Windows ICO, and converts ICO back to PNG", async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "ff-img-"));
    const srcPng = path.join(tmpDir, "sample.png");
    const sampleBuf = await sharp({
      create: { width: 128, height: 128, channels: 4, background: { r: 16, g: 185, b: 129, alpha: 1 } },
    })
      .png()
      .toBuffer();
    await fs.writeFile(srcPng, sampleBuf);

    const preview = await getImagePreview(srcPng);
    expect(preview.dataUrl.startsWith("data:image/webp;base64,")).toBe(true);
    expect(preview.width).toBe(128);
    expect(preview.height).toBe(128);
    expect(preview.sizeBytes).toBeGreaterThan(0);

    const webpRes = await convertImageFile(srcPng, path.join(tmpDir, "out.webp"), { targetFormat: "webp", quality: 85 });
    expect(webpRes.sizeBytes).toBeGreaterThan(0);

    const jpgRes = await convertImageFile(srcPng, path.join(tmpDir, "out.jpg"), { targetFormat: "jpg", width: 64 });
    expect(jpgRes.sizeBytes).toBeGreaterThan(0);

    const pdfRes = await convertImagesToPdf([srcPng, srcPng], path.join(tmpDir, "merged.pdf"));
    expect(pdfRes.sizeBytes).toBeGreaterThan(0);

    const icoPath = path.join(tmpDir, "out.ico");
    const icoRes = await convertImageFile(srcPng, icoPath, { targetFormat: "ico" });
    expect(icoRes.sizeBytes).toBeGreaterThan(0);

    const fromIcoPng = path.join(tmpDir, "from-ico.png");
    const backRes = await convertImageFile(icoPath, fromIcoPng, { targetFormat: "png" });
    expect(backRes.sizeBytes).toBeGreaterThan(0);

    await fs.rm(tmpDir, { recursive: true, force: true });
  });

  it("converts JSON -> XLSX -> CSV and Markdown -> HTML", async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "ff-data-"));
    const jsonPath = path.join(tmpDir, "users.json");
    await fs.writeFile(jsonPath, JSON.stringify([{ name: "Ali", role: "Builder" }]), "utf-8");

    const xlsxPath = path.join(tmpDir, "users.xlsx");
    const xlsxRes = await convertDataFile(jsonPath, xlsxPath, "xlsx");
    expect(xlsxRes.sizeBytes).toBeGreaterThan(0);

    const csvPath = path.join(tmpDir, "users.csv");
    await convertDataFile(xlsxPath, csvPath, "csv");
    const csvText = await fs.readFile(csvPath, "utf-8");
    expect(csvText).toContain("Ali");

    const mdPath = path.join(tmpDir, "notes.md");
    await fs.writeFile(mdPath, "# Hello Filoo\n\nOffline converter.", "utf-8");
    const htmlPath = path.join(tmpDir, "notes.html");
    await convertDataFile(mdPath, htmlPath, "html");
    const htmlText = await fs.readFile(htmlPath, "utf-8");
    expect(htmlText).toContain("<h1>Hello Filoo</h1>");

    await fs.rm(tmpDir, { recursive: true, force: true });
  });
});
