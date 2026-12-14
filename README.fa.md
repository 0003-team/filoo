<div dir="rtl" align="right">

<p align="center">
  <img src="docs/banner.svg" alt="Filoo — مبدل جامع و آفلاین فایل" width="100%" />
</p>

# Filoo — نرم‌افزار آفلاین و پرتابل تبدیل فرمت فایل

**تبدیل دسته‌ای تصاویر (شامل آیکون ICO)، صدا، ویدیو و فایل‌های اکسل/CSV/JSON بدون نیاز به اینترنت و بدون محدودیت حجم.**

🇬🇧 [English](README.md) · 🇮🇷 فارسی

---

## پیش‌نمایش محیط برنامه

<p align="center">
  <img src="docs/screenshot-images.png" alt="محیط تبدیل دسته‌ای تصاویر در Filoo" width="100%" />
</p>

<table>
  <tr>
    <td><img src="docs/screenshot-home.png" alt="صفحه اصلی Filoo" width="100%" /></td>
    <td><img src="docs/screenshot-audio.png" alt="بخش تبدیل صدا با موتور FFmpeg" width="100%" /></td>
  </tr>
</table>

---

## تبدیل فوری با راست‌کلیک در فایل‌منیجر ویندوز

بدون نیاز به باز کردن پنجره برنامه، داخل هر پوشه‌ای روی فایل راست‌کلیک کنید و همان‌جا تبدیلش کنید:

1. برنامه **Filoo** را باز کنید و روی دکمه **منوی راست‌کلیک** در نوار بالا کلیک کنید *(بدون نیاز به دسترسی ادمین — قابل استفاده روی هر دو نسخه Setup و Portable)*.
2. روی هر **عکس**، **ویدیو** یا **آهنگ** راست‌کلیک کنید *(در ویندوز ۱۱: **`Shift + راست‌کلیک`** یا گزینه **Show more options**)*.
3. از زیرمنوی **Filoo ›** فرمت دلخواه را بزنید تا فایل خروجی **فوراً کنار فایل اصلی در همان پوشه** ساخته شود (در صورت وجود فایل هم‌نام، خودکار به صورت `name (1).ext` ذخیره می‌شود تا فایل قبلی پاک نشود) و با اعلان ویندوز اطلاع داده شود.

<table>
  <tr>
    <td width="64%"><img src="docs/context-menu.jpg" alt="زیرمنوی راست‌کلیک Filoo در فایل‌منیجر ویندوز" width="100%" /></td>
    <td width="36%" align="center"><img src="docs/context-menu-toast.png" alt="اعلان ویندوز پس از تبدیل فوری در Filoo" width="100%" /></td>
  </tr>
</table>

| نوع فایل | گزینه‌های تبدیل سریع در منوی راست‌کلیک |
| :--- | :--- |
| **تصاویر** | `Convert to PNG` · `Convert to ICO` · `Convert to JPG` · `Convert to WebP` · `Convert to PDF` · `Convert to more formats...` |
| **ویدیو** | `Extract Audio (MP3)` · `Compress for Telegram (480p)` · `Convert to MP4` · `Open in Filoo...` |
| **صدا و آهنگ** | `Convert to MP3` · `Convert to WAV` · `Open in Filoo...` |

---

## دانلود نسخه آماده (بدون نیاز به برنامه‌نویسی)

