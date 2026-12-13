import path from "node:path";
import { app, BrowserWindow, dialog, ipcMain, shell } from "electron";
import { convertImageFile, type ImageTargetFormat } from "./lib/image-conv";
import { convertDataFile, type DataTargetFormat } from "./lib/data-conv";
import { downloadFfmpegEngine, getFfmpegStatus } from "./lib/ffmpeg-mgr";
import { convertMediaFile, type AudioTargetFormat, type VideoTargetFormat } from "./lib/media-conv";

let mainWindow: BrowserWindow | null = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1080,
    height: 740,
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

  // Open external https:// links in the user's default system browser
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith("https://") || url.startsWith("http://")) {
      shell.openExternal(url);
    }
    return { action: "deny" };
  });
}

app.whenReady().then(() => {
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

ipcMain.handle("ffmpeg-status", async () => {
  return getFfmpegStatus(app.getPath("userData"));
});

ipcMain.handle("ffmpeg-download", async () => {
  return downloadFfmpegEngine(app.getPath("userData"), (pct, stage) => {
    mainWindow?.webContents.send("ffmpeg-progress", { pct, stage });
  });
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
    }
  ) => {
    const results: Array<{
      input: string;
      output?: string;
      sizeBytes?: number;
      ok: boolean;
      error?: string;
    }> = [];

    let ffmpegPath: string | null = null;
    if (payload.category === "audio" || payload.category === "video") {
      const status = await getFfmpegStatus(app.getPath("userData"));
      if (!status.installed || !status.path) {
        return {
          ok: false,
          error: "FFMPEG_MISSING",
          results: [],
        };
      }
      ffmpegPath = status.path;
    }

    for (const inputPath of payload.files) {
      try {
        const parsed = path.parse(inputPath);
        const destDir = payload.outputDir || path.join(parsed.dir, "Filoo_Output");
        const outPath = path.join(destDir, `${parsed.name}.${payload.targetFormat}`);

        let res: { outputPath: string; sizeBytes: number };
        if (payload.category === "image") {
          res = await convertImageFile(inputPath, outPath, {
            targetFormat: payload.targetFormat as ImageTargetFormat,
            quality: payload.quality,
            width: payload.width,
            height: payload.height,
          });
        } else if (payload.category === "data") {
          res = await convertDataFile(inputPath, outPath, payload.targetFormat as DataTargetFormat);
        } else {
          res = await convertMediaFile(
            ffmpegPath!,
            inputPath,
            outPath,
            payload.targetFormat as AudioTargetFormat | VideoTargetFormat
          );
        }
        results.push({ input: inputPath, output: res.outputPath, sizeBytes: res.sizeBytes, ok: true });
      } catch (err: unknown) {
        results.push({
          input: inputPath,
          ok: false,
          error: err instanceof Error ? err.message : "Conversion failed",
        });
      }
    }

    const firstOutput = results.find((r) => r.ok && r.output)?.output;
    return {
      ok: true,
      outputDir: firstOutput ? path.dirname(firstOutput) : payload.outputDir || null,
      results,
    };
  }
);
