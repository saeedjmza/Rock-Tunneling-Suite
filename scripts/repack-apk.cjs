#!/usr/bin/env node
/**
 * repack-apk.cjs
 * 100% Pure Node.js Offline ARMv8 APK Packager & v1+v2 Signer.
 * Zero external Python / OpenSSL / npm dependencies required!
 *
 * Reads base native binaries (AndroidManifest.xml, classes.dex, libtunnel_armv8.so,
 * resources.arsc) from the existing APK, injects fresh web assets from dist/,
 * aligns stored entries (4B resources.arsc, 4096B .so), and signs with BOTH:
 *   - APK Signature Scheme v1 (MANIFEST.MF, TUNNELAP.SF, detached CMS PKCS#7 TUNNELAP.RSA)
 *   - APK Signature Scheme v2 (APK Signing Block 0x7109871a for Android 11–15+)
 */

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');

const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const OUT_APK = path.join(ROOT_DIR, 'release', 'Tunnelapp1.0-armv8.apk');
const OLD_IDSIG = OUT_APK + '.idsig';
const PUBLIC_APK = path.join(ROOT_DIR, 'public', 'Tunnelapp1.0-armv8.apk');
const DOWNLOADS_APK = path.join(ROOT_DIR, 'public', 'downloads', 'Tunnelapp1.0-armv8.apk');

const KEY_PEM_PATH = path.join(ROOT_DIR, 'scripts', 'tunnelapp-signing-key.pem');
const CERT_PEM_PATH = path.join(ROOT_DIR, 'scripts', 'tunnelapp-signing-cert.pem');

const CHUNK_SIZE = 1048576; // 1 MiB
const APK_SIG_BLOCK_MAGIC = Buffer.from('APK Sig Block 42', 'ascii');
const APK_SIGNATURE_SCHEME_V2_BLOCK_ID = 0x7109871a;
const SIG_ALG_RSA_PKCS1_V15_SHA256 = 0x0103;

