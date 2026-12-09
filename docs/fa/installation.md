<div dir="rtl">

# راهنمای نصب، راه‌اندازی و ساخت (فارسی)

این راهنما تمامی روش‌های رسمی نصب، اجرا و ساخت **TunnelApp 1.0** را در سیستم‌عامل‌های ویندوز، اندروید و محیط توسعه تشریح می‌کند.

---

## ۱. پیش‌نیازهای سیستم

### نسخه قابل‌حمل ویندوز (`Tunnelapp1.0-Portable.exe` / `release/Tunnelapp1.0.exe`)
- **سیستم‌عامل:** ویندوز ۱۰ یا ویندوز ۱۱ (نسخه ۶۴ بیتی `x64` پیشنهاد می‌شود؛ لانچر دارای مسیر `x86` نیز هست).
- **اجزای زمان اجرا:**
  - `.NET Framework 4.x` (به‌صورت پیش‌فرض در ویندوز ۱۰ و ۱۱ نصب است).
  - **Microsoft Edge WebView2 Runtime** (به‌صورت استاندارد روی ویندوز ۱۱ و ویندوز ۱۰ به‌روز وجود دارد). *در صورت نبود WebView2 روی سیستم‌های قدیمی‌تر، برنامه به‌صورت خودکار به حالت پورت محلی (`127.0.0.1:47821–47830`) در پنجره `--app` مرورگر Edge یا Chrome سوئیچ می‌کند.*
