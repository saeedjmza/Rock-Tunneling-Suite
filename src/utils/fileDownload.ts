/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type DownloadMethod = 'apk-data' | 'blob';

/**
 * Detect if running on an Android device
 */
export function isAndroidDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /android/i.test(navigator.userAgent || '');
}

/**
 * Detect if running inside the standalone Android APK WebView shell.
 * Inside APK WebView (http://localhost/index.html + `; wv`), MainActivity's
 * DownloadListener only persists `data:` URIs to Downloads/ and ignores `blob:` URLs.
 */
export function isAndroidApkWebView(): boolean {
  if (!isAndroidDevice()) return false;
  const ua = navigator.userAgent || '';
  const hasWvToken = /\bwv\b/i.test(ua);
  const isLocalhostApp =
    typeof window !== 'undefined' &&
    ((window.location.hostname === 'localhost' && window.location.port === '') ||
      window.location.protocol === 'file:');
  return hasWvToken || isLocalhostApp;
}

/**
 * Normalize MIME type so Android APK handleDataUriDownload assigns exact extensions
 * (.pdf, .docx, .txt, .stemd) while browsers preserve the download filename.
 */
function normalizeMimeType(mimeType: string | undefined, fileName: string): string {
  const lowerName = fileName.toLowerCase();
  const baseMime = (mimeType || '').trim().toLowerCase();

  if (lowerName.endsWith('.pdf') || baseMime.includes('pdf')) {
    return 'application/pdf';
  }
  if (
    lowerName.endsWith('.docx') ||
    baseMime.includes('wordprocessingml') ||
    baseMime.includes('msword') ||
    baseMime.includes('word')
  ) {
    return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  }
  if (lowerName.endsWith('.md') || lowerName.endsWith('.txt') || baseMime.includes('text')) {
    return 'text/plain;charset=utf-8';
  }
  if (lowerName.endsWith('.stemd')) {
    return 'application/octet-stream';
  }
  return mimeType || 'application/octet-stream';
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to encode file as data URI'));
      }
    };
    reader.onerror = () => reject(reader.error || new Error('FileReader error'));
    reader.readAsDataURL(blob);
  });
}

function clickDownloadAnchor(href: string, fileName: string, cleanupDelayMs = 2000): void {
  const a = document.createElement('a');
  a.href = href;
  a.download = fileName;
  a.rel = 'noopener noreferrer';
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    if (a.parentNode) {
      a.parentNode.removeChild(a);
    }
  }, cleanupDelayMs);
}

/**
 * Reliable cross-platform file download utility:
 * - Inside Android APK WebView: converts Blob to Base64 `data:` URI so native
 *   DownloadListener writes the file directly into the Downloads folder.
 * - On Android Chrome / Mobile Browsers / Desktop: uses `blob:` URL with a
 *   60-second delayed revocation so asynchronous DownloadManager reads succeed.
 */
export async function downloadBlobFile(
  rawBlob: Blob,
  fileName: string,
  explicitMimeType?: string
): Promise<DownloadMethod> {
  const normalizedMime = normalizeMimeType(explicitMimeType || rawBlob.type, fileName);
  const typedBlob = rawBlob.type === normalizedMime ? rawBlob : new Blob([rawBlob], { type: normalizedMime });

  if (isAndroidApkWebView()) {
    const dataUrl = await blobToDataUrl(typedBlob);
    clickDownloadAnchor(dataUrl, fileName, 3000);
    return 'apk-data';
  }

  const blobUrl = URL.createObjectURL(typedBlob);
  clickDownloadAnchor(blobUrl, fileName, 2000);
  // Delay revocation generously for mobile browsers / asynchronous download managers
  setTimeout(() => {
    try {
      URL.revokeObjectURL(blobUrl);
    } catch {
      // Ignore cleanup errors
    }
  }, 60000);

  return 'blob';
}

/**
 * Helper to trigger download for plain text / JSON / Markdown / STEMD strings.
 */
export async function downloadTextFile(
  content: string,
  fileName: string,
  mimeType = 'text/plain;charset=utf-8'
): Promise<DownloadMethod> {
  const normalizedMime = normalizeMimeType(mimeType, fileName);
  const blob = new Blob([content], { type: normalizedMime });
  return downloadBlobFile(blob, fileName, normalizedMime);
}

/**
 * Check if Web Share API supports sharing files on the current browser/device.
 */
export function canShareFiles(sampleName = 'report.txt', mimeType = 'text/plain'): boolean {
  if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') {
    return false;
  }
  try {
    if (typeof File === 'undefined' || typeof navigator.canShare !== 'function') {
      return false;
    }
    const probe = new File(['ok'], sampleName, { type: mimeType });
    return navigator.canShare({ files: [probe] });
  } catch {
    return false;
  }
}

/**
 * Share a generated Blob file via Android/iOS native Share Sheet (WhatsApp, Telegram, Files, Drive).
 */
export async function shareBlobFile(
  rawBlob: Blob,
  fileName: string,
  mimeType?: string,
  shareTitle?: string
): Promise<boolean> {
  if (typeof navigator === 'undefined' || typeof navigator.share !== 'function' || typeof File === 'undefined') {
    return false;
  }
  const normalizedMime = normalizeMimeType(mimeType || rawBlob.type, fileName);
  const file = new File([rawBlob], fileName, { type: normalizedMime });

  if (typeof navigator.canShare === 'function' && !navigator.canShare({ files: [file] })) {
    return false;
  }

  await navigator.share({
    title: shareTitle || fileName,
    files: [file],
  });
  return true;
}
