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

- **Images (100% Built-in Offline):** Batch-convert `PNG ↔ JPG ↔ WebP ↔ ICO (multi-size Windows icons) ↔ AVIF ↔ TIFF ↔ GIF` with quality and max-dimension resize controls.
- **Data & Docs (100% Built-in Offline):** Convert `Excel (.xlsx) ↔ CSV ↔ JSON` tables and compile `Markdown (.md) → HTML`.
- **Audio (via 1-Click FFmpeg Engine):** Convert `MP3 ↔ WAV ↔ OGG ↔ FLAC ↔ M4A ↔ AAC` locally.
- **Video (via 1-Click FFmpeg Engine):** Convert `MP4 ↔ MKV ↔ WebM ↔ MOV ↔ AVI`, extract `MP3` audio, or export animated `GIF`s.
- **Smart On-Demand FFmpeg Downloader:** Keeps the portable app lightweight — if FFmpeg is not already installed on your PC, click one button inside the Audio/Video tab to download it locally once and use it offline forever.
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