- **فضای دیسک:** حدود ۵ مگابایت (فایل اجرایی تک‌فایل حدود ۱.۹ مگابایت + پوشه ذخیره داده‌های قابل‌حمل `TunnelappData\`).
- **اتصال اینترنت:** **نیاز نیست** (اجرای ۱۰۰٪ آفلاین).

### نسخه اندروید (`release/Tunnelapp1.0-armv8.apk`)
- **معماری پردازنده:** `arm64-v8a` (اکثر گوشی‌ها و تبلت‌های جدید اندرویدی).
- **موتور WebView اندروید:** نسخه به‌روز Android System WebView برای نمایش دقیق جداول و صدور PDF/DOCX.
- **دسترسی‌ها:** اجازه نصب برنامه از منابع معتبر و دسترسی ذخیره فایل‌های خروجی در پوشه `Downloads`.

### بیلد از سورس‌کد (توسعه‌دهندگان)
- **Node.js:** نسخه `v20.x` یا بالاتر به‌همراه `npm`.
- **ساخت مجدد EXE ویندوز (اختیاری):** کامپایلر بومی `.NET Framework 4.x` (`%SystemRoot%\Microsoft.NET\Framework64\v4.0.30319\csc.exe`).
- **بسته‌بندی مجدد APK (اختیاری):** Node.js (`scripts/repack-apk.cjs`) یا Python 3 + OpenSSL (`scripts/repack-apk.py`).

---

## ۲. اجرای نسخه قابل‌حمل ویندوز (Portable EXE)

1. فایل `Tunnelapp1.0-Portable.exe` (یا `release/Tunnelapp1.0.exe`) را از [GitHub Releases](https://github.com/saeedjmza/Rock-Tunneling-Suite/releases/latest) یا مخزن پروژه دریافت کنید.
2. **نکته استخراج:** فایل را در یک پوشه دارای دسترسی نوشتن (مانند درایو `D:\TunnelApp\` یا دسکتاپ) قرار دهید و از قرار دادن مستقیم آن در `C:\Program Files\` بدون دسترسی مدیر خودداری کنید.
   - *توجه:* اگر پوشه کنار فایل EXE قابل نوشتن نباشد، کلاس `ResolvePortableDataDirectory` در `scripts/TunnelappLauncher.cs` به‌طور خودکار مسیر `%LocalAppData%\Tunnelapp1.0\TunnelappData\` را جایگزین می‌کند.
3. برای اجرای برنامه در پنجره مستقل دسکتاپ، روی فایل EXE دوبار کلیک کنید.
4. تمامی تنظیمات، سناریوها و ابعاد پنجره (`window.cfg` و `WebView2Profile\`) داخل پوشه `TunnelappData\` در کنار فایل اجرایی ذخیره می‌شوند و با انتقال پوشه به فلش یا سیستم دیگر حفظ خواهند شد.

---

## ۳. نصب روی اندروید

### روش الف: فایل نصبی آفلاین APK
1. فایل `release/Tunnelapp1.0-armv8.apk` را به گوشی اندرویدی منتقل کنید.
2. در فایل‌منیجر گوشی روی فایل ضربه بزنید.
3. در صورت درخواست سیستم، گزینه **نصب از منابع ناشناس (Install unknown apps)** را برای فایل‌منیجر تایید نمایید.
4. پس از نصب، برنامه بدون نیاز به اینترنت و با فونت آفلاین `Vazirmatn` آماده اجراست.

### روش ب: نصب به‌صورت PWA
در صورت اجرای نسخه وب روی بستر HTTPS در مرورگر Google Chrome یا Samsung Internet اندروید، از منوی مرورگر (`⋮`) گزینه **Install app** یا **Add to Home screen** را انتخاب کنید (`public/manifest.json`).

---

## ۴. بیلد از سورس‌کد و اسکریپت‌های ساخت آفلاین

### توسعه و ساخت نسخه وب استاندارد
```bash
git clone https://github.com/saeedjmza/Rock-Tunneling-Suite.git
cd Rock-Tunneling-Suite
npm install
npm run dev       # اجرای سرور توسعه در آدرس http://localhost:3000
npm run lint      # بررسی خطاهای تایپی TypeScript (tsc --noEmit)
npm run build     # ساخت dist/ و تولید bundle دارایی‌ها (scripts/pack-assets.cjs)
```

### ساخت آفلاین EXE ویندوز (`build-exe.bat`)
روی ویندوز فایل `build-exe.bat` را اجرا کنید:
- در صورت وجود `node_modules\vite\bin\vite.js` و `node.exe`، سورس `src/` به‌صورت آفلاین کامپایل می‌شود؛ در غیر این صورت از `dist/` یا `resources/dist/` آماده استفاده می‌گردد.
- سپس با کامپایلر `csc.exe` فایل `scripts/TunnelappLauncher.cs` همراه با `scripts/webview2/*.dll` و `webview2.bundle` کامپایل شده و خروجی‌های `release\Tunnelapp1.0.exe` و `Tunnelapp1.0-Portable.exe` ساخته می‌شوند.

### بسته‌بندی آفلاین APK اندروید (`build-apk.bat`)
روی ویندوز فایل `build-apk.bat` را اجرا کرده و گزینه **[1]** را بزنید:
- در صورت وجود Vite محلی، `dist/` را آفلاین می‌سازد یا از `dist/` موجود استفاده می‌کند.
- با کمک `scripts/repack-apk.cjs` (خالص Node.js) یا `scripts/repack-apk.py` (Python 3 + OpenSSL)، فایل امضاشده `release\Tunnelapp1.0-armv8.apk` را تولید و به‌روزرسانی می‌کند.

---

## ۵. مشکلات رایج و عیب‌یابی (Troubleshooting)

| مشکل | علت احتمالی | راه‌حل |
| :--- | :--- | :--- |
| **هشدار Windows SmartScreen هنگام باز کردن EXE** | فایل EXE فاقد امضای دیجیتال تجاری پولی (Authenticode) است. | پس از اطمینان از منبع فایل در گیت‌هاب، روی **More info** و سپس **Run anyway** کلیک کنید. |
| **باز شدن برنامه در پنجره Edge/Chrome به‌جای پنجره WebView2** | نبود یا غیرفعال بودن `WebView2 Runtime` روی ویندوز کاربر. | بسته رسمی Evergreen WebView2 Runtime را از مایکروسافت نصب کنید یا از همین حالت پشتیبان (`127.0.0.1:47821`) استفاده نمایید. |
| **از بین رفتن سناریوها هنگام جابه‌جایی فایل EXE** | انتقال فایل EXE بدون کپی کردن پوشه `TunnelappData\` یا اجرای فایل در مسیر فقط-خواندنی. | پوشه `TunnelappData\` را همراه فایل EXE جابه‌جا کنید یا از پروژه‌ها خروجی `*.stemd` بگیرید. |
| **خطای `npm install` در شبکه‌های محدود یا آفلاین** | نبود دسترسی به مخزن npm یا عدم نصب `node_modules`. | از فایل‌های آماده `release/Tunnelapp1.0.exe` و `release/Tunnelapp1.0-armv8.apk` یا بیلد آفلاین `dist/` در اسکریپت‌های `.bat` استفاده کنید. |
| **پیدا نشدن فایل دانلودشده PDF یا Word در اندروید** | محدودیت‌های ذخیره‌سازی WebView در برخی نسخه‌های اندروید. | پوشه `Downloads` دستگاه را بررسی کنید یا از دکمه‌های **کپی گزارش**، **فایل متنی (`.md`)** یا **اشتراک‌گذاری (Share)** استفاده نمایید. |

</div>
