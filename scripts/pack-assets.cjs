/**
 * pack-assets.cjs
 * Packages the web distribution files + WebView2 runtime bundle into compact binary bundles
 * and compiles standalone single-file Portable Windows Desktop executables
 * (release/Tunnelapp1.0.exe and Tunnelapp1.0-Portable.exe) when mcs is installed.
 */

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const { execSync } = require('child_process');
const { getAppVersion, writeAssemblyInfo } = require('./version-utils.cjs');

const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const RESOURCES_DIR = path.join(ROOT_DIR, 'resources');
const RESOURCES_DIST = path.join(RESOURCES_DIR, 'dist');
const BUILD_DIR = path.join(ROOT_DIR, 'build');
const RELEASE_DIR = path.join(ROOT_DIR, 'release');
const WEBVIEW2_DIR = path.join(ROOT_DIR, 'scripts', 'webview2');

function shouldSkipDistRelPath(relPath) {
  const normalized = relPath.replace(/\\/g, '/').toLowerCase();
  return (
    normalized.endsWith('.apk') ||
    normalized.endsWith('.tsx') ||
    normalized.startsWith('downloads/') ||
    normalized.startsWith('assets/aistudio/')
  );
}

function copyDirRecursive(src, dest, baseDir = src) {
  if (!fs.existsSync(src)) return;
  if (!fs.existsSync(dest)) fs.mkdirSync(dest, { recursive: true });
  const entries = fs.readdirSync(src, { withFileTypes: true });
  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    const relPath = path.relative(baseDir, srcPath);
    if (shouldSkipDistRelPath(relPath)) continue;
    if (entry.isDirectory()) {
      copyDirRecursive(srcPath, destPath, baseDir);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

function getAllFiles(dirPath, arrayOfFiles = [], baseDir = dirPath) {
  if (!fs.existsSync(dirPath)) return arrayOfFiles;
  const files = fs.readdirSync(dirPath);
  for (const file of files) {
    const fullPath = path.join(dirPath, file);
    const relPath = path.relative(baseDir, fullPath);
    if (shouldSkipDistRelPath(relPath)) continue;
    if (fs.statSync(fullPath).isDirectory()) {
      getAllFiles(fullPath, arrayOfFiles, baseDir);
    } else {
      arrayOfFiles.push(fullPath);
    }
  }
  return arrayOfFiles;
}

function buildTappBundleBuffer(entries) {
  const fileRecords = [];
  let totalRawSize = 0;

  for (const entry of entries) {
    const rawData = fs.readFileSync(entry.fullPath);
    totalRawSize += rawData.length;
    const compressedData = zlib.deflateRawSync(rawData, { level: 9 });
    fileRecords.push({
      relPath: entry.relPath.replace(/\\/g, '/'),
      rawSize: rawData.length,
      compressedSize: compressedData.length,
      compressedData,
    });
  }

  let headerSize = 12; // "TAPP" (4) + version (4) + fileCount (4)
  for (const rec of fileRecords) {
    const pathBuf = Buffer.from(rec.relPath, 'utf8');
    headerSize += 2 + pathBuf.length + 4 + 4 + rec.compressedSize;
  }

  const bundleBuf = Buffer.alloc(headerSize);
  let offset = 0;

  bundleBuf.write('TAPP', offset, 4, 'ascii');
  offset += 4;
  bundleBuf.writeInt32LE(1, offset);
  offset += 4;
  bundleBuf.writeInt32LE(fileRecords.length, offset);
  offset += 4;

  for (const rec of fileRecords) {
    const pathBuf = Buffer.from(rec.relPath, 'utf8');
    bundleBuf.writeUInt16LE(pathBuf.length, offset);
    offset += 2;
    pathBuf.copy(bundleBuf, offset);
    offset += pathBuf.length;
    bundleBuf.writeUInt32LE(rec.rawSize, offset);
    offset += 4;
    bundleBuf.writeUInt32LE(rec.compressedSize, offset);
    offset += 4;
    rec.compressedData.copy(bundleBuf, offset);
    offset += rec.compressedSize;
  }

  return { bundleBuf, totalRawSize, fileCount: fileRecords.length };
}

function hasCommand(cmd) {
  try {
    const checkCmd = process.platform === 'win32' ? `where ${cmd}` : `command -v ${cmd}`;
    execSync(checkCmd, { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

function findWorkingPython() {
  const candidates = process.platform === 'win32'
    ? ['python', 'py -3', 'python3']
    : ['python3', 'python'];
  for (const cmd of candidates) {
    try {
      execSync(`${cmd} -c "import sys, zipfile, zlib"`, { stdio: 'ignore' });
      return cmd;
    } catch {
      // Try next Python executable
    }
  }
  return null;
}

function ensureIcons() {
  if (!fs.existsSync(BUILD_DIR)) fs.mkdirSync(BUILD_DIR, { recursive: true });
  if (!fs.existsSync(RESOURCES_DIR)) fs.mkdirSync(RESOURCES_DIR, { recursive: true });

  const buildIco = path.join(BUILD_DIR, 'icon.ico');
  const buildPng = path.join(BUILD_DIR, 'icon.png');
  const resIco = path.join(RESOURCES_DIR, 'icon.ico');
  const resPng = path.join(RESOURCES_DIR, 'icon.png');
  const pubIco = path.join(ROOT_DIR, 'public', 'favicon.ico');
  const pubPng = path.join(ROOT_DIR, 'public', 'pwa-512x512.png');
  const genScript = path.join(ROOT_DIR, 'scripts', 'generate_icons.py');

  const needsGenerate =
    !fs.existsSync(buildIco) ||
    !fs.existsSync(buildPng) ||
    !fs.existsSync(pubIco) ||
    !fs.existsSync(pubPng);

  if (needsGenerate && fs.existsSync(genScript)) {
    const pyCmd = findWorkingPython();
    if (pyCmd) {
      try {
        console.log('Ensuring application icons (build/icon.ico, build/icon.png, public/*)...');
        execSync(`${pyCmd} "${genScript}"`, { cwd: ROOT_DIR, stdio: 'inherit' });
      } catch (err) {
        console.warn(`[Warning] generate_icons.py failed: ${err.message}`);
      }
    }
  }

  if (!fs.existsSync(buildIco) && fs.existsSync(resIco)) fs.copyFileSync(resIco, buildIco);
  if (!fs.existsSync(buildIco) && fs.existsSync(pubIco)) fs.copyFileSync(pubIco, buildIco);
  if (!fs.existsSync(buildPng) && fs.existsSync(resPng)) fs.copyFileSync(resPng, buildPng);
  if (!fs.existsSync(buildPng) && fs.existsSync(pubPng)) fs.copyFileSync(pubPng, buildPng);
  if (!fs.existsSync(resIco) && fs.existsSync(buildIco)) fs.copyFileSync(buildIco, resIco);
  if (!fs.existsSync(resPng) && fs.existsSync(buildPng)) fs.copyFileSync(buildPng, resPng);
}

function packWebView2Bundle() {
  const required = [
    'Microsoft.Web.WebView2.Core.dll',
    'Microsoft.Web.WebView2.WinForms.dll',
    'WebView2Loader_x64.dll',
    'WebView2Loader_x86.dll',
  ];

  const entries = [];
  for (const fname of required) {
    const fullPath = path.join(WEBVIEW2_DIR, fname);
    if (!fs.existsSync(fullPath)) {
      return null;
    }
    entries.push({ fullPath, relPath: fname });
  }

  const { bundleBuf } = buildTappBundleBuffer(entries);
  const targets = [
    path.join(BUILD_DIR, 'webview2.bundle'),
    path.join(WEBVIEW2_DIR, 'webview2.bundle'),
    path.join(RESOURCES_DIR, 'webview2.bundle'),
  ];
  for (const t of targets) {
    fs.writeFileSync(t, bundleBuf);
  }
  console.log(`[WebView2 Bundle Created] ${(bundleBuf.length / 1024).toFixed(1)} KB (4 runtime binaries compressed)`);
  return path.join(BUILD_DIR, 'webview2.bundle');
}

function pack() {
  ensureIcons();

  let sourceDir = DIST_DIR;
  if (!fs.existsSync(sourceDir) || !fs.existsSync(path.join(sourceDir, 'index.html'))) {
    if (fs.existsSync(RESOURCES_DIST) && fs.existsSync(path.join(RESOURCES_DIST, 'index.html'))) {
      console.log('Restoring dist folder from resources/dist...');
      copyDirRecursive(RESOURCES_DIST, DIST_DIR, RESOURCES_DIST);
    } else {
      console.error('[Error] Neither dist nor resources/dist exists.');
      process.exit(1);
    }
  }

  if (fs.existsSync(DIST_DIR)) {
    if (fs.existsSync(RESOURCES_DIST)) {
      fs.rmSync(RESOURCES_DIST, { recursive: true, force: true });
    }
    copyDirRecursive(DIST_DIR, RESOURCES_DIST, DIST_DIR);
  }

  if (!fs.existsSync(BUILD_DIR)) fs.mkdirSync(BUILD_DIR, { recursive: true });
  if (!fs.existsSync(RESOURCES_DIR)) fs.mkdirSync(RESOURCES_DIR, { recursive: true });
  if (!fs.existsSync(RELEASE_DIR)) fs.mkdirSync(RELEASE_DIR, { recursive: true });

  const allFiles = getAllFiles(DIST_DIR);
  console.log(`Packing ${allFiles.length} web files from dist into standalone asset bundles...`);

  const distEntries = allFiles.map((fullPath) => ({
    fullPath,
    relPath: path.relative(DIST_DIR, fullPath).replace(/\\/g, '/'),
  }));
  const { bundleBuf, totalRawSize } = buildTappBundleBuffer(distEntries);

  const outputLocations = [
    path.join(BUILD_DIR, 'app_assets.bundle'),
    path.join(ROOT_DIR, 'scripts', 'assets.bundle'),
    path.join(RESOURCES_DIR, 'app_assets.bundle'),
  ];

  for (const outPath of outputLocations) {
    fs.writeFileSync(outPath, bundleBuf);
    console.log(`[Bundle Created] ${outPath}`);
  }

  console.log(`Total Raw Size: ${(totalRawSize / (1024 * 1024)).toFixed(2)} MB`);
  console.log(`Compressed Bundle: ${(bundleBuf.length / (1024 * 1024)).toFixed(2)} MB`);

  const wv2BundlePath = packWebView2Bundle();
  const wv2CoreDll = path.join(WEBVIEW2_DIR, 'Microsoft.Web.WebView2.Core.dll');
  const wv2WinFormsDll = path.join(WEBVIEW2_DIR, 'Microsoft.Web.WebView2.WinForms.dll');
  const hasWebView2 =
    wv2BundlePath &&
    fs.existsSync(wv2CoreDll) &&
    fs.existsSync(wv2WinFormsDll);

  const appVersion = getAppVersion(ROOT_DIR);
  const assemblyInfoPath = writeAssemblyInfo(BUILD_DIR, appVersion);
  console.log(`[Version] Synced build version: v${appVersion} (AssemblyInfo.cs updated)`);

  // Compile release/Tunnelapp1.0.exe + Tunnelapp1.0-Portable.exe directly when mcs is installed
  if (hasCommand('mcs')) {
    try {
      let iconPath = path.join(BUILD_DIR, 'icon.ico');
      if (!fs.existsSync(iconPath)) {
        iconPath = path.join(ROOT_DIR, 'public', 'favicon.ico');
      }
      const iconParam = fs.existsSync(iconPath) ? `-win32icon:"${iconPath}"` : '';
      const csLauncher = path.join(ROOT_DIR, 'scripts', 'TunnelappLauncher.cs');
      const outExe = path.join(RELEASE_DIR, 'Tunnelapp1.0.exe');
      const portableExe = path.join(ROOT_DIR, 'Tunnelapp1.0-Portable.exe');
      const bundleFile = path.join(BUILD_DIR, 'app_assets.bundle');

      const wv2ResParam = hasWebView2 ? `-resource:"${wv2BundlePath}",WebView2Bundle` : '';
      const wv2Refs = hasWebView2
        ? `-r:"${wv2CoreDll}" -r:"${wv2WinFormsDll}"`
        : '';

      console.log(`Compiling native standalone Windows Desktop EXE v${appVersion} (WinForms + Embedded WebView2)...`);
      execSync(
        `mcs -target:winexe ${iconParam} -resource:"${bundleFile}",TunnelappAssets ${wv2ResParam} -out:"${outExe}" -r:System.dll -r:System.Drawing.dll -r:System.Windows.Forms.dll ${wv2Refs} "${assemblyInfoPath}" "${csLauncher}"`,
        { stdio: 'inherit' }
      );
      fs.copyFileSync(outExe, portableExe);
      const exeSizeMb = (fs.statSync(outExe).size / (1024 * 1024)).toFixed(2);
      console.log(`[Success] Standalone Portable Desktop EXE Ready: ${outExe} (${exeSizeMb} MB)`);
      console.log(`[Success] Mirrored Root Portable EXE: ${portableExe}`);
    } catch (err) {
      console.warn(`[Info] Native mcs compilation skipped: ${err.message}`);
    }
  } else {
    console.log('[Info] Standalone asset bundles updated (run build-exe.bat on Windows to compile EXE with csc.exe).');
  }

  // Automatically update and re-sign standalone ARMv8 APK with fresh web assets
  const repackCjs = path.join(ROOT_DIR, 'scripts', 'repack-apk.cjs');
  const repackPy = path.join(ROOT_DIR, 'scripts', 'repack-apk.py');
  if (fs.existsSync(repackCjs)) {
    try {
      console.log('Repackaging standalone ARMv8 APK with fresh web distribution assets (pure Node.js)...');
      execSync(`"${process.execPath}" "${repackCjs}"`, { stdio: 'inherit' });
      return;
    } catch (err) {
      console.warn(`[Warn] Pure-Node APK repack failed, trying Python fallback: ${err.message}`);
    }
  }

  const pyCmd = findWorkingPython();
  if (pyCmd && fs.existsSync(repackPy)) {
    try {
      console.log('Repackaging standalone ARMv8 APK with fresh web distribution assets (Python)...');
      execSync(`${pyCmd} "${repackPy}"`, { stdio: 'inherit' });
    } catch (err) {
      console.warn(`[Info] APK repack script skipped: ${err.message}`);
    }
  }
}

pack();
