import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";
import { execFile } from "node:child_process";
import AdmZip from "adm-zip";

const FFMPEG_WIN_URL = "https://www.gyan.dev/ffmpeg/builds/ffmpeg-release-essentials.zip";

export interface FfmpegStatus {
  installed: boolean;
  source: "local" | "system" | "none";
  path: string | null;
}

export function getLocalFfmpegPath(userDataDir: string): string {
  const binName = process.platform === "win32" ? "ffmpeg.exe" : "ffmpeg";
  return path.join(userDataDir, "bin", binName);
}

function checkSystemFfmpeg(): Promise<string | null> {
  return new Promise((resolve) => {
    const cmd = process.platform === "win32" ? "where" : "which";
    execFile(cmd, ["ffmpeg"], { timeout: 3000 }, (err, stdout) => {
      if (err || !stdout.trim()) return resolve(null);
      const first = stdout.trim().split(/\r?\n/)[0]?.trim();
      resolve(first || null);
    });
  });
}

export async function getFfmpegStatus(userDataDir: string): Promise<FfmpegStatus> {
  const localPath = getLocalFfmpegPath(userDataDir);
  if (fs.existsSync(localPath)) {
    return { installed: true, source: "local", path: localPath };
  }
  const sysPath = await checkSystemFfmpeg();
  if (sysPath) {
    return { installed: true, source: "system", path: sysPath };
  }
  return { installed: false, source: "none", path: null };
}

/**
 * Downloads the official FFmpeg essentials archive on demand (1-click) and extracts ffmpeg.exe
 * into the app's local bin directory so Audio & Video conversions work 100% offline thereafter.
 */
export async function downloadFfmpegEngine(
  userDataDir: string,
  onProgress: (pct: number, stage: string) => void
): Promise<FfmpegStatus> {
  if (process.platform !== "win32") {
    throw new Error("Automatic FFmpeg download is currently supported on Windows. Please install ffmpeg via your package manager.");
  }

  const binDir = path.join(userDataDir, "bin");
  await fsp.mkdir(binDir, { recursive: true });
  const zipPath = path.join(binDir, "ffmpeg-download.zip");

  onProgress(2, "downloading");
  const res = await fetch(FFMPEG_WIN_URL, { redirect: "follow" });
  if (!res.ok || !res.body) {
    throw new Error(`Failed to download FFmpeg (HTTP ${res.status})`);
  }

  const totalBytes = Number(res.headers.get("content-length") || 0);
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let received = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      chunks.push(value);
      received += value.byteLength;
      if (totalBytes > 0) {
        onProgress(Math.min(85, Math.round((received / totalBytes) * 85)), "downloading");
      }
    }
  }

  const fullBuf = Buffer.concat(chunks.map((c) => Buffer.from(c)));
  await fsp.writeFile(zipPath, fullBuf);

  onProgress(90, "extracting");
  const zip = new AdmZip(zipPath);
  const ffmpegEntry = zip.getEntries().find((e) => e.entryName.toLowerCase().endsWith("bin/ffmpeg.exe"));
  if (!ffmpegEntry) {
    await fsp.unlink(zipPath).catch(() => {});
    throw new Error("Could not locate ffmpeg.exe inside downloaded archive");
  }

  const destExe = getLocalFfmpegPath(userDataDir);
  await fsp.writeFile(destExe, ffmpegEntry.getData());
  await fsp.unlink(zipPath).catch(() => {});

  onProgress(100, "ready");
  return { installed: true, source: "local", path: destExe };
}
