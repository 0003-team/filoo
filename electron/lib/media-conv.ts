import fs from "node:fs/promises";
import path from "node:path";
import { spawn } from "node:child_process";

export type AudioTargetFormat = "mp3" | "wav" | "ogg" | "flac" | "m4a" | "aac";
export type VideoTargetFormat = "mp4" | "mkv" | "webm" | "mov" | "avi" | "gif" | "mp3";

export async function convertMediaFile(
  ffmpegPath: string,
  inputPath: string,
  outputPath: string,
  targetFormat: AudioTargetFormat | VideoTargetFormat
): Promise<{ outputPath: string; sizeBytes: number }> {
  await fs.mkdir(path.dirname(outputPath), { recursive: true });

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
    case "mp4":
      args.push("-codec:v", "libx264", "-preset", "fast", "-crf", "23", "-codec:a", "aac", "-movflags", "+faststart");
      break;
    case "webm":
      args.push("-codec:v", "libvpx-vp9", "-crf", "32", "-b:v", "0", "-codec:a", "libopus");
      break;
    case "gif":
      args.push("-vf", "fps=12,scale=640:-1:flags=lanczos", "-loop", "0");
      break;
    case "mkv":
    case "mov":
    case "avi":
      args.push("-codec:v", "libx264", "-preset", "fast", "-crf", "23", "-codec:a", "aac");
      break;
  }

  args.push(outputPath);

  await new Promise<void>((resolve, reject) => {
    const child = spawn(ffmpegPath, args, { windowsHide: true });
    let stderr = "";
    child.stderr.on("data", (chunk: Buffer) => {
      stderr += chunk.toString().slice(-400);
    });
    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`FFmpeg exited with code ${code}: ${stderr.trim().slice(-160)}`));
    });
  });

  const stat = await fs.stat(outputPath);
  return { outputPath, sizeBytes: stat.size };
}
