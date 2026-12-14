import path from "node:path";
import type { ChildProcess } from "node:child_process";
import { app, BrowserWindow, dialog, ipcMain, Notification, shell } from "electron";
import {
  convertImageFile,
  convertImagesToPdf,
  getImagePreview,
  sanitizeOutputName,
  type ImageTargetFormat,
} from "./lib/image-conv";
import { convertDataFile, type DataTargetFormat } from "./lib/data-conv";
import { downloadFfmpegEngine, getFfmpegStatus } from "./lib/ffmpeg-mgr";
import { convertMediaFile, type AudioTargetFormat, type VideoPreset, type VideoTargetFormat } from "./lib/media-conv";
import { checkForAppUpdate } from "./lib/updater";
import {
  detectCategoryFromFile,
  getContextMenuStatus,
  installContextMenu,
  parseCliAction,
  resolveUniqueOutputPath,
  uninstallContextMenu,
} from "./lib/context-menu";

let mainWindow: BrowserWindow | null = null;
let cancelRequested = false;
let activeChild: ChildProcess | null = null;
let pendingOpenFile: { filePath: string; category: "image" | "audio" | "video" | "data" } | null = null;

if (process.platform === "win32") {
  app.setAppUserModelId("ir.ali0003.filoo");
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1080,
    height: 760,
    minWidth: 820,
    minHeight: 600,
    backgroundColor: "#09090B",
    autoHideMenuBar: true,
    icon: path.join(__dirname, "../dist/icon.png"),
    title: "Filoo",
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  if (process.env.VITE_DEV_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_URL);
  } else {
    mainWindow.loadFile(path.join(__dirname, "../dist/index.html"));
  }

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith("https://") || url.startsWith("http://")) {
      shell.openExternal(url);
    }
    return { action: "deny" };
  });
}

function showDesktopNotification(title: string, body: string, openDirOnClick?: string) {
  if (!Notification.isSupported()) return;
  const n = new Notification({
    title,
    body,
    icon: path.join(__dirname, "../dist/icon.png"),
  });
  if (openDirOnClick) {
    n.on("click", () => {
      shell.openPath(openDirOnClick);
    });
  }
  n.show();
}

async function runHeadlessQuickConvert(
  category: "image" | "audio" | "video",
  format: string,
  filePath: string
): Promise<boolean> {
  const parsed = path.parse(filePath);
  const isTelegramPreset = format === "mp4-telegram";
  const actualFormat = isTelegramPreset ? "mp4" : format;
  const baseName = isTelegramPreset ? `${parsed.name}-480p` : parsed.name;
  const outPath = await resolveUniqueOutputPath(parsed.dir, baseName, actualFormat);

  try {
    if (category === "image") {
      await convertImageFile(filePath, outPath, {
        targetFormat: actualFormat as ImageTargetFormat,
        quality: 88,
        stripMetadata: true,
      });
    } else {
      const status = await getFfmpegStatus(app.getPath("userData"));
      if (!status.installed || !status.path) {
        showDesktopNotification(
          "Filoo — FFmpeg Required",
          "Opening Filoo so you can download the FFmpeg engine with 1 click."
        );
        pendingOpenFile = { filePath, category };
        return false; // Fall through to open GUI
      }
      await convertMediaFile(
        status.path,
        filePath,
        outPath,
        actualFormat as AudioTargetFormat | VideoTargetFormat,
        isTelegramPreset ? { videoPreset: "telegram" } : undefined
      );
    }

    showDesktopNotification("Filoo", `Saved: ${path.basename(outPath)}`, parsed.dir);
    return true;
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Conversion failed";
    showDesktopNotification("Filoo — Conversion Failed", msg);
    return true;
  }
}

