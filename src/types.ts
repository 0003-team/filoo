export type Category = "image" | "audio" | "video" | "data";
export type VideoPreset = "standard" | "telegram" | "hd720" | "fhd1080" | "mute";

export interface FfmpegStatus {
  installed: boolean;
  source: "local" | "system" | "none";
  path: string | null;
}

export interface UpdateCheckResult {
  hasUpdate: boolean;
  currentVersion: string;
  latestVersion: string;
  releaseUrl: string;
}

export interface ContextMenuStatus {
  supported: boolean;
  enabled: boolean;
  registeredExe: string | null;
}

export interface InitialOpenFile {
  filePath: string;
  category: Category;
}

export interface ImagePreviewInfo {
  dataUrl: string;
  width: number;
  height: number;
  sizeBytes: number;
}

export interface ConvertProgressPayload {
  fileIndex: number;
  totalFiles: number;
  fileName: string;
  filePct: number;
  overallPct: number;
}

export interface BatchResultItem {
  input: string;
  output?: string;
  sizeBytes?: number;
  ok: boolean;
  error?: string;
}

export interface BatchResponse {
  ok: boolean;
  cancelled?: boolean;
  error?: string;
  outputDir?: string | null;
  results: BatchResultItem[];
}

declare global {
  interface Window {
    formatForge?: {
      getFilePath: (file: File) => string;
      pickFiles: (category: Category) => Promise<string[]>;
      pickOutputDir: () => Promise<string | null>;
      openFolder: (dirPath: string) => Promise<void>;
      getFfmpegStatus: () => Promise<FfmpegStatus>;
      downloadFfmpeg: () => Promise<FfmpegStatus>;
      checkUpdate: () => Promise<UpdateCheckResult>;
      getContextMenuStatus: () => Promise<ContextMenuStatus>;
      toggleContextMenu: (enable: boolean) => Promise<ContextMenuStatus>;
      getInitialFile: () => Promise<InitialOpenFile | null>;
      getImagePreview: (filePath: string) => Promise<ImagePreviewInfo | null>;
      cancelConvert: () => Promise<{ ok: boolean }>;
      onFfmpegProgress: (cb: (payload: { pct: number; stage: string }) => void) => () => void;
      onConvertProgress: (cb: (payload: ConvertProgressPayload) => void) => () => void;
      convertBatch: (payload: {
        category: Category;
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
      }) => Promise<BatchResponse>;
    };
  }
}
