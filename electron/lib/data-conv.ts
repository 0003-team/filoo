import fs from "node:fs/promises";
import path from "node:path";
import * as XLSX from "xlsx";
import { marked } from "marked";

export type DataTargetFormat = "json" | "csv" | "xlsx" | "html";

export async function convertDataFile(
  inputPath: string,
  outputPath: string,
  targetFormat: DataTargetFormat
): Promise<{ outputPath: string; sizeBytes: number }> {
  const ext = path.extname(inputPath).toLowerCase();
  await fs.mkdir(path.dirname(outputPath), { recursive: true });

  // Markdown -> styled HTML
  if (ext === ".md" || ext === ".markdown") {
    if (targetFormat !== "html") {
      throw new Error("Markdown files can only be converted to HTML");
    }
    const md = await fs.readFile(inputPath, "utf-8");
    const body = await marked.parse(md);
    const title = path.basename(inputPath, ext);
    const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${title}</title>
  <style>body{font-family:Inter,system-ui,sans-serif;max-width:780px;margin:48px auto;padding:0 20px;line-height:1.7;color:#18181b}pre{background:#f4f4f5;padding:14px;border-radius:8px;overflow:auto}code{font-family:monospace}</style>
</head>
<body>${body}</body>
</html>`;
    await fs.writeFile(outputPath, html, "utf-8");
    return { outputPath, sizeBytes: Buffer.byteLength(html, "utf-8") };
  }

  // Tabular data: XLSX <-> CSV <-> JSON
  let rows: Record<string, unknown>[] = [];
  if (ext === ".json") {
    const raw = JSON.parse(await fs.readFile(inputPath, "utf-8"));
    rows = Array.isArray(raw) ? raw : [raw];
  } else if (ext === ".csv" || ext === ".xlsx" || ext === ".xls") {
    const buf = await fs.readFile(inputPath);
    const wb = XLSX.read(buf, { type: "buffer" });
    const firstSheet = wb.SheetNames[0];
    rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets[firstSheet], { defval: "" });
  } else {
    throw new Error(`Unsupported input data format: ${ext}`);
  }

  if (targetFormat === "json") {
    const text = JSON.stringify(rows, null, 2);
    await fs.writeFile(outputPath, text, "utf-8");
    return { outputPath, sizeBytes: Buffer.byteLength(text, "utf-8") };
  }

  const sheet = XLSX.utils.json_to_sheet(rows);
  if (targetFormat === "csv") {
    const csv = XLSX.utils.sheet_to_csv(sheet);
    await fs.writeFile(outputPath, csv, "utf-8");
    return { outputPath, sizeBytes: Buffer.byteLength(csv, "utf-8") };
  }

  if (targetFormat === "xlsx") {
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, sheet, "Sheet1");
    const outBuf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" }) as Buffer;
    await fs.writeFile(outputPath, outBuf);
    return { outputPath, sizeBytes: outBuf.byteLength };
  }

  if (targetFormat === "html") {
    const tableHtml = XLSX.utils.sheet_to_html(sheet);
    await fs.writeFile(outputPath, tableHtml, "utf-8");
    return { outputPath, sizeBytes: Buffer.byteLength(tableHtml, "utf-8") };
  }

  throw new Error(`Unsupported target data format: ${targetFormat}`);
}
