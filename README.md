<div align="center">

<img src="docs/banner.svg" alt="Filoo — Offline Universal File Converter" width="100%" />

<br />

[![CI](https://github.com/0003-team/filoo/actions/workflows/ci.yml/badge.svg)](https://github.com/0003-team/filoo/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/0003-team/filoo?style=flat-square&color=10B981&label=Download)](https://github.com/0003-team/filoo/releases/latest)
[![Platforms](https://img.shields.io/badge/Windows%20%7C%20macOS%20%7C%20Linux-0078D6?style=flat-square)](https://github.com/0003-team/filoo/releases/latest)
[![License: MIT](https://img.shields.io/badge/License-MIT-10B981?style=flat-square)](LICENSE)
[![Support](https://img.shields.io/badge/Support-Donate-F43F5E?style=flat-square&logo=heart&logoColor=white)](https://daramet.com/Aliziaee1382)

🇬🇧 English · 🇮🇷 [فارسی](README.fa.md)

</div>

---

## Preview

<p align="center">
  <img src="docs/screenshot-images.png" alt="Filoo — Batch Image Converter" width="100%" />
</p>

<table>
  <tr>
    <td><img src="docs/screenshot-home.png" alt="Filoo — Clean Workspace" width="100%" /></td>
    <td><img src="docs/screenshot-audio.png" alt="Filoo — Local FFmpeg Audio Engine" width="100%" /></td>
  </tr>
</table>

---

## Instant Right-Click Conversion (Windows Explorer)

Convert files directly inside any Windows folder **without opening the app window**:

1. Open **Filoo** and click **Right-Click Menu** in the top bar (works without Administrator privileges, for both Setup & Portable builds).
2. Right-click any **Image**, **Video**, or **Audio** file *(on Windows 11: `Shift + Right-Click` or **Show more options**)*.
3. Pick a target format under **Filoo ›** — the converted file is saved **immediately next to the original file** (with automatic `name (1).ext` protection so existing files are never overwritten) and confirmed with a native Windows notification.

<table>
  <tr>
    <td width="64%"><img src="docs/context-menu.jpg" alt="Filoo Windows Explorer Right-Click Submenu" width="100%" /></td>
    <td width="36%" align="center"><img src="docs/context-menu-toast.png" alt="Filoo Native Windows Notification" width="100%" /></td>
  </tr>
</table>

| File Type | Instant Right-Click Actions |
| :--- | :--- |
| **Images** | `Convert to PNG` · `Convert to ICO` · `Convert to JPG` · `Convert to WebP` · `Convert to PDF` · `Convert to more formats...` |
| **Video** | `Extract Audio (MP3)` · `Compress for Telegram (480p)` · `Convert to MP4` · `Open in Filoo...` |
| **Audio** | `Convert to MP3` · `Convert to WAV` · `Open in Filoo...` |

---

## Download (No Coding Required)

Download the latest pre-built binary for your operating system from the **[GitHub Releases](https://github.com/0003-team/filoo/releases/latest)** page:

| Operating System | Package | Notes |
| :--- | :--- | :--- |
| **Windows (Portable)** | `Filoo-*-Windows-Portable-x64.exe` | Zero installation — just double-click and run |
| **Windows (Installer)** | `Filoo-*-Windows-Setup-x64.exe` | Standard Windows installer with Start Menu shortcut |
| **macOS (Apple Silicon)** | `Filoo-*-macOS-arm64.dmg` | Drag to Applications *(first launch: Right-click → Open)* |
| **Linux (x64)** | `Filoo-*-Linux-x64.AppImage` | Run `chmod +x Filoo-*.AppImage && ./Filoo-*.AppImage` |

> **👉 [Download Latest Release](https://github.com/0003-team/filoo/releases/latest)**

---

## Features

- **Images (100% Built-in Offline):** Batch-convert `PNG ↔ JPG ↔ WebP ↔ ICO (multi-size Windows icons) ↔ AVIF ↔ TIFF ↔ GIF → PDF` (including merging multiple images into a single PDF), with quality, max-dimension resize, and **Strip EXIF Metadata** controls.
- **Data & Docs (100% Built-in Offline):** Convert `Excel (.xlsx) ↔ CSV ↔ JSON` tables and compile `Markdown (.md) → HTML`.
- **Audio (via 1-Click FFmpeg Engine):** Convert `MP3 ↔ WAV ↔ OGG ↔ FLAC ↔ M4A ↔ AAC` locally.
- **Video (via 1-Click FFmpeg Engine):** Convert `MP4 ↔ MKV ↔ WebM ↔ MOV ↔ AVI`, extract `MP3` audio, export animated `GIF`s, and apply **Smart Presets** (`Telegram/WhatsApp 480p`, `HD 720p`, `Full HD 1080p`, `Mute`).
- **Windows Explorer Right-Click Menu (1-Click Toggle):** Right-click any Image (`PNG / ICO / JPG / WebP / PDF`), Video (`Extract MP3 / Compress 480p / MP4`), or Audio (`MP3 / WAV`) file in Windows Explorer to convert it **instantly & headlessly** right next to the original file (with automatic `name (1).ext` collision safety).
- **Live Thumbnails & Custom Rename:** Preview image thumbnails, dimensions, and file sizes directly in the queue, and optionally rename output files (with auto-numbering for batches).
- **Real-Time Progress & Cancel:** Live conversion progress bar parsed directly from FFmpeg with instant cancellation.
- **Smart On-Demand FFmpeg Downloader:** Keeps the portable app lightweight — if FFmpeg is not already installed on your PC, click one button inside the Audio/Video tab to download it locally once and use it offline forever.
- **Built-in Update Notifier:** Automatically checks GitHub Releases for newer versions and links directly to the latest download.
- **Bilingual (English LTR + Persian RTL)** with Dark & Light themes and Drag & Drop batch queue.

---

## Run Locally or Build Portable `.exe`

```bash
git clone https://github.com/0003-team/filoo.git
cd filoo
npm install

# Launch desktop app
npm start

# Build Windows Portable .exe (output in release/)
npm run pack:win
```

> Pushing a Git tag (`git tag v1.0.0 && git push origin v1.0.0`) automatically triggers GitHub Actions to build and attach `Filoo-1.0.0-Portable.exe` to your **Releases** page!

---

## Support & Donate

<p align="center">
  <a href="https://daramet.com/Aliziaee1382" target="_blank" rel="noopener noreferrer">
    <img src="docs/donate-banner.jpg" alt="Support Filoo" width="100%" />
  </a>
</p>

## License

MIT © [0003-team](https://github.com/0003-team)