// Fast IEEE 802.3 CRC32 (compatible with all Node.js versions)
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = CRC_TABLE[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

// --- Minimal ASN.1 DER Parser & Encoder for CMS PKCS#7 (TUNNELAP.RSA) ---
function readDerNode(buf, offset = 0) {
  const start = offset;
  const tag = buf[offset++];
  let lenByte = buf[offset++];
  let length = 0;
  if ((lenByte & 0x80) === 0) {
    length = lenByte;
  } else {
    const numOctets = lenByte & 0x7f;
    for (let i = 0; i < numOctets; i++) {
      length = (length << 8) | buf[offset++];
    }
  }
  const headerLen = offset - start;
  const contentStart = offset;
  const contentEnd = offset + length;
  return {
    tag,
    start,
    headerLen,
    contentStart,
    contentEnd,
    raw: buf.subarray(start, contentEnd),
    content: buf.subarray(contentStart, contentEnd),
  };
}

function parseDerChildren(buf) {
  const children = [];
  let pos = 0;
  while (pos < buf.length) {
    const node = readDerNode(buf, pos);
    children.push(node);
    pos = node.contentEnd;
  }
  return children;
}

function derLen(len) {
  if (len < 0x80) return Buffer.from([len]);
  const bytes = [];
  let temp = len;
  while (temp > 0) {
    bytes.unshift(temp & 0xff);
    temp >>>= 8;
  }
  return Buffer.from([0x80 | bytes.length, ...bytes]);
}

function derWrap(tag, content) {
  const buf = Buffer.isBuffer(content) ? content : Buffer.concat(content);
  return Buffer.concat([Buffer.from([tag]), derLen(buf.length), buf]);
}

function derSeq(parts) {
  return derWrap(0x30, parts);
}

function derSet(parts) {
  return derWrap(0x31, parts);
}

function derIntSmall(val) {
  return Buffer.from([0x02, 0x01, val]);
}

function derNull() {
  return Buffer.from([0x05, 0x00]);
}

function pemToDer(pem) {
  const b64 = pem
    .replace(/-----BEGIN [^-]+-----/g, '')
    .replace(/-----END [^-]+-----/g, '')
    .replace(/\s+/g, '');
  return Buffer.from(b64, 'base64');
}

function extractCertIssuerAndSerial(certDer) {
  const certSeq = readDerNode(certDer, 0);
  const topChildren = parseDerChildren(certSeq.content);
  const tbsCert = topChildren[0]; // TBSCertificate
  const tbsChildren = parseDerChildren(tbsCert.content);
  let idx = 0;
  // Optional [0] EXPLICIT version
  if (tbsChildren[0].tag === 0xa0) idx++;
  const serialNode = tbsChildren[idx++]; // INTEGER serialNumber
  idx++; // signature AlgorithmIdentifier
  const issuerNode = tbsChildren[idx++]; // Name issuer
  return { serialRaw: serialNode.raw, issuerRaw: issuerNode.raw };
}

function buildDetachedPkcs7(sfBytes, keyPem, certPem) {
  const certDer = pemToDer(certPem);
  const { serialRaw, issuerRaw } = extractCertIssuerAndSerial(certDer);

  // OIDs:
  // 1.2.840.113549.1.7.2 = signedData
  const OID_SIGNED_DATA = Buffer.from([0x06, 0x09, 0x2a, 0x86, 0x48, 0x86, 0xf7, 0x0d, 0x01, 0x07, 0x02]);
  // 1.2.840.113549.1.7.1 = data
  const OID_DATA = Buffer.from([0x06, 0x09, 0x2a, 0x86, 0x48, 0x86, 0xf7, 0x0d, 0x01, 0x07, 0x01]);
  // 2.16.840.1.101.3.4.2.1 = sha-256
  const OID_SHA256 = Buffer.from([0x06, 0x09, 0x60, 0x86, 0x48, 0x01, 0x65, 0x03, 0x04, 0x02, 0x01]);
  // 1.2.840.113549.1.1.1 = rsaEncryption
  const OID_RSA_ENCRYPTION = Buffer.from([0x06, 0x09, 0x2a, 0x86, 0x48, 0x86, 0xf7, 0x0d, 0x01, 0x01, 0x01]);

  const sha256AlgId = derSeq([OID_SHA256, derNull()]);
  const rsaAlgId = derSeq([OID_RSA_ENCRYPTION, derNull()]);

  const signer = crypto.createSign('RSA-SHA256');
  signer.update(sfBytes);
  const signatureBytes = signer.sign(keyPem);

  const issuerAndSerial = derSeq([issuerRaw, serialRaw]);
  const signerInfo = derSeq([
    derIntSmall(1),
    issuerAndSerial,
    sha256AlgId,
    rsaAlgId,
    derWrap(0x04, signatureBytes),
  ]);

  const signedData = derSeq([
    derIntSmall(1),
    derSet([sha256AlgId]),
    derSeq([OID_DATA]), // detached content
    derWrap(0xa0, certDer),
    derSet([signerInfo]),
  ]);

  return derSeq([OID_SIGNED_DATA, derWrap(0xa0, signedData)]);
}

// --- Minimal Pure-JS ZIP Reader for existing APK base files ---
function readZipEntries(zipBuf) {
  let eocdOffset = -1;
  for (let i = zipBuf.length - 22; i >= Math.max(0, zipBuf.length - 65557); i--) {
    if (
      zipBuf[i] === 0x50 &&
      zipBuf[i + 1] === 0x4b &&
      zipBuf[i + 2] === 0x05 &&
      zipBuf[i + 3] === 0x06
    ) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) {
    throw new Error('Invalid base APK: End of Central Directory not found.');
  }

  const totalEntries = zipBuf.readUInt16LE(eocdOffset + 10);
  const cdOffset = zipBuf.readUInt32LE(eocdOffset + 16);

  const entries = new Map();
  let ptr = cdOffset;
  for (let i = 0; i < totalEntries; i++) {
    if (zipBuf.readUInt32LE(ptr) !== 0x02014b50) {
      throw new Error('Invalid Central Directory signature in base APK.');
    }
    const compMethod = zipBuf.readUInt16LE(ptr + 10);
    const compSize = zipBuf.readUInt32LE(ptr + 20);
    const fnameLen = zipBuf.readUInt16LE(ptr + 28);
    const extraLen = zipBuf.readUInt16LE(ptr + 30);
    const commentLen = zipBuf.readUInt16LE(ptr + 32);
    const localHeaderOffset = zipBuf.readUInt32LE(ptr + 42);
    const fname = zipBuf.subarray(ptr + 46, ptr + 46 + fnameLen).toString('utf8');
    ptr += 46 + fnameLen + extraLen + commentLen;

    const lfhFnLen = zipBuf.readUInt16LE(localHeaderOffset + 26);
    const lfhExLen = zipBuf.readUInt16LE(localHeaderOffset + 28);
    const dataStart = localHeaderOffset + 30 + lfhFnLen + lfhExLen;
    const rawSlice = zipBuf.subarray(dataStart, dataStart + compSize);

    let data;
    if (compMethod === 0) {
      data = Buffer.from(rawSlice);
    } else if (compMethod === 8) {
      data = zlib.inflateRawSync(rawSlice);
    } else {
      throw new Error(`Unsupported ZIP compression method ${compMethod} for ${fname}`);
    }
    entries.set(fname, data);
  }
  return entries;
}

// --- JAR Manifest Line Wrapper (<= 70 UTF-8 bytes/line) ---
function wrapManifestLine(line) {
  const encoded = Buffer.from(line, 'utf8');
  if (encoded.length <= 70) {
    return Buffer.concat([encoded, Buffer.from('\r\n', 'ascii')]);
  }
  const chunks = [];
  let first = true;
  let i = 0;
  while (i < encoded.length) {
    const limit = first ? 70 : 69;
    let end = Math.min(i + limit, encoded.length);
    while (end < encoded.length && (encoded[end] & 0xc0) === 0x80) {
      end--;
    }
    const slice = encoded.subarray(i, end);
    if (first) {
      chunks.push(slice);
      first = false;
    } else {
      chunks.push(Buffer.from('\r\n ', 'ascii'), slice);
    }
    i = end;
  }
  chunks.push(Buffer.from('\r\n', 'ascii'));
  return Buffer.concat(chunks);
}

function u32le(val) {
  const b = Buffer.allocUnsafe(4);
  b.writeUInt32LE(val >>> 0, 0);
  return b;
}

function u64le(val) {
  const b = Buffer.allocUnsafe(8);
  b.writeBigUInt64LE(BigInt(val), 0);
  return b;
}

function lp(buf) {
  return Buffer.concat([u32le(buf.length), buf]);
}

function computeV2ContentDigest(sections) {
  const chunkDigests = [];
  for (const sec of sections) {
    if (sec.length === 0) {
      const h = crypto
        .createHash('sha256')
        .update(Buffer.from([0xa5]))
        .update(u32le(0))
        .digest();
      chunkDigests.push(h);
    } else {
      for (let off = 0; off < sec.length; off += CHUNK_SIZE) {
        const chunk = sec.subarray(off, Math.min(off + CHUNK_SIZE, sec.length));
        const h = crypto
          .createHash('sha256')
          .update(Buffer.from([0xa5]))
          .update(u32le(chunk.length))
          .update(chunk)
          .digest();
        chunkDigests.push(h);
      }
    }
  }
  return crypto
    .createHash('sha256')
    .update(Buffer.from([0x5a]))
    .update(u32le(chunkDigests.length))
    .update(Buffer.concat(chunkDigests))
    .digest();
}

function patchResourcesArscAppName(arscBytes, newName = 'TunnelApp') {
  const buf = Buffer.from(arscBytes);
  const poolOffset = 12;
  const poolType = buf.readUInt16LE(poolOffset);
  const poolHdr = buf.readUInt16LE(poolOffset + 2);
  const poolSize = buf.readUInt32LE(poolOffset + 4);
  if (poolType !== 0x0001) return buf;

  const strCount = buf.readUInt32LE(poolOffset + 8);
  const flags = buf.readUInt32LE(poolOffset + 16);
  const strsStart = buf.readUInt32LE(poolOffset + 20);
  const stylesStart = buf.readUInt32LE(poolOffset + 24);
  if ((flags & 0x100) === 0) return buf;

  const offsets = [];
  for (let i = 0; i < strCount; i++) {
    offsets.push(buf.readUInt32LE(poolOffset + poolHdr + i * 4));
  }
  const poolBase = poolOffset + strsStart;
  const poolDataEnd = poolOffset + (stylesStart || poolSize);

  const utf8Bytes = Buffer.from(newName, 'utf8');
  const u16Len = newName.length;
  const encodedEntry = Buffer.concat([
    Buffer.from([u16Len, utf8Bytes.length]),
    utf8Bytes,
    Buffer.from([0]),
  ]);

  for (const idx of [1, 2]) {
    if (idx >= strCount) continue;
    const start = poolBase + offsets[idx];
    const end = idx + 1 < strCount ? poolBase + offsets[idx + 1] : poolDataEnd;
    const slotLen = end - start;
    if (encodedEntry.length <= slotLen) {
      buf.fill(0, start, end);
      encodedEntry.copy(buf, start);
    }
  }
  return buf;
}

function buildZipParts(entries) {
  const sec1Chunks = [];
  const cdChunks = [];
  let sec1Len = 0;

  // Encode current build timestamp into MS-DOS date/time
  const now = new Date();
  const dosTime =
    ((now.getHours() & 0x1f) << 11) |
    ((now.getMinutes() & 0x3f) << 5) |
    ((now.getSeconds() >> 1) & 0x1f);
  const dosDate =
    (((Math.max(1980, now.getFullYear()) - 1980) & 0x7f) << 9) |
    (((now.getMonth() + 1) & 0x0f) << 5) |
    (now.getDate() & 0x1f);

  for (const [fname, data, compType] of entries) {
    const fnameBytes = Buffer.from(fname, 'utf8');
    const crcVal = crc32(data);
    const rawSize = data.length;
    const compData = compType === 8 ? zlib.deflateRawSync(data, { level: 9 }) : data;
    const compSize = compData.length;

    let align = 1;
    if (compType === 0) {
      align = fname.endsWith('.so') ? 4096 : 4;
    }

    const localHeaderOffset = sec1Len;
    let extra = Buffer.alloc(0);
    if (align > 1) {
      const dataStartWithoutExtra = localHeaderOffset + 30 + fnameBytes.length;
      const pad = (align - (dataStartWithoutExtra % align)) % align;
      if (pad > 0) extra = Buffer.alloc(pad, 0);
    }

    const hasNonAscii = /[^\x00-\x7f]/.test(fname);
    const flags = hasNonAscii ? 0x0800 : 0;

    const lfh = Buffer.allocUnsafe(30);
    lfh.writeUInt32LE(0x04034b50, 0);
    lfh.writeUInt16LE(20, 4);
    lfh.writeUInt16LE(flags, 6);
    lfh.writeUInt16LE(compType, 8);
    lfh.writeUInt16LE(dosTime, 10);
    lfh.writeUInt16LE(dosDate, 12);
    lfh.writeUInt32LE(crcVal, 14);
    lfh.writeUInt32LE(compSize, 18);
    lfh.writeUInt32LE(rawSize, 22);
    lfh.writeUInt16LE(fnameBytes.length, 26);
    lfh.writeUInt16LE(extra.length, 28);

    sec1Chunks.push(lfh, fnameBytes, extra, compData);
    sec1Len += lfh.length + fnameBytes.length + extra.length + compData.length;

    const cdfh = Buffer.allocUnsafe(46);
    cdfh.writeUInt32LE(0x02014b50, 0);
    cdfh.writeUInt16LE((3 << 8) | 20, 4);
    cdfh.writeUInt16LE(20, 6);
    cdfh.writeUInt16LE(flags, 8);
    cdfh.writeUInt16LE(compType, 10);
    cdfh.writeUInt16LE(dosTime, 12);
    cdfh.writeUInt16LE(dosDate, 14);
    cdfh.writeUInt32LE(crcVal, 16);
    cdfh.writeUInt32LE(compSize, 20);
    cdfh.writeUInt32LE(rawSize, 24);
    cdfh.writeUInt16LE(fnameBytes.length, 28);
    cdfh.writeUInt16LE(0, 30);
    cdfh.writeUInt16LE(0, 32);
    cdfh.writeUInt16LE(0, 34);
    cdfh.writeUInt16LE(0, 36);
    cdfh.writeUInt32LE(0, 38);
    cdfh.writeUInt32LE(localHeaderOffset, 42);

    cdChunks.push(cdfh, fnameBytes);
  }

  const sec1 = Buffer.concat(sec1Chunks);
  const cd = Buffer.concat(cdChunks);

  const eocdPreV2 = Buffer.allocUnsafe(22);
  eocdPreV2.writeUInt32LE(0x06054b50, 0);
  eocdPreV2.writeUInt16LE(0, 4);
  eocdPreV2.writeUInt16LE(0, 6);
  eocdPreV2.writeUInt16LE(entries.length, 8);
  eocdPreV2.writeUInt16LE(entries.length, 10);
  eocdPreV2.writeUInt32LE(cd.length, 12);
  eocdPreV2.writeUInt32LE(sec1.length, 16);
  eocdPreV2.writeUInt16LE(0, 20);

  return { sec1, cd, eocdPreV2 };
}

function signV2Block(sec1, cd, eocdForDigest, keyPem, certPem) {
  const contentDigest = computeV2ContentDigest([sec1, cd, eocdForDigest]);
  const certDer = pemToDer(certPem);
  const pubkeyDer = crypto.createPublicKey(certPem).export({ type: 'spki', format: 'der' });

  const digestsSeq = lp(Buffer.concat([u32le(SIG_ALG_RSA_PKCS1_V15_SHA256), lp(contentDigest)]));
  const certsSeq = lp(certDer);
  const attrsSeq = Buffer.alloc(0);

  const signedData = Buffer.concat([lp(digestsSeq), lp(certsSeq), lp(attrsSeq)]);

  const signer = crypto.createSign('RSA-SHA256');
  signer.update(signedData);
  const rsaSig = signer.sign(keyPem);

  const signaturesSeq = lp(Buffer.concat([u32le(SIG_ALG_RSA_PKCS1_V15_SHA256), lp(rsaSig)]));
  const signerEntry = Buffer.concat([lp(signedData), lp(signaturesSeq), lp(pubkeyDer)]);
  const v2Value = lp(lp(signerEntry));

  const pairData = Buffer.concat([u32le(APK_SIGNATURE_SCHEME_V2_BLOCK_ID), v2Value]);
  const pairs = Buffer.concat([u64le(pairData.length), pairData]);

  const blockSize = pairs.length + 8 + APK_SIG_BLOCK_MAGIC.length;
  return Buffer.concat([u64le(blockSize), pairs, u64le(blockSize), APK_SIG_BLOCK_MAGIC]);
}

function walkDistFiles(dir, baseDir = dir, list = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const full = path.join(dir, entry.name);
    const rel = path.relative(baseDir, full).replace(/\\/g, '/');
    if (
      rel === 'downloads' ||
      rel.startsWith('downloads/') ||
      rel === 'assets/aistudio' ||
      rel.startsWith('assets/aistudio/')
    ) {
      continue;
    }
    if (entry.isDirectory()) {
      walkDistFiles(full, baseDir, list);
    } else if (!entry.name.toLowerCase().endsWith('.apk')) {
      list.push({ full, rel });
    }
  }
  return list;
}

