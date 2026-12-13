import fs from "node:fs/promises";
import path from "node:path";
import { spawn, type ChildProcess } from "node:child_process";

export type AudioTargetFormat = "mp3" | "wav" | "ogg" | "flac" | "m4a" | "aac";
export type VideoTargetFormat = "mp4" | "mkv" | "webm" | "mov" | "avi" | "gif" | "mp3";
export type VideoPreset = "standard" | "telegram" | "hd720" | "fhd1080" | "mute";

function parseTimeToSeconds(hms: string): number {
  const parts = hms.split(":").map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return 0;
  return parts[0] * 3600 + parts[1] * 60 + parts[2];
}

export async function convertMediaFile(
  ffmpegPath: string,
  inputPath: string,
  outputPath: string,
  targetFormat: AudioTargetFormat | VideoTargetFormat,
  options?: {
    videoPreset?: VideoPreset;
    onProgress?: (pct: number) => void;
    onSpawn?: (child: ChildProcess) => void;
  }
): Promise<{ outputPath: string; sizeBytes: number }> {
  await fs.mkdir(path.dirname(outputPath), { recursive: true });

  const preset = options?.videoPreset || "standard";
  const args: string[] = ["-y", "-i", inputPath];

  switch (targetFormat) {
    case "mp3":
      args.push("-vn", "-codec:a", "libmp3lame", "-q:a", "2");
      break;
    case "wav":
      args.push("-vn", "-codec:a", "pcm_s16le");
      break;
    case "ogg":
      args.push("-vn", "-codec:a", "libvorbis", "-q:a", "4");
      break;
    case "flac":
      args.push("-vn", "-codec:a", "flac");
      break;
    case "m4a":
    case "aac":
      args.push("-vn", "-codec:a", "aac", "-b:a", "192k");
      break;
    case "gif":
      args.push("-vf", "fps=12,scale=640:-1:flags=lanczos", "-loop", "0");
      break;
    case "webm":
      if (preset === "hd720") args.push("-vf", "scale=-2:720");
      else if (preset === "fhd1080") args.push("-vf", "scale=-2:1080");
      else if (preset === "telegram") args.push("-vf", "scale=-2:480");
      args.push("-codec:v", "libvpx-vp9", "-crf", preset === "telegram" ? "36" : "32", "-b:v", "0");
      if (preset === "mute") args.push("-an");
      else args.push("-codec:a", "libopus");
      break;
    case "mp4":
    case "mkv":
    case "mov":
    case "avi": {
      if (preset === "telegram") {
        args.push("-vf", "scale=-2:480", "-codec:v", "libx264", "-preset", "fast", "-crf", "28");
      } else if (preset === "hd720") {
        args.push("-vf", "scale=-2:720", "-codec:v", "libx264", "-preset", "fast", "-crf", "23");
      } else if (preset === "fhd1080") {
        args.push("-vf", "scale=-2:1080", "-codec:v", "libx264", "-preset", "fast", "-crf", "22");
      } else {
        args.push("-codec:v", "libx264", "-preset", "fast", "-crf", "23");
      }
      if (preset === "mute") {
        args.push("-an");
      } else {
        args.push("-codec:a", "aac", "-b:a", preset === "telegram" ? "96k" : "128k");
      }
      if (targetFormat === "mp4") args.push("-movflags", "+faststart");
      break;
    }
  }

  args.push(outputPath);

  await new Promise<void>((resolve, reject) => {
    const child = spawn(ffmpegPath, args, { windowsHide: true });
    options?.onSpawn?.(child);
    let stderr = "";
    let durationSec = 0;

    child.stderr.on("data", (chunk: Buffer) => {
      const text = chunk.toString();
      stderr = (stderr + text).slice(-600);

      if (durationSec === 0) {
        const durMatch = text.match(/Duration:\s*(\d{2}:\d{2}:\d{2}\.\d+)/);
        if (durMatch) durationSec = parseTimeToSeconds(durMatch[1]);
      }
      if (durationSec > 0 && options?.onProgress) {
        const timeMatch = text.match(/time=(\d{2}:\d{2}:\d{2}\.\d+)/);
        if (timeMatch) {
          const cur = parseTimeToSeconds(timeMatch[1]);
          const pct = Math.min(99, Math.max(1, Math.round((cur / durationSec) * 100)));
          options.onProgress(pct);
        }
      }
    });

    child.on("error", reject);
    child.on("close", (code, signal) => {
      if (signal === "SIGTERM" || signal === "SIGKILL") {
        reject(new Error("CANCELLED"));
      } else if (code === 0) {
        options?.onProgress?.(100);
        resolve();
      } else {
        reject(new Error(`FFmpeg exited with code ${code}: ${stderr.trim().slice(-160)}`));
      }
    });
  });

  const stat = await fs.stat(outputPath);
  return { outputPath, sizeBytes: stat.size };
}
