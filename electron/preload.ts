import { contextBridge, ipcRenderer, webUtils } from "electron";

contextBridge.exposeInMainWorld("formatForge", {
  getFilePath: (file: File) => webUtils.getPathForFile(file),
  pickFiles: (category: "image" | "audio" | "video" | "data") => ipcRenderer.invoke("pick-files", category),
  pickOutputDir: () => ipcRenderer.invoke("pick-output-dir"),
  openFolder: (dirPath: string) => ipcRenderer.invoke("open-folder", dirPath),
  getFfmpegStatus: () => ipcRenderer.invoke("ffmpeg-status"),
  downloadFfmpeg: () => ipcRenderer.invoke("ffmpeg-download"),
  onFfmpegProgress: (cb: (payload: { pct: number; stage: string }) => void) => {
    const listener = (_: unknown, payload: { pct: number; stage: string }) => cb(payload);
    ipcRenderer.on("ffmpeg-progress", listener);
    return () => ipcRenderer.removeListener("ffmpeg-progress", listener);
  },
  convertBatch: (payload: {
    category: "image" | "audio" | "video" | "data";
    files: string[];
    targetFormat: string;
    outputDir?: string | null;
    quality?: number;
    width?: number | null;
    height?: number | null;
  }) => ipcRenderer.invoke("convert-batch", payload),
});
