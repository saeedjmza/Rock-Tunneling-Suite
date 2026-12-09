# Installation & Execution Guide (English)

This guide covers all supported ways to install, extract, run, and build **TunnelApp 1.0** on Windows, Android, and developer environments.

---

## 1. System Requirements

### Windows Portable Desktop Application (`Tunnelapp1.0-Portable.exe` / `release/Tunnelapp1.0.exe`)
- **Operating System:** Windows 10 or Windows 11 (64-bit `x64` recommended; `TunnelappLauncher.cs` also handles 32-bit `x86` WebView2 loader paths if compiled for x86).
- **Runtime Components:**
  - `.NET Framework 4.x` (built into Windows 10 and Windows 11).
  - **Microsoft Edge WebView2 Runtime** (pre-installed on Windows 11 and modern Windows 10). *If WebView2 Runtime is missing on an older system, the launcher falls back automatically to a local loopback server (`127.0.0.1:47821–47830`) opened in Microsoft Edge or Google Chrome `--app` mode.*
- **Disk Space:** ~5 MB (executable is self-contained ~1.9 MB, plus portable `TunnelappData\` storage folder).
- **Network:** **Not required** (runs 100% offline).

### Android APK (`release/Tunnelapp1.0-armv8.apk`)
- **Architecture:** `arm64-v8a` (64-bit ARM Android devices).
- **Android System WebView:** Android device with modern WebView / Chrome WebView component for CSS/Canvas rendering and file download bridge.
- **Permissions / Storage:** Permission to install packages from trusted unknown sources (sideloading) and write exported `.pdf` / `.docx` / `.stemd` files to `Downloads`.

### Source Code Build (Developers)
- **Node.js:** `v20.x` or newer (tested in CI with Node 20) + `npm`.
- **Optional (for Windows EXE recompilation):** Windows `.NET Framework 4.x` (`csc.exe`, located at `%SystemRoot%\Microsoft.NET\Framework64\v4.0.30319\csc.exe`).
- **Optional (for Android APK repackaging):** Node.js (`scripts/repack-apk.cjs`) or Python 3 + OpenSSL (`scripts/repack-apk.py`).

---

## 2. Running the Portable Windows Executable

1. Download `Tunnelapp1.0-Portable.exe` (or `release/Tunnelapp1.0.exe` from the repository or GitHub Releases).
2. **Important Extraction Step:** Move or copy the `.exe` into a **writable directory** (e.g., `D:\Engineering\TunnelApp\` or Desktop). Avoid read-only folders such as `C:\Program Files\` without administrator rights.
   - *Note:* If the folder next to the `.exe` is not writable, `TunnelappLauncher.cs` (`ResolvePortableDataDirectory`) automatically falls back to `%LocalAppData%\Tunnelapp1.0\TunnelappData\`.
3. Double-click `Tunnelapp1.0-Portable.exe` to open the standalone native desktop window.
4. Your saved inputs, custom scenarios, and window geometry (`window.cfg` + `WebView2Profile\`) are persisted inside the `TunnelappData\` folder beside the executable, making the entire folder portable across Windows PCs or USB drives.

---

## 3. Installing on Android

### Option A: Offline APK Package
1. Transfer `release/Tunnelapp1.0-armv8.apk` to your Android phone.
2. Tap the APK file in your device file manager.
3. If prompted, allow **Install unknown apps** for your file manager.
4. Complete installation and launch **TunnelApp**. All calculations, `Vazirmatn` fonts, and exports run offline.

### Option B: Progressive Web App (PWA)
If accessed over HTTPS in Chrome or Samsung Internet on Android, tap the browser menu (`⋮`) and select **Install app** / **Add to Home screen** (`public/manifest.json`).

---

## 4. Building from Source & Offline Packaging Scripts

### Standard Web Development & Production Build
```bash
git clone https://github.com/saeedjmza/Rock-Tunneling-Suite.git
cd Rock-Tunneling-Suite
npm install
npm run dev       # Starts Vite development server at http://localhost:3000
npm run lint      # Runs tsc --noEmit
npm run build     # Runs Vite production build + scripts/pack-assets.cjs -> build/app_assets.bundle
```

### Offline Windows EXE Rebuild (`build-exe.bat`)
On Windows, double-click `build-exe.bat`:
- If `node_modules\vite\bin\vite.js` and `node.exe` exist locally, it compiles fresh `src/` assets offline without internet or `npm install`.
- Otherwise, it uses pre-compiled `dist/` / `resources/dist/` / `scripts/assets.bundle`.
- It invokes `%SystemRoot%\Microsoft.NET\Framework64\v4.0.30319\csc.exe` against `scripts/TunnelappLauncher.cs` and `scripts/webview2/*.dll` + `webview2.bundle` to produce `release\Tunnelapp1.0.exe` and `Tunnelapp1.0-Portable.exe`.

### Offline Android APK Repackaging (`build-apk.bat`)
On Windows, double-click `build-apk.bat` and select option **[1]**:
- Rebuilds `dist/` offline if local Vite exists (or uses existing `dist/`).
- Runs `scripts/repack-apk.cjs` (pure Node.js) or falls back to `scripts/repack-apk.py` (Python 3 + OpenSSL) to package and sign `release\Tunnelapp1.0-armv8.apk` (also synced to `public/` and `public/downloads/`).

---

## 5. Common Problems & Troubleshooting

| Issue | Probable Cause | Solution |
| :--- | :--- | :--- |
| **Windows SmartScreen warning ("Windows protected your PC")** | Portable EXE is not Authenticode code-signed with a paid commercial certificate. | Click **More info** → **Run anyway** after verifying the file hash from the official GitHub Release. |
| **App opens in Edge/Chrome `--app` window instead of native WebView2 form** | Microsoft Edge WebView2 Runtime is missing or blocked on that Windows machine. | Install the Evergreen WebView2 Runtime from Microsoft, or continue using the automatic portable fallback (`127.0.0.1:47821`). |
| **Settings/scenarios reset when moving the EXE** | Only the `.exe` was copied without the adjacent `TunnelappData\` folder, or the folder was read-only. | Copy the `TunnelappData\` folder together with `Tunnelapp1.0-Portable.exe`, or export projects as `*.stemd` files. |
| **`npm install` fails in restricted network environments** | Missing `node_modules` and offline package registry access. | Use the pre-built `release/Tunnelapp1.0.exe` / `release/Tunnelapp1.0-armv8.apk`, or run `build-exe.bat` / `build-apk.bat` with pre-compiled `dist/`. |
| **Android PDF/DOCX download not appearing immediately** | Android scoped storage / WebView download bridge permissions. | Check your phone's `Downloads` folder, or use **Copy Report** / **Markdown (`.md`)** / **Share PDF** on supported browsers. |
| **Older Windows 7 / 32-bit compatibility** | Modern WebView2 Evergreen dropped Windows 7 support; `build-exe-32bit.bat` targets 32-bit `.NET Framework`. | Windows 10 or Windows 11 (`x64`) is the recommended supported desktop target. |