آخرین نسخه آماده اجرا برای سیستم‌عامل خودتان را مستقیم از بخش **[Releases گیت‌هاب](https://github.com/0003-team/filoo/releases/latest)** دانلود کنید:

| سیستم‌عامل | فایل دانلودی | توضیح |
| :--- | :--- | :--- |
| **ویندوز (پرتابل)** | `Filoo-*-Windows-Portable-x64.exe` | بدون نیاز به نصب — مستقیم اجرا می‌شود |
| **ویندوز (نصاب)** | `Filoo-*-Windows-Setup-x64.exe` | نصب استاندارد همراه با میانبر دسکتاپ و استارت |
| **مک‌بوک (M1–M4)** | `Filoo-*-macOS-arm64.dmg` | کپی در Applications *(اجرای اول: کلیک راست ← Open)* |
| **لینوکس (۶۴ بیت)** | `Filoo-*-Linux-x64.AppImage` | اجرای مستقیم بعد از `chmod +x` |

> **📥 [دانلود آخرین نسخه آماده از Releases](https://github.com/0003-team/filoo/releases/latest)**

---

## ۴ بخش اصلی و امکانات برنامه

1. **تصاویر (داخلی و ۱۰۰٪ آفلاین):** تبدیل دسته‌ای `PNG ↔ JPG ↔ WebP ↔ ICO ↔ AVIF ↔ TIFF ↔ GIF → PDF` (همراه با ادغام چند عکس در یک PDF)، کنترل کیفیت، تغییر سایز و **حذف متادیتای مخفی (EXIF)**.
2. **داده و اسناد (داخلی و ۱۰۰٪ آفلاین):** تبدیل `Excel (.xlsx) ↔ CSV ↔ JSON` و تبدیل `Markdown` به `HTML`.
3. **صدا و آهنگ (با موتور FFmpeg):** تبدیل `MP3 ↔ WAV ↔ OGG ↔ FLAC ↔ M4A ↔ AAC`.
4. **فیلم و ویدیو (با موتور FFmpeg):** تبدیل `MP4 ↔ MKV ↔ WebM ↔ MOV ↔ AVI`، استخراج صدا (`MP4 → MP3`)، ساخت `GIF` و **پریست‌های هوشمند** (`فشرده تلگرام 480p`، `HD 720p`، `Full HD 1080p` و `بی‌صدا`).

* **منوی راست‌کلیک فایل‌منیجر ویندوز (فعال‌سازی تک‌کلیک):** روی هر عکس (`PNG / ICO / JPG / WebP / PDF`)، ویدیو (`استخراج MP3 / فشرده‌سازی تلگرام 480p / MP4`) یا فایل صوتی (`MP3 / WAV`) راست‌کلیک کنید تا بدون باز شدن پنجره، فایل جدید **فوراً کنار فایل اصلی** ساخته شود (همراه با جلوگیری از بازنویسی).
* **پیش‌نمایش عکس و تغییر نام خروجی:** نمایش تامبنیل، ابعاد و حجم عکس‌ها داخل صف و امکان تعیین نام دلخواه برای فایل خروجی.
* **نوار پیشرفت زنده و دکمه لغو:** نمایش درصد واقعی تبدیل ویدیو/فایل‌ها با امکان توقف فوری عملیات.
* **دانلود تک‌کلیکه FFmpeg:** اگر FFmpeg روی سیستم شما نصب نباشد، داخل تب صدا یا ویدیو یک دکمه **دانلود خودکار موتور FFmpeg** نمایش داده می‌شود تا با یک کلیک یک‌بار دانلود شود و بعد برای همیشه آفلاین کار کند.
* **اعلان خودکار آپدیت:** بررسی خودکار GitHub Releases و نمایش لینک دانلود مستقیم هنگام انتشار نسخه جدید.

---

## اجرا و ساخت فایل `.exe` پرتابل

<div dir="ltr" align="left">

```bash
git clone https://github.com/0003-team/filoo.git
cd filoo
npm install
npm start

# ساخت فایل پرتابل ویندوز بدون نیاز به نصب:
npm run pack:win
```

</div>

---

## حمایت و دونیت

<p align="center">
  <a href="https://daramet.com/Aliziaee1382" target="_blank" rel="noopener noreferrer">
    <img src="docs/donate-banner.jpg" alt="حمایت از تیم 0003" width="100%" />
  </a>
</p>

## لایسنس

MIT © [0003-team](https://github.com/0003-team)

</div>
