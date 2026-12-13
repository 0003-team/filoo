export type Category = "image" | "audio" | "video" | "data";

export interface FfmpegStatus {
  installed: boolean;
  source: "local" | "system" | "none";
  path: string | null;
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
      onFfmpegProgress: (cb: (payload: { pct: number; stage: string }) => void) => () => void;
      convertBatch: (payload: {
        category: Category;
        files: string[];
        targetFormat: string;
        outputDir?: string | null;
        quality?: number;
        width?: number | null;
        height?: number | null;
      }) => Promise<BatchResponse>;
    };
  }
}