function main() {
  if (!fs.existsSync(DIST_DIR) || !fs.existsSync(path.join(DIST_DIR, 'index.html'))) {
    console.error(`[Error] dist folder not found at ${DIST_DIR}.`);
    process.exit(1);
  }

  let baseApkPath = OUT_APK;
  if (!fs.existsSync(baseApkPath) && fs.existsSync(PUBLIC_APK)) baseApkPath = PUBLIC_APK;
  if (!fs.existsSync(baseApkPath) && fs.existsSync(DOWNLOADS_APK)) baseApkPath = DOWNLOADS_APK;
  if (!fs.existsSync(baseApkPath)) {
    console.error(`[Error] Base APK not found at ${OUT_APK}.`);
    process.exit(1);
  }

  if (!fs.existsSync(KEY_PEM_PATH) || !fs.existsSync(CERT_PEM_PATH)) {
    console.error('[Error] Signing key/certificate missing in scripts/.');
    process.exit(1);
  }

  const keyPem = fs.readFileSync(KEY_PEM_PATH, 'utf8');
  const certPem = fs.readFileSync(CERT_PEM_PATH, 'utf8');

  console.log('[1/6] Reading base native Android files from existing APK...');
  const baseZipBuf = fs.readFileSync(baseApkPath);
  const existingEntries = readZipEntries(baseZipBuf);

  const allEntriesMap = new Map();
  const retainedNames = [];
  for (const [fname, data] of existingEntries.entries()) {
    if (!fname.startsWith('assets/www/') && !fname.startsWith('META-INF/')) {
      allEntriesMap.set(fname, data);
      retainedNames.push(fname);
    }
  }
  console.log(`Retained ${retainedNames.length} native system files (${retainedNames.sort().join(', ')})`);

  if (allEntriesMap.has('resources.arsc')) {
    allEntriesMap.set('resources.arsc', patchResourcesArscAppName(allEntriesMap.get('resources.arsc'), 'TunnelApp'));
    console.log("Patched resources.arsc app_name -> 'TunnelApp'");
  }

  for (const cand of [
    path.join(ROOT_DIR, 'public', 'pwa-192x192.png'),
    path.join(ROOT_DIR, 'public', 'apple-touch-icon.png'),
    path.join(ROOT_DIR, 'public', 'pwa-512x512.png'),
  ]) {
    if (fs.existsSync(cand)) {
      allEntriesMap.set('res/drawable/icon.png', fs.readFileSync(cand));
      break;
    }
  }

  console.log('[2/6] Collecting fresh web assets from dist/...');
  const distFiles = walkDistFiles(DIST_DIR);
  for (const f of distFiles) {
    allEntriesMap.set(`assets/www/${f.rel}`, fs.readFileSync(f.full));
  }
  console.log(`Added ${distFiles.length} fresh distribution web files into assets/www/`);

  console.log('[3/6] Computing v1 JAR Manifest (MANIFEST.MF & TUNNELAP.SF)...');
  const entryNames = Array.from(allEntriesMap.keys()).sort();
  const manifestChunks = [
    wrapManifestLine('Manifest-Version: 1.0'),
    wrapManifestLine('Created-By: 1.0 (Android)'),
    Buffer.from('\r\n', 'ascii'),
  ];
  const entrySections = new Map();
  for (const name of entryNames) {
    const digestB64 = crypto.createHash('sha256').update(allEntriesMap.get(name)).digest('base64');
    const sec = Buffer.concat([
      wrapManifestLine(`Name: ${name}`),
      wrapManifestLine(`SHA-256-Digest: ${digestB64}`),
      Buffer.from('\r\n', 'ascii'),
    ]);
    entrySections.set(name, sec);
    manifestChunks.push(sec);
  }
  const manifestBytes = Buffer.concat(manifestChunks);
  const manifestDigestB64 = crypto.createHash('sha256').update(manifestBytes).digest('base64');

  const sfChunks = [
    wrapManifestLine('Signature-Version: 1.0'),
    wrapManifestLine('Created-By: 1.0 (Android)'),
    wrapManifestLine(`SHA-256-Digest-Manifest: ${manifestDigestB64}`),
    wrapManifestLine('X-Android-APK-Signed: 2'),
    Buffer.from('\r\n', 'ascii'),
  ];
  for (const name of entryNames) {
    const secDigestB64 = crypto.createHash('sha256').update(entrySections.get(name)).digest('base64');
    sfChunks.push(
      wrapManifestLine(`Name: ${name}`),
      wrapManifestLine(`SHA-256-Digest: ${secDigestB64}`),
      Buffer.from('\r\n', 'ascii')
    );
  }
  const sfBytes = Buffer.concat(sfChunks);

  console.log('[4/6] Generating v1 detached PKCS#7 block (META-INF/TUNNELAP.RSA)...');
  const rsaBytes = buildDetachedPkcs7(sfBytes, keyPem, certPem);

  const zipEntries = [
    ['META-INF/MANIFEST.MF', manifestBytes, 8],
    ['META-INF/TUNNELAP.SF', sfBytes, 8],
    ['META-INF/TUNNELAP.RSA', rsaBytes, 8],
  ];
  const priority = ['AndroidManifest.xml', 'resources.arsc', 'classes.dex'];
  for (const p of priority) {
    if (allEntriesMap.has(p)) {
      zipEntries.push([p, allEntriesMap.get(p), p === 'resources.arsc' ? 0 : 8]);
    }
  }
  for (const name of entryNames) {
    if (!priority.includes(name)) {
      zipEntries.push([name, allEntriesMap.get(name), name.endsWith('.so') ? 0 : 8]);
    }
  }

  console.log('[5/6] Building zipaligned ZIP & APK Signature Scheme v2 Signing Block...');
  const { sec1, cd, eocdPreV2 } = buildZipParts(zipEntries);
  const signingBlock = signV2Block(sec1, cd, eocdPreV2, keyPem, certPem);
  const finalCdOffset = sec1.length + signingBlock.length;
  const eocdFinal = Buffer.concat([
    eocdPreV2.subarray(0, 16),
    u32le(finalCdOffset),
    eocdPreV2.subarray(20),
  ]);

  const finalApkBuf = Buffer.concat([sec1, signingBlock, cd, eocdFinal]);

  console.log('[6/6] Writing and mirroring signed ARMv8 APK...');
  fs.mkdirSync(path.dirname(OUT_APK), { recursive: true });
  fs.mkdirSync(path.dirname(PUBLIC_APK), { recursive: true });
  fs.mkdirSync(path.dirname(DOWNLOADS_APK), { recursive: true });

  const tmpApk = OUT_APK + '.tmp';
  fs.writeFileSync(tmpApk, finalApkBuf);
  fs.renameSync(tmpApk, OUT_APK);
  if (fs.existsSync(OLD_IDSIG)) fs.rmSync(OLD_IDSIG, { force: true });

  fs.copyFileSync(OUT_APK, PUBLIC_APK);
  fs.copyFileSync(OUT_APK, DOWNLOADS_APK);

  const sizeMb = (finalApkBuf.length / (1024 * 1024)).toFixed(2);
  console.log('======================================================================');
  console.log('   [SUCCESS] Pure-Node Offline Signed ARMv8 APK Ready!');
  console.log(`   Location: ${OUT_APK}`);
  console.log(`   Public:   ${PUBLIC_APK}`);
  console.log(`   Size:     ${sizeMb} MB`);
  console.log(`   Assets:   ${distFiles.length} web files | v1+v2 Signed OK`);
  console.log('======================================================================');
}

main();