app.whenReady().then(async () => {
  const cliAction = parseCliAction(process.argv);

  if (cliAction.type === "quick-convert") {
    const handledHeadlessly = await runHeadlessQuickConvert(
      cliAction.category,
      cliAction.format,
      cliAction.filePath
    );
    if (handledHeadlessly) {
      setTimeout(() => app.quit(), 1200);
      return;
    }
  } else if (cliAction.type === "open-file") {
    pendingOpenFile = {
      filePath: cliAction.filePath,
      category: detectCategoryFromFile(cliAction.filePath),
    };
  }

  createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

ipcMain.handle("pick-files", async (_evt, category: "image" | "audio" | "video" | "data") => {
  const filtersMap = {
    image: [{ name: "Images", extensions: ["png", "jpg", "jpeg", "webp", "ico", "bmp", "tiff", "gif", "avif"] }],
    audio: [{ name: "Audio", extensions: ["mp3", "wav", "ogg", "flac", "m4a", "aac", "wma"] }],
    video: [{ name: "Video", extensions: ["mp4", "mkv", "webm", "mov", "avi", "flv", "wmv"] }],
    data: [{ name: "Data & Docs", extensions: ["xlsx", "xls", "csv", "json", "md", "markdown"] }],
  };
  const res = await dialog.showOpenDialog({
    properties: ["openFile", "multiSelections"],
    filters: filtersMap[category] || [],
  });
  return res.canceled ? [] : res.filePaths;
});

ipcMain.handle("pick-output-dir", async () => {
  const res = await dialog.showOpenDialog({ properties: ["openDirectory", "createDirectory"] });
  return res.canceled ? null : res.filePaths[0];
});

ipcMain.handle("open-folder", async (_evt, dirPath: string) => {
  if (dirPath) await shell.openPath(dirPath);
});

ipcMain.handle("ffmpeg-status", async () => getFfmpegStatus(app.getPath("userData")));

ipcMain.handle("ffmpeg-download", async () => {
  return downloadFfmpegEngine(app.getPath("userData"), (pct, stage) => {
    mainWindow?.webContents.send("ffmpeg-progress", { pct, stage });
  });
});

ipcMain.handle("check-update", async () => checkForAppUpdate(app.getVersion()));

ipcMain.handle("context-menu-status", async () => getContextMenuStatus());

ipcMain.handle("context-menu-toggle", async (_evt, enable: boolean) => {
  return enable ? installContextMenu() : uninstallContextMenu();
});

ipcMain.handle("get-initial-file", () => {
  const item = pendingOpenFile;
  pendingOpenFile = null;
  return item;
});

ipcMain.handle("get-image-preview", async (_evt, filePath: string) => {
  try {
    return await getImagePreview(filePath);
  } catch {
    return null;
  }
});

ipcMain.handle("cancel-convert", () => {
  cancelRequested = true;
  if (activeChild && !activeChild.killed) {
    activeChild.kill("SIGTERM");
  }
  return { ok: true };
});

ipcMain.handle(
  "convert-batch",
  async (
    _evt,
    payload: {
      category: "image" | "audio" | "video" | "data";
      files: string[];
      targetFormat: string;
      outputDir?: string | null;
      quality?: number;
      width?: number | null;
      height?: number | null;
      stripMetadata?: boolean;
      mergeImagesToPdf?: boolean;
      videoPreset?: VideoPreset;
      customOutputName?: string | null;
    }
  ) => {
    cancelRequested = false;
    activeChild = null;
    const results: Array<{ input: string; output?: string; sizeBytes?: number; ok: boolean; error?: string }> = [];

    let ffmpegPath: string | null = null;
    if (payload.category === "audio" || payload.category === "video") {
      const status = await getFfmpegStatus(app.getPath("userData"));
      if (!status.installed || !status.path) {
        return { ok: false, error: "FFMPEG_MISSING", results: [] };
      }
      ffmpegPath = status.path;
    }

    const total = payload.files.length;
    const sendProgress = (fileIndex: number, fileName: string, filePct: number) => {
      const overallPct = Math.min(100, Math.round(((fileIndex + filePct / 100) / Math.max(1, total)) * 100));
      mainWindow?.webContents.send("convert-progress", {
        fileIndex,
        totalFiles: total,
        fileName,
        filePct,
        overallPct,
      });
    };

    const cleanCustomName = sanitizeOutputName(payload.customOutputName, payload.targetFormat);

    // Special mode: merge all selected images into a single combined PDF
    if (payload.category === "image" && payload.targetFormat === "pdf" && payload.mergeImagesToPdf && total > 1) {
      try {
        const firstParsed = path.parse(payload.files[0]);
        const destDir = payload.outputDir || path.join(firstParsed.dir, "Filoo_Output");
        const pdfBase = cleanCustomName || `Filoo-Merged-${Date.now().toString().slice(-4)}`;
        const outPath = path.join(destDir, `${pdfBase}.pdf`);
        sendProgress(0, `${total} images → PDF`, 35);
        const res = await convertImagesToPdf(payload.files, outPath, payload.quality ?? 88);
        sendProgress(total - 1, path.basename(outPath), 100);
        results.push({ input: payload.files[0], output: res.outputPath, sizeBytes: res.sizeBytes, ok: true });
        return { ok: true, outputDir: path.dirname(res.outputPath), results };
      } catch (err: unknown) {
        results.push({
          input: payload.files[0],
          ok: false,
          error: err instanceof Error ? err.message : "PDF merge failed",
        });
        return { ok: true, outputDir: null, results };
      }
    }

    for (let i = 0; i < total; i++) {
      if (cancelRequested) break;
      const inputPath = payload.files[i];
      const parsed = path.parse(inputPath);
      const destDir = payload.outputDir || path.join(parsed.dir, "Filoo_Output");
      const baseName = cleanCustomName
        ? total === 1
          ? cleanCustomName
          : `${cleanCustomName}-${i + 1}`
        : parsed.name;
      const outPath = path.join(destDir, `${baseName}.${payload.targetFormat}`);

      sendProgress(i, parsed.base, 5);
      try {
        let res: { outputPath: string; sizeBytes: number };
        if (payload.category === "image") {
          res = await convertImageFile(inputPath, outPath, {
            targetFormat: payload.targetFormat as ImageTargetFormat,
            quality: payload.quality,
            width: payload.width,
            height: payload.height,
            stripMetadata: payload.stripMetadata,
          });
        } else if (payload.category === "data") {
          res = await convertDataFile(inputPath, outPath, payload.targetFormat as DataTargetFormat);
        } else {
          res = await convertMediaFile(
            ffmpegPath!,
            inputPath,
            outPath,
            payload.targetFormat as AudioTargetFormat | VideoTargetFormat,
            {
              videoPreset: payload.videoPreset,
              onProgress: (pct) => sendProgress(i, parsed.base, pct),
              onSpawn: (child) => {
                activeChild = child;
              },
            }
          );
          activeChild = null;
        }
        sendProgress(i, parsed.base, 100);
        results.push({ input: inputPath, output: res.outputPath, sizeBytes: res.sizeBytes, ok: true });
      } catch (err: unknown) {
        activeChild = null;
        const msg = err instanceof Error ? err.message : "Conversion failed";
        if (msg === "CANCELLED" || cancelRequested) {
          results.push({ input: inputPath, ok: false, error: "Cancelled by user" });
          break;
        }
        results.push({ input: inputPath, ok: false, error: msg });
      }
    }

    const firstOutput = results.find((r) => r.ok && r.output)?.output;
    return {
      ok: true,
      cancelled: cancelRequested,
      outputDir: firstOutput ? path.dirname(firstOutput) : payload.outputDir || null,
      results,
    };
  }
);
