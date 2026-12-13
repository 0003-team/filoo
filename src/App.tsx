import { useCallback, useEffect, useState, type DragEvent } from "react";
import {
  CheckCircle2,
  Download,
  FileCode2,
  Film,
  FolderOpen,
  Image as ImageIcon,
  Languages,
  Moon,
  Music,
  Play,
  Sun,
  Trash2,
  UploadCloud,
  XCircle,
} from "lucide-react";
import { translations, type Lang, type TKey } from "./i18n";
import type { BatchResultItem, Category, FfmpegStatus } from "./types";

const FORMAT_OPTIONS: Record<Category, string[]> = {
  image: ["png", "jpg", "webp", "ico", "avif", "tiff", "gif"],
  audio: ["mp3", "wav", "ogg", "flac", "m4a", "aac"],
  video: ["mp4", "mkv", "webm", "mov", "avi", "gif", "mp3"],
  data: ["json", "csv", "xlsx", "html"],
};

function fileNameOnly(fullPath: string): string {
  const parts = fullPath.split(/[\\/]/);
  return parts[parts.length - 1] || fullPath;
}

function formatBytes(bytes?: number): string {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function App() {
  const [lang, setLang] = useState<Lang>(() => (localStorage.getItem("ff_lang") === "fa" ? "fa" : "en"));
  const [dark, setDark] = useState<boolean>(() => localStorage.getItem("ff_theme") !== "light");
  const [category, setCategory] = useState<Category>("image");
  const [targetFormat, setTargetFormat] = useState<string>("webp");
  const [files, setFiles] = useState<string[]>([]);
  const [outputDir, setOutputDir] = useState<string | null>(null);
  const [quality, setQuality] = useState(88);
  const [width, setWidth] = useState("");
  const [height, setHeight] = useState("");
  const [dragging, setDragging] = useState(false);
  const [converting, setConverting] = useState(false);
  const [results, setResults] = useState<BatchResultItem[]>([]);
  const [lastOutputDir, setLastOutputDir] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // FFmpeg status & 1-click download state
  const [ffmpeg, setFfmpeg] = useState<FfmpegStatus>({ installed: false, source: "none", path: null });
  const [downloadingFfmpeg, setDownloadingFfmpeg] = useState(false);
  const [ffmpegProgress, setFfmpegProgress] = useState<{ pct: number; stage: string } | null>(null);

  const t = useCallback((k: TKey) => translations[lang][k], [lang]);
  const bridge = window.formatForge;

  useEffect(() => {
    document.documentElement.dir = lang === "fa" ? "rtl" : "ltr";
    document.documentElement.lang = lang;
    localStorage.setItem("ff_lang", lang);
  }, [lang]);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.setItem("ff_theme", dark ? "dark" : "light");
  }, [dark]);

  useEffect(() => {
    if (!bridge) return;
    bridge.getFfmpegStatus().then(setFfmpeg).catch(() => {});
    const off = bridge.onFfmpegProgress((p) => setFfmpegProgress(p));
    return () => off();
  }, [bridge]);

  const switchCategory = (next: Category) => {
    setCategory(next);
    setTargetFormat(FORMAT_OPTIONS[next][0]);
    setFiles([]);
    setResults([]);
    setError(null);
  };

  const handlePickFiles = async () => {
    if (!bridge) {
      setError(t("desktopOnlyNote"));
      return;
    }
    const picked = await bridge.pickFiles(category);
    if (picked.length > 0) {
      setFiles((prev) => Array.from(new Set([...prev, ...picked])));
      setResults([]);
      setError(null);
    }
  };

  const handleDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    if (!bridge) return;
    const dropped = Array.from(e.dataTransfer.files || [])
      .map((f) => bridge.getFilePath(f))
      .filter(Boolean);
    if (dropped.length > 0) {
      setFiles((prev) => Array.from(new Set([...prev, ...dropped])));
      setResults([]);
      setError(null);
    }
  };

  const handleDownloadFfmpeg = async () => {
    if (!bridge) return;
    setError(null);
    setDownloadingFfmpeg(true);
    setFfmpegProgress({ pct: 1, stage: "downloading" });
    try {
      const status = await bridge.downloadFfmpeg();
      setFfmpeg(status);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "FFmpeg download failed");
    } finally {
      setDownloadingFfmpeg(false);
    }
  };

  const handleConvert = async () => {
    if (!bridge || files.length === 0) return;
    setError(null);
    setConverting(true);
    setResults([]);
    try {
      const res = await bridge.convertBatch({
        category,
        files,
        targetFormat,
        outputDir,
        quality,
        width: width ? Number(width) : null,
        height: height ? Number(height) : null,
      });
      if (!res.ok && res.error === "FFMPEG_MISSING") {
        setError(t("ffmpegMissingTitle"));
      } else {
        setResults(res.results);
        setLastOutputDir(res.outputDir || null);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Conversion failed");
    } finally {
      setConverting(false);
    }
  };

  const needsFfmpeg = (category === "audio" || category === "video") && !ffmpeg.installed;
  const categories: Array<{ id: Category; icon: typeof ImageIcon; accent: string }> = [
    { id: "image", icon: ImageIcon, accent: "text-emerald-500" },
    { id: "audio", icon: Music, accent: "text-sky-500" },
    { id: "video", icon: Film, accent: "text-amber-500" },
    { id: "data", icon: FileCode2, accent: "text-violet-400" },
  ];

  const inputCls =
    "w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-3 py-2 text-xs text-zinc-950 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500";

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-zinc-200/80 dark:border-zinc-800/80 bg-white/85 dark:bg-[#09090B]/85 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <img src="./icon.png" alt="Filoo" className="w-8 h-8 rounded-lg object-contain" />
            <div>
              <div className="font-semibold text-[15px] leading-tight text-zinc-950 dark:text-zinc-50">Filoo</div>
              <div className="text-[11px] text-zinc-500">{t("appSubtitle")}</div>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setLang((p) => (p === "en" ? "fa" : "en"))}
              className="h-8 px-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs font-medium flex items-center gap-1.5 cursor-pointer"
            >
              <Languages className="w-3.5 h-3.5" />
              <span>{lang === "en" ? "فا" : "EN"}</span>
            </button>
            <button
              onClick={() => setDark((p) => !p)}
              aria-label="Toggle theme"
              className="h-8 w-8 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center justify-center cursor-pointer"
            >
              {dark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-7 space-y-6">
        {/* 4 Category Section Cards */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {categories.map((cat) => {
            const Icon = cat.icon;
            const active = category === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => switchCategory(cat.id)}
                className={`text-start rounded-2xl border p-4 transition cursor-pointer space-y-2 ${
                  active
                    ? "border-emerald-500 bg-emerald-500/8 dark:bg-emerald-500/10"
                    : "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] hover:border-zinc-300 dark:hover:border-zinc-700"
                }`}
              >
                <div className="flex items-center justify-between">
                  <Icon className={`w-5 h-5 ${cat.accent}`} />
                  {cat.id === "image" || cat.id === "data" ? (
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                      OFFLINE
                    </span>
                  ) : (
                    <span
                      className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                        ffmpeg.installed
                          ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                          : "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                      }`}
                    >
                      {ffmpeg.installed ? "READY" : "FFMPEG"}
                    </span>
                  )}
                </div>
                <div className="font-semibold text-sm text-zinc-950 dark:text-zinc-50">
                  {t(`cat_${cat.id}` as TKey)}
                </div>
              </button>
            );
          })}
        </section>

        {/* Active Section Description */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <p className="text-xs text-zinc-500 dark:text-zinc-400">{t(`desc_${category}` as TKey)}</p>
          {(category === "audio" || category === "video") && ffmpeg.installed && (
            <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-emerald-500">
              <CheckCircle2 className="w-3.5 h-3.5" />
              {t("ffmpegReady")} ({ffmpeg.source})
            </span>
          )}
        </div>

        {/* 1-Click FFmpeg Download Banner when missing */}
        {needsFfmpeg && (
          <div className="rounded-2xl border border-amber-500/35 bg-amber-500/10 p-5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <h3 className="text-sm font-semibold text-amber-700 dark:text-amber-300">{t("ffmpegMissingTitle")}</h3>
                <p className="text-xs text-zinc-600 dark:text-zinc-400 max-w-2xl">{t("ffmpegMissingDesc")}</p>
              </div>
              <button
                onClick={handleDownloadFfmpeg}
                disabled={downloadingFfmpeg}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-semibold shrink-0 disabled:opacity-60 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                {downloadingFfmpeg
                  ? ffmpegProgress?.stage === "extracting"
                    ? t("extractingFfmpeg")
                    : `${t("downloadingFfmpeg")} ${ffmpegProgress?.pct ?? 0}%`
                  : t("downloadFfmpegBtn")}
              </button>
            </div>
            {downloadingFfmpeg && ffmpegProgress && (
              <div className="h-2 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                <div
                  className="h-full bg-amber-500 transition-all duration-200"
                  style={{ width: `${ffmpegProgress.pct}%` }}
                />
              </div>
            )}
          </div>
        )}

        {/* Dropzone */}
        <div
          onClick={handlePickFiles}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          className={`rounded-2xl border-2 border-dashed p-9 text-center transition cursor-pointer ${
            dragging
              ? "border-emerald-500 bg-emerald-500/10"
              : "border-zinc-300 dark:border-zinc-800 bg-white dark:bg-[#111114] hover:border-zinc-400 dark:hover:border-zinc-700"
          }`}
        >
          <div className="w-11 h-11 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 mx-auto flex items-center justify-center text-emerald-500 mb-3">
            <UploadCloud className="w-5 h-5" />
          </div>
          <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200">{t("dropLabel")}</p>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs font-mono">
            {error}
          </div>
        )}

        {/* Conversion Controls & Queue */}
        {files.length > 0 && (
          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-5 space-y-5">
            {/* Target Format Chips */}
            <div className="space-y-2">
              <label className="block text-xs font-medium text-zinc-500">{t("targetFormat")}</label>
              <div className="flex flex-wrap gap-2" dir="ltr">
                {FORMAT_OPTIONS[category].map((fmt) => (
                  <button
                    key={fmt}
                    onClick={() => setTargetFormat(fmt)}
                    className={`px-3.5 py-1.5 rounded-lg border text-xs font-mono font-semibold uppercase transition cursor-pointer ${
                      targetFormat === fmt
                        ? "border-emerald-500 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                        : "border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-900"
                    }`}
                  >
                    .{fmt}
                  </button>
                ))}
              </div>
            </div>

            {/* Image Extra Options */}
            {category === "image" && targetFormat !== "ico" && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-zinc-500 mb-1">
                    {t("quality")} ({quality}%)
                  </label>
                  <input
                    type="range"
                    min={10}
                    max={100}
                    value={quality}
                    onChange={(e) => setQuality(Number(e.target.value))}
                    className="w-full accent-emerald-500 mt-2"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-500 mb-1">{t("resizeWidth")}</label>
                  <input
                    type="number"
                    dir="ltr"
                    min={16}
                    value={width}
                    onChange={(e) => setWidth(e.target.value)}
                    placeholder="1920"
                    className={`${inputCls} font-mono`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-500 mb-1">{t("resizeHeight")}</label>
                  <input
                    type="number"
                    dir="ltr"
                    min={16}
                    value={height}
                    onChange={(e) => setHeight(e.target.value)}
                    placeholder="1080"
                    className={`${inputCls} font-mono`}
                  />
                </div>
              </div>
            )}

            {/* Output Folder Picker */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-zinc-200/80 dark:border-zinc-800/80">
              <div className="min-w-0">
                <div className="text-[11px] text-zinc-500">{t("outputFolder")}</div>
                <div dir="ltr" className="text-xs font-mono text-zinc-700 dark:text-zinc-300 truncate">
                  {outputDir || t("defaultOutputFolder")}
                </div>
              </div>
              <button
                onClick={async () => {
                  if (!bridge) return;
                  const dir = await bridge.pickOutputDir();
                  if (dir) setOutputDir(dir);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
              >
                <FolderOpen className="w-3.5 h-3.5" />
                {t("chooseFolder")}
              </button>
            </div>

            {/* Queued Files */}
            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 divide-y divide-zinc-200/70 dark:divide-zinc-800/70 max-h-48 overflow-y-auto">
              {files.map((fp, i) => (
                <div key={fp} className="px-3.5 py-2 flex items-center justify-between gap-2 text-xs">
                  <span dir="ltr" className="font-mono text-zinc-800 dark:text-zinc-200 truncate">
                    {fileNameOnly(fp)}
                  </span>
                  <button
                    onClick={() => setFiles((prev) => prev.filter((_, idx) => idx !== i))}
                    className="p-1 text-zinc-400 hover:text-rose-500 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            {/* Convert Action Row */}
            <div className="flex items-center justify-between gap-3">
              <button
                onClick={() => {
                  setFiles([]);
                  setResults([]);
                }}
                className="px-3 py-2 rounded-lg text-xs text-zinc-500 hover:text-rose-500 cursor-pointer"
              >
                {t("clearList")} ({files.length})
              </button>
              <button
                onClick={handleConvert}
                disabled={converting || needsFfmpeg}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-zinc-950 dark:bg-zinc-100 text-white dark:text-zinc-950 text-xs font-semibold hover:opacity-90 disabled:opacity-45 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                {converting ? t("converting") : t("convertBtn")}
              </button>
            </div>
          </div>
        )}

        {/* Results Panel */}
        {results.length > 0 && (
          <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-5 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                {results.filter((r) => r.ok).length}/{results.length} {t("doneCount")}
              </span>
              {lastOutputDir && bridge && (
                <button
                  onClick={() => bridge.openFolder(lastOutputDir)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
                >
                  <FolderOpen className="w-3.5 h-3.5" />
                  {t("openOutputFolder")}
                </button>
              )}
            </div>
            <div className="space-y-1.5">
              {results.map((r) => (
                <div key={r.input} className="flex items-center justify-between gap-3 text-xs font-mono">
                  <div className="flex items-center gap-2 min-w-0">
                    {r.ok ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    ) : (
                      <XCircle className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                    )}
                    <span dir="ltr" className="truncate text-zinc-700 dark:text-zinc-300">
                      {r.output ? fileNameOnly(r.output) : fileNameOnly(r.input)}
                    </span>
                  </div>
                  <span className={r.ok ? "text-zinc-500 shrink-0" : "text-rose-500 truncate max-w-xs"}>
                    {r.ok ? formatBytes(r.sizeBytes) : r.error}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      <footer className="border-t border-zinc-200/70 dark:border-zinc-800/70 py-4 text-center text-[11px] text-zinc-400 dark:text-zinc-500">
        <span>{t("designedByPrefix")} </span>
        <a
          href="https://ali0003.ir"
          target="_blank"
          rel="noopener noreferrer"
          className="font-mono font-semibold text-zinc-700 dark:text-zinc-200 hover:text-emerald-500 dark:hover:text-emerald-400 underline underline-offset-4 decoration-zinc-400/50 hover:decoration-emerald-500 transition-colors"
        >
          0003
        </a>
      </footer>
    </div>
  );
}
