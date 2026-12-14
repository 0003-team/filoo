import { execFile } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export type QuickCategory = "image" | "audio" | "video";

export interface ContextMenuStatus {
  supported: boolean;
  enabled: boolean;
  registeredExe: string | null;
}

export type CliAction =
  | { type: "quick-convert"; category: QuickCategory; format: string; filePath: string }
  | { type: "open-file"; filePath: string }
  | { type: "none" };

interface SubMenuItem {
  key: string;
  label: string;
  args: string;
  separatorBefore?: boolean;
}

const CONTEXT_GROUPS: Record<QuickCategory, SubMenuItem[]> = {
  image: [
    { key: "01_png", label: "Convert to PNG", args: '--quick-convert image png "%1"' },
    { key: "02_ico", label: "Convert to ICO", args: '--quick-convert image ico "%1"' },
    { key: "03_jpg", label: "Convert to JPG", args: '--quick-convert image jpg "%1"' },
    { key: "04_webp", label: "Convert to WebP", args: '--quick-convert image webp "%1"' },
    { key: "05_pdf", label: "Convert to PDF", args: '--quick-convert image pdf "%1"' },
    { key: "06_more", label: "Convert to more formats...", args: '--open-file "%1"', separatorBefore: true },
  ],
  video: [
    { key: "01_mp3", label: "Extract Audio (MP3)", args: '--quick-convert video mp3 "%1"' },
    { key: "02_telegram", label: "Compress for Telegram (480p)", args: '--quick-convert video mp4-telegram "%1"' },
    { key: "03_mp4", label: "Convert to MP4", args: '--quick-convert video mp4 "%1"' },
    { key: "04_more", label: "Open in Filoo...", args: '--open-file "%1"', separatorBefore: true },
  ],
  audio: [
    { key: "01_mp3", label: "Convert to MP3", args: '--quick-convert audio mp3 "%1"' },
    { key: "02_wav", label: "Convert to WAV", args: '--quick-convert audio wav "%1"' },
    { key: "03_more", label: "Open in Filoo...", args: '--open-file "%1"', separatorBefore: true },
  ],
};

function baseRegKey(group: QuickCategory): string {
  return `HKCU\\Software\\Classes\\SystemFileAssociations\\${group}\\shell\\Filoo`;
}

async function runReg(args: string[]): Promise<string> {
  const { stdout } = await execFileAsync("reg.exe", args, { windowsHide: true });
  return stdout;
}

/**
 * Returns the persistent executable path for context menu registration.
 * For electron-builder Portable builds, PORTABLE_EXECUTABLE_FILE points to the real .exe
 * instead of the ephemeral %TEMP% unpacked binary.
 */
export function resolvePersistentExePath(): string {
  return process.env.PORTABLE_EXECUTABLE_FILE || process.execPath;
}

/**
 * Resolves a collision-safe output path right next to the source file:
 * e.g., photo.ico -> photo (1).ico -> photo (2).ico if the target already exists.
 */
export async function resolveUniqueOutputPath(dir: string, baseName: string, ext: string): Promise<string> {
  const cleanExt = ext.replace(/^\./, "");
  let candidate = path.join(dir, `${baseName}.${cleanExt}`);
  for (let n = 1; n <= 999; n++) {
    try {
      await fs.access(candidate);
      candidate = path.join(dir, `${baseName} (${n}).${cleanExt}`);
    } catch {
      return candidate;
    }
  }
  return path.join(dir, `${baseName}-${Date.now()}.${cleanExt}`);
}

/**
 * Parses Electron process.argv for --quick-convert or --open-file commands.
 */
export function parseCliAction(argv: string[]): CliAction {
  const qcIdx = argv.indexOf("--quick-convert");
  if (qcIdx !== -1 && argv.length >= qcIdx + 4) {
    const category = argv[qcIdx + 1] as QuickCategory;
    const format = argv[qcIdx + 2];
    const filePath = argv[qcIdx + 3];
    if ((category === "image" || category === "audio" || category === "video") && format && filePath) {
      return { type: "quick-convert", category, format, filePath };
    }
  }

  const openIdx = argv.indexOf("--open-file");
  if (openIdx !== -1 && argv.length >= openIdx + 2 && argv[openIdx + 1]) {
    return { type: "open-file", filePath: argv[openIdx + 1] };
  }

  return { type: "none" };
}

export function detectCategoryFromFile(filePath: string): "image" | "audio" | "video" | "data" {
  const ext = path.extname(filePath).toLowerCase().replace(/^\./, "");
  if (["mp3", "wav", "ogg", "flac", "m4a", "aac", "wma"].includes(ext)) return "audio";
  if (["mp4", "mkv", "webm", "mov", "avi", "flv", "wmv"].includes(ext)) return "video";
  if (["xlsx", "xls", "csv", "json", "md", "markdown"].includes(ext)) return "data";
  return "image";
}

export async function getContextMenuStatus(): Promise<ContextMenuStatus> {
  if (process.platform !== "win32") {
    return { supported: false, enabled: false, registeredExe: null };
  }
  try {
    const out = await runReg(["query", baseRegKey("image"), "/v", "Icon"]);
    const match = out.match(/Icon\s+REG_SZ\s+(.+)/i);
    const rawIcon = match?.[1]?.trim() || null;
    const registeredExe = rawIcon ? rawIcon.replace(/,0$/, "").replace(/^"|"$/g, "") : null;
    return { supported: true, enabled: true, registeredExe };
  } catch {
    return { supported: true, enabled: false, registeredExe: null };
  }
}

export async function installContextMenu(exePath = resolvePersistentExePath()): Promise<ContextMenuStatus> {
  if (process.platform !== "win32") {
    return { supported: false, enabled: false, registeredExe: null };
  }

  const iconValue = `"${exePath}",0`;

  for (const [group, items] of Object.entries(CONTEXT_GROUPS) as Array<[QuickCategory, SubMenuItem[]]>) {
    const root = baseRegKey(group);
    await runReg(["add", root, "/v", "MUIVerb", "/t", "REG_SZ", "/d", "Filoo", "/f"]);
    await runReg(["add", root, "/v", "Icon", "/t", "REG_SZ", "/d", iconValue, "/f"]);
    await runReg(["add", root, "/v", "SubCommands", "/t", "REG_SZ", "/d", "", "/f"]);

    for (const item of items) {
      const itemKey = `${root}\\shell\\${item.key}`;
      await runReg(["add", itemKey, "/v", "MUIVerb", "/t", "REG_SZ", "/d", item.label, "/f"]);
      if (item.separatorBefore) {
        // 0x20 = ECF_SEPARATORBEFORE in Windows Explorer cascading menus
        await runReg(["add", itemKey, "/v", "CommandFlags", "/t", "REG_DWORD", "/d", "32", "/f"]);
      }
      const cmd = `"${exePath}" ${item.args}`;
      await runReg(["add", `${itemKey}\\command`, "/ve", "/t", "REG_SZ", "/d", cmd, "/f"]);
    }
  }

  return getContextMenuStatus();
}

export async function uninstallContextMenu(): Promise<ContextMenuStatus> {
  if (process.platform !== "win32") {
    return { supported: false, enabled: false, registeredExe: null };
  }

  for (const group of Object.keys(CONTEXT_GROUPS) as QuickCategory[]) {
    try {
      await runReg(["delete", baseRegKey(group), "/f"]);
    } catch {
      // Key already absent
    }
  }

  return getContextMenuStatus();
}
