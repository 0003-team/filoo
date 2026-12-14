import { contextBridge, ipcRenderer, webUtils } from "electron";

contextBridge.exposeInMainWorld("formatForge", {
  getFilePath: (file: File) => webUtils.getPathForFile(file),
  pickFiles: (category: "image" | "audio" | "video" | "data") => ipcRenderer.invoke("pick-files", category),
  pickOutputDir: () => ipcRenderer.invoke("pick-output-dir"),
  openFolder: (dirPath: string) => ipcRenderer.invoke("open-folder", dirPath),
  getFfmpegStatus: () => ipcRenderer.invoke("ffmpeg-status"),
  downloadFfmpeg: () => ipcRenderer.invoke("ffmpeg-download"),
  checkUpdate: () => ipcRenderer.invoke("check-update"),
  getContextMenuStatus: () => ipcRenderer.invoke("context-menu-status"),
  toggleContextMenu: (enable: boolean) => ipcRenderer.invoke("context-menu-toggle", enable),
  getInitialFile: () => ipcRenderer.invoke("get-initial-file"),
  getImagePreview: (filePath: string) => ipcRenderer.invoke("get-image-preview", filePath),
  cancelConvert: () => ipcRenderer.invoke("cancel-convert"),
  onFfmpegProgress: (cb: (payload: { pct: number; stage: string }) => void) => {
    const listener = (_: unknown, payload: { pct: number; stage: string }) => cb(payload);
    ipcRenderer.on("ffmpeg-progress", listener);
    return () => ipcRenderer.removeListener("ffmpeg-progress", listener);
  },
  onConvertProgress: (
    cb: (payload: { fileIndex: number; totalFiles: number; fileName: string; filePct: number; overallPct: number }) => void
  ) => {
    const listener = (
      _: unknown,
      payload: { fileIndex: number; totalFiles: number; fileName: string; filePct: number; overallPct: number }
    ) => cb(payload);
    ipcRenderer.on("convert-progress", listener);
    return () => ipcRenderer.removeListener("convert-progress", listener);
  },
  convertBatch: (payload: {
    category: "image" | "audio" | "video" | "data";
    files: string[];
    targetFormat: string;
    outputDir?: string | null;
    quality?: number;
    width?: number | null;
    height?: number | null;
    stripMetadata?: boolean;
    mergeImagesToPdf?: boolean;
    videoPreset?: "standard" | "telegram" | "hd720" | "fhd1080" | "mute";
    customOutputName?: string | null;
  }) => ipcRenderer.invoke("convert-batch", payload),
});
