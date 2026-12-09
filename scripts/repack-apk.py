#!/usr/bin/env python3
"""
repack-apk.py
Repackages the standalone ARMv8 Android APK with fresh web assets from dist/,
applies proper Android zipalign (4-byte for resources.arsc / 4096-byte for .so),
and signs with BOTH:
  - APK Signature Scheme v1 (JAR MANIFEST.MF / TUNNELAP.SF / detached PKCS#7 TUNNELAP.RSA)
  - APK Signature Scheme v2 (APK Signing Block 0x7109871a, mandatory for targetSdk >= 30)
"""

import os
import sys
import zlib
import struct
import hashlib
import base64
import subprocess
import zipfile
import tempfile
import shutil

ROOT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
DIST_DIR = os.path.join(ROOT_DIR, 'dist')
OUT_APK = os.path.join(ROOT_DIR, 'release', 'Tunnelapp1.0-armv8.apk')
OLD_IDSIG = OUT_APK + '.idsig'
PUBLIC_APK = os.path.join(ROOT_DIR, 'public', 'Tunnelapp1.0-armv8.apk')
DOWNLOADS_APK = os.path.join(ROOT_DIR, 'public', 'downloads', 'Tunnelapp1.0-armv8.apk')

KEY_PEM = os.path.join(ROOT_DIR, 'scripts', 'tunnelapp-signing-key.pem')
CERT_PEM = os.path.join(ROOT_DIR, 'scripts', 'tunnelapp-signing-cert.pem')

CHUNK_SIZE = 1048576  # 1 MiB (AOSP APK v2 spec)
APK_SIG_BLOCK_MAGIC = b'APK Sig Block 42'
APK_SIGNATURE_SCHEME_V2_BLOCK_ID = 0x7109871a
SIG_ALG_RSA_PKCS1_V15_SHA256 = 0x0103


def find_openssl() -> str:
    """Find openssl executable across PATH and common Windows Git/OpenSSL install paths."""
    found = shutil.which("openssl")
    if found:
        return found
    candidates = [
        r"C:\Program Files\Git\usr\bin\openssl.exe",
        r"C:\Program Files\Git\mingw64\bin\openssl.exe",
        r"C:\Program Files (x86)\Git\usr\bin\openssl.exe",
        r"C:\Program Files\OpenSSL-Win64\bin\openssl.exe",
        r"C:\OpenSSL-Win64\bin\openssl.exe",
    ]
    for path_candidate in candidates:
        if os.path.exists(path_candidate):
            return path_candidate
    raise RuntimeError(
        "OpenSSL executable was not found. Install Git for Windows or OpenSSL and add it to PATH."
    )


OPENSSL_BIN = find_openssl()


def ensure_signing_identity():
    """Ensure persistent RSA-2048 signing key & X.509 certificate exist."""
    if not (os.path.exists(KEY_PEM) and os.path.exists(CERT_PEM)):
        print("[Keystore] Generating persistent RSA-2048 Android signing certificate...")
        subj = "/CN=TunnelApp/OU=Geotechnical Engineering/O=Faradid Suite/L=Tehran/C=IR"
        subprocess.run([
            OPENSSL_BIN, "req", "-x509", "-newkey", "rsa:2048",
            "-keyout", KEY_PEM, "-out", CERT_PEM,
            "-days", "10000", "-nodes", "-subj", subj
        ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    cert_der = subprocess.check_output(
        [OPENSSL_BIN, "x509", "-in", CERT_PEM, "-outform", "DER"],
        stderr=subprocess.DEVNULL
    )
    pubkey_pem = subprocess.check_output(
        [OPENSSL_BIN, "x509", "-in", CERT_PEM, "-pubkey", "-noout"],
        stderr=subprocess.DEVNULL
    )
    pubkey_der = subprocess.check_output(
        [OPENSSL_BIN, "pkey", "-pubin", "-outform", "DER"],
        input=pubkey_pem,
        stderr=subprocess.DEVNULL
    )
    return cert_der, pubkey_der, pubkey_pem


def wrap_manifest_line(line: str) -> bytes:
    """Wrap a JAR manifest header line to <= 70 UTF-8 bytes per line per JAR spec."""
    encoded = line.encode('utf-8')
    if len(encoded) <= 70:
        return encoded + b'\r\n'
    out = bytearray()
    first = True
    i = 0
    while i < len(encoded):
        limit = 70 if first else 69
        end = min(i + limit, len(encoded))
        # Avoid splitting multi-byte UTF-8 sequences
        while end < len(encoded) and (encoded[end] & 0xC0) == 0x80:
            end -= 1
        chunk = encoded[i:end]
        if first:
            out.extend(chunk)
            first = False
        else:
            out.extend(b'\r\n ')
            out.extend(chunk)
        i = end
    out.extend(b'\r\n')
    return bytes(out)


def lp(data: bytes) -> bytes:
    """4-byte little-endian length-prefixed bytes."""
    return struct.pack('<I', len(data)) + data


def compute_v2_content_digest(sections: list[bytes]) -> bytes:
    """Compute AOSP APK Signature Scheme v2 SHA-256 1MB-chunk Merkle digest."""
    chunk_digests = []
    for sec in sections:
        if len(sec) == 0:
            chunk = b''
            h = hashlib.sha256(b'\xa5' + struct.pack('<I', 0)).digest()
            chunk_digests.append(h)
        else:
            for offset in range(0, len(sec), CHUNK_SIZE):
                chunk = sec[offset:offset + CHUNK_SIZE]
                h = hashlib.sha256(b'\xa5' + struct.pack('<I', len(chunk)) + chunk).digest()
                chunk_digests.append(h)
    top_input = b'\x5a' + struct.pack('<I', len(chunk_digests)) + b''.join(chunk_digests)
    return hashlib.sha256(top_input).digest()


def build_zip_parts(entries: list[tuple[str, bytes, int]]) -> tuple[bytes, bytes, bytes]:
    """
    Build ZIP Section 1 (entries with proper zipalign), Section 3 (Central Directory),
    and EoCD (with cd_offset = len(Section 1)).
    """
    sec1 = bytearray()
    cd = bytearray()
    dos_time = (12 << 11) | (0 << 5) | 0
    dos_date = ((2026 - 1980) << 9) | (11 << 5) | 14

    for fname, data, comp_type in entries:
        fname_bytes = fname.encode('utf-8')
        crc = zlib.crc32(data) & 0xFFFFFFFF
        raw_size = len(data)

        if comp_type == 8:
            co = zlib.compressobj(9, zlib.DEFLATED, -15)
            comp_data = co.compress(data) + co.flush()
        else:
            comp_data = data
        comp_size = len(comp_data)

        # Alignment: 4096 for native .so libraries, 4 for uncompressed files (resources.arsc, etc.)
        align = 1
        if comp_type == 0:
            align = 4096 if fname.endswith('.so') else 4

        local_header_offset = len(sec1)
        extra = b''
        if align > 1:
            data_start_without_extra = local_header_offset + 30 + len(fname_bytes)
            pad = (align - (data_start_without_extra % align)) % align
            if pad > 0:
                extra = b'\x00' * pad

        # Verify alignment
        if align > 1:
            actual_data_offset = local_header_offset + 30 + len(fname_bytes) + len(extra)
            assert actual_data_offset % align == 0, f"Alignment failed for {fname}"

        # Local File Header (30 bytes + fname + extra)
        lfh = struct.pack(
            '<IHHHHHIIIHH',
            0x04034B50,  # Signature
            20,          # Version needed to extract
            0x0800 if any(ord(c) > 127 for c in fname) else 0,  # Flags (UTF-8 if needed, no data descriptor)
            comp_type,   # Compression method (0=stored, 8=deflated)
            dos_time,
            dos_date,
            crc,
            comp_size,
            raw_size,
            len(fname_bytes),
            len(extra),
        )
        sec1.extend(lfh)
        sec1.extend(fname_bytes)
        sec1.extend(extra)
        sec1.extend(comp_data)

        # Central Directory File Header (46 bytes + fname)
        cdfh = struct.pack(
            '<IHHHHHHIIIHHHHHII',
            0x02014B50,  # Signature
            (3 << 8) | 20,  # Version made by (Unix, 2.0)
            20,          # Version needed
            0x0800 if any(ord(c) > 127 for c in fname) else 0,
            comp_type,
            dos_time,
            dos_date,
            crc,
            comp_size,
            raw_size,
            len(fname_bytes),
            0,           # Extra length in CD
            0,           # Comment length
            0,           # Disk number start
            0,           # Internal attrs
            0,           # External attrs
            local_header_offset,
        )
        cd.extend(cdfh)
        cd.extend(fname_bytes)

    eocd_pre_v2 = struct.pack(
        '<IHHHHIIH',
        0x06054B50,
        0,               # Disk number
        0,               # Start disk
        len(entries),    # Entries on disk
        len(entries),    # Total entries
        len(cd),         # CD size
        len(sec1),       # CD offset (before APK Signing Block)
        0,               # Comment length
    )
    return bytes(sec1), bytes(cd), eocd_pre_v2


def sign_v2_block(sec1: bytes, cd: bytes, eocd_for_digest: bytes, cert_der: bytes, pubkey_der: bytes) -> bytes:
    """Create the binary APK Signing Block containing the v2 Signature Scheme pair."""
    content_digest = compute_v2_content_digest([sec1, cd, eocd_for_digest])

    digests_seq = lp(struct.pack('<I', SIG_ALG_RSA_PKCS1_V15_SHA256) + lp(content_digest))
    certs_seq = lp(cert_der)
    attrs_seq = b''

    signed_data = lp(digests_seq) + lp(certs_seq) + lp(attrs_seq)

    with tempfile.NamedTemporaryFile(delete=False) as tmp_in:
        tmp_in.write(signed_data)
        tmp_in_path = tmp_in.name

    try:
        rsa_sig = subprocess.check_output(
            [OPENSSL_BIN, "dgst", "-sha256", "-sign", KEY_PEM, tmp_in_path],
            stderr=subprocess.DEVNULL
        )
    finally:
        if os.path.exists(tmp_in_path):
            os.remove(tmp_in_path)

    signatures_seq = lp(struct.pack('<I', SIG_ALG_RSA_PKCS1_V15_SHA256) + lp(rsa_sig))

    signer = lp(signed_data) + lp(signatures_seq) + lp(pubkey_der)
    v2_value = lp(lp(signer))  # length-prefixed sequence of length-prefixed signers

    pair_data = struct.pack('<I', APK_SIGNATURE_SCHEME_V2_BLOCK_ID) + v2_value
    pairs = struct.pack('<Q', len(pair_data)) + pair_data

    # APK Signing Block layout:
    # uint64 size_of_block (= len(pairs) + 8 + 16)
    # pairs
    # uint64 size_of_block
    # 16-byte magic "APK Sig Block 42"
    block_size = len(pairs) + 8 + len(APK_SIG_BLOCK_MAGIC)
    signing_block = (
        struct.pack('<Q', block_size)
        + pairs
        + struct.pack('<Q', block_size)
        + APK_SIG_BLOCK_MAGIC
    )
    return signing_block


def patch_resources_arsc_app_name(arsc_bytes: bytes, new_name: str = "TunnelApp") -> bytes:
    """
    Patch @string/app_name (index 1) and @string/app_name_en (index 2) inside
    the binary Android resources.arsc UTF-8 ResStringPool in-place, preserving
    all chunk sizes, string offsets, and resource IDs without needing aapt.
    """
    buf = bytearray(arsc_bytes)
    pool_offset = 12
    pool_type, pool_hdr, pool_size = struct.unpack_from('<HHI', buf, pool_offset)
    if pool_type != 0x0001:
        raise RuntimeError(f"Expected ResStringPool (0x0001) at offset 12, got {hex(pool_type)}")

    str_count, _, flags, strs_start, styles_start = struct.unpack_from('<IIIII', buf, pool_offset + 8)
    if (flags & 0x100) == 0:
        raise RuntimeError("Expected UTF-8 flag (0x100) in resources.arsc ResStringPool")

    offsets = struct.unpack_from(f'<{str_count}I', buf, pool_offset + pool_hdr)
    pool_base = pool_offset + strs_start
    pool_data_end = pool_offset + (styles_start if styles_start else pool_size)

    utf8_bytes = new_name.encode('utf-8')
    u16_len = len(new_name.encode('utf-16-le')) // 2
    u8_len = len(utf8_bytes)
    assert u16_len < 128 and u8_len < 128, "App name must be < 128 bytes"
    encoded_entry = bytes([u16_len, u8_len]) + utf8_bytes + b'\x00'

    for idx in (1, 2):
        if idx >= str_count:
            continue
        start = pool_base + offsets[idx]
        end = (pool_base + offsets[idx + 1]) if (idx + 1 < str_count) else pool_data_end
        slot_len = end - start
        if len(encoded_entry) > slot_len:
            raise RuntimeError(f"String slot {idx} ({slot_len}B) too small for {new_name!r}")
        buf[start:end] = encoded_entry + b'\x00' * (slot_len - len(encoded_entry))

    return bytes(buf)


def verify_apk_self(apk_path: str, pubkey_pem: bytes):
    """Self-verify ZIP structure, alignment, v1 CMS signature, and v2 APK Signing Block."""
    # 1. Verify via zipfile + alignment
    with zipfile.ZipFile(apk_path, 'r') as z:
        bad = z.testzip()
        if bad is not None:
            raise RuntimeError(f"Corrupted ZIP entry: {bad}")
        for info in z.infolist():
            if info.filename == 'resources.arsc':
                assert info.compress_type == zipfile.ZIP_STORED, "resources.arsc must be uncompressed"
                with open(apk_path, 'rb') as fp:
                    fp.seek(info.header_offset)
                    lfh = fp.read(30)
                    fn_len, ex_len = struct.unpack('<HH', lfh[26:30])
                    data_off = info.header_offset + 30 + fn_len + ex_len
                    assert data_off % 4 == 0, f"resources.arsc data offset {data_off} is not 4-byte aligned!"
            elif info.filename.endswith('.so'):
                assert info.compress_type == zipfile.ZIP_STORED, f"{info.filename} must be uncompressed"
                with open(apk_path, 'rb') as fp:
                    fp.seek(info.header_offset)
                    lfh = fp.read(30)
                    fn_len, ex_len = struct.unpack('<HH', lfh[26:30])
                    data_off = info.header_offset + 30 + fn_len + ex_len
                    assert data_off % 4096 == 0, f"{info.filename} data offset {data_off} is not 4096-byte aligned!"
        sf_bytes = z.read('META-INF/TUNNELAP.SF')
        rsa_bytes = z.read('META-INF/TUNNELAP.RSA')
        arsc_bytes = z.read('resources.arsc') if 'resources.arsc' in z.namelist() else None

    if arsc_bytes is not None:
        pool_type, pool_hdr, _ = struct.unpack_from('<HHI', arsc_bytes, 12)
        assert pool_type == 0x0001, "Invalid resources.arsc ResStringPool"
        str_count, _, flags, strs_start, _ = struct.unpack_from('<IIIII', arsc_bytes, 20)
        assert (flags & 0x100) != 0, "Expected UTF-8 string pool in resources.arsc"
        offsets = struct.unpack_from(f'<{str_count}I', arsc_bytes, 12 + pool_hdr)
        pool_base = 12 + strs_start
        for idx in (1, 2):
            if idx < len(offsets):
                p = pool_base + offsets[idx]
                u8len = arsc_bytes[p + 1]
                val = arsc_bytes[p + 2:p + 2 + u8len].decode('utf-8', 'strict')
                assert val == 'TunnelApp', f"Expected resources.arsc string[{idx}] == 'TunnelApp', got {val!r}"

    # 2. Verify v1 detached PKCS#7 signature
    with tempfile.TemporaryDirectory() as td:
        sf_p = os.path.join(td, 'sf')
        rsa_p = os.path.join(td, 'rsa')
        with open(sf_p, 'wb') as f:
            f.write(sf_bytes)
        with open(rsa_p, 'wb') as f:
            f.write(rsa_bytes)
        subprocess.run(
            [OPENSSL_BIN, "cms", "-verify", "-in", rsa_p, "-inform", "DER", "-content", sf_p, "-noverify"],
            check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL
        )

    # 3. Verify v2 APK Signing Block
    with open(apk_path, 'rb') as f:
        raw = f.read()

    eocd_off = len(raw) - 22
    assert raw[eocd_off:eocd_off + 4] == b'PK\x05\x06', "EoCD missing"
    cd_size, cd_offset = struct.unpack('<II', raw[eocd_off + 12:eocd_off + 20])
    assert raw[cd_offset - 16:cd_offset] == APK_SIG_BLOCK_MAGIC, "APK Sig Block magic missing"
    size_footer = struct.unpack('<Q', raw[cd_offset - 24:cd_offset - 16])[0]
    sig_block_start = cd_offset - size_footer - 8
    size_header = struct.unpack('<Q', raw[sig_block_start:sig_block_start + 8])[0]
    assert size_header == size_footer, "APK Sig Block header/footer size mismatch"

    sec1 = raw[:sig_block_start]
    cd = raw[cd_offset:eocd_off]
    eocd_patched = raw[eocd_off:eocd_off + 16] + struct.pack('<I', sig_block_start) + raw[eocd_off + 20:]
    recomputed_digest = compute_v2_content_digest([sec1, cd, eocd_patched])

    # Parse v2 pair
    pos = sig_block_start + 8
    end_pairs = cd_offset - 24
    found_v2 = False
    while pos < end_pairs:
        plen = struct.unpack('<Q', raw[pos:pos + 8])[0]
        pid = struct.unpack('<I', raw[pos + 8:pos + 12])[0]
        pval = raw[pos + 12:pos + 8 + plen]
        if pid == APK_SIGNATURE_SCHEME_V2_BLOCK_ID:
            found_v2 = True
            seq_len = struct.unpack('<I', pval[0:4])[0]
            signer_len = struct.unpack('<I', pval[4:8])[0]
            signer = pval[8:8 + signer_len]
            sd_len = struct.unpack('<I', signer[0:4])[0]
            sd = signer[4:4 + sd_len]
            sigs_len = struct.unpack('<I', signer[4 + sd_len:8 + sd_len])[0]
            sigs = signer[8 + sd_len:8 + sd_len + sigs_len]
            sig_item_len = struct.unpack('<I', sigs[0:4])[0]
            sig_alg = struct.unpack('<I', sigs[4:8])[0]
            sig_len = struct.unpack('<I', sigs[8:12])[0]
            sig_bytes = sigs[12:12 + sig_len]
            assert sig_alg == SIG_ALG_RSA_PKCS1_V15_SHA256

            # Check digest inside signed_data
            dseq_len = struct.unpack('<I', sd[0:4])[0]
            d_item_len = struct.unpack('<I', sd[4:8])[0]
            d_alg = struct.unpack('<I', sd[8:12])[0]
            d_len = struct.unpack('<I', sd[12:16])[0]
            embedded_digest = sd[16:16 + d_len]
            assert embedded_digest == recomputed_digest, "v2 digest mismatch!"

            # Verify RSA signature
            with tempfile.TemporaryDirectory() as td:
                sd_p = os.path.join(td, 'sd')
                sig_p = os.path.join(td, 'sig')
                pk_p = os.path.join(td, 'pk.pem')
                with open(sd_p, 'wb') as f:
                    f.write(sd)
                with open(sig_p, 'wb') as f:
                    f.write(sig_bytes)
                with open(pk_p, 'wb') as f:
                    f.write(pubkey_pem)
                subprocess.run(
                    [OPENSSL_BIN, "dgst", "-sha256", "-verify", pk_p, "-signature", sig_p, sd_p],
                    check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL
                )
        pos += 8 + plen

    assert found_v2, "v2 block not found in APK Signing Block"


def main():
    if not os.path.exists(DIST_DIR) or not os.path.exists(os.path.join(DIST_DIR, 'index.html')):
        print(f"[Error] dist folder not found at {DIST_DIR}. Run npm run build first.")
        sys.exit(1)

    if not os.path.exists(OUT_APK):
        print(f"[Error] Base APK not found at {OUT_APK}.")
        sys.exit(1)

    print("[1/6] Reading base native Android files from existing APK...")
    base_files = {}
    with zipfile.ZipFile(OUT_APK, 'r') as z:
        for info in z.infolist():
            fname = info.filename
            if not fname.startswith('assets/www/') and not fname.startswith('META-INF/'):
                base_files[fname] = z.read(fname)

    print(f"Retained {len(base_files)} native system files ({', '.join(sorted(base_files.keys()))})")

    if 'resources.arsc' in base_files:
        base_files['resources.arsc'] = patch_resources_arsc_app_name(base_files['resources.arsc'], 'TunnelApp')
        print("Patched resources.arsc app_name -> 'TunnelApp' (English)")

    # Refresh Android launcher icon (res/drawable/icon.png) from fresh public/ PNG
    for icon_candidate in (
        os.path.join(ROOT_DIR, 'public', 'pwa-192x192.png'),
        os.path.join(ROOT_DIR, 'public', 'apple-touch-icon.png'),
        os.path.join(ROOT_DIR, 'public', 'pwa-512x512.png'),
    ):
        if os.path.exists(icon_candidate):
            with open(icon_candidate, 'rb') as fp:
                base_files['res/drawable/icon.png'] = fp.read()
            print(f"Updated res/drawable/icon.png from {os.path.relpath(icon_candidate, ROOT_DIR)} ({len(base_files['res/drawable/icon.png'])} bytes)")
            break

    print("[2/6] Collecting fresh web assets from dist/...")
    all_entries_map = dict(base_files)
    dist_files_count = 0
    for root, dirs, files in os.walk(DIST_DIR):
        dirs[:] = [d for d in sorted(dirs) if d.lower() != 'downloads']
        rel_dir = os.path.relpath(root, DIST_DIR).replace('\\', '/')
        if rel_dir == 'assets/aistudio' or rel_dir.startswith('assets/aistudio/'):
            continue
        for f in sorted(files):
            if f.lower().endswith('.apk'):
                continue
            full_path = os.path.join(root, f)
            rel_path = os.path.relpath(full_path, DIST_DIR).replace('\\', '/')
            if rel_path.startswith('assets/aistudio/'):
                continue
            apk_path = f"assets/www/{rel_path}"
            with open(full_path, 'rb') as fp:
                all_entries_map[apk_path] = fp.read()
            dist_files_count += 1

    print(f"Added {dist_files_count} fresh distribution web files into assets/www/")

    print("[3/6] Computing v1 JAR Manifest (MANIFEST.MF & TUNNELAP.SF)...")
    entry_names = sorted(all_entries_map.keys())
    manifest_buf = bytearray()
    manifest_buf.extend(wrap_manifest_line("Manifest-Version: 1.0"))
    manifest_buf.extend(wrap_manifest_line("Created-By: 1.0 (Android)"))
    manifest_buf.extend(b'\r\n')

    entry_sections = {}
    for name in entry_names:
        digest_b64 = base64.b64encode(hashlib.sha256(all_entries_map[name]).digest()).decode('ascii')
        sec_bytes = (
            wrap_manifest_line(f"Name: {name}")
            + wrap_manifest_line(f"SHA-256-Digest: {digest_b64}")
            + b'\r\n'
        )
        entry_sections[name] = sec_bytes
        manifest_buf.extend(sec_bytes)

    manifest_bytes = bytes(manifest_buf)
    manifest_digest_b64 = base64.b64encode(hashlib.sha256(manifest_bytes).digest()).decode('ascii')

    sf_buf = bytearray()
    sf_buf.extend(wrap_manifest_line("Signature-Version: 1.0"))
    sf_buf.extend(wrap_manifest_line("Created-By: 1.0 (Android)"))
    sf_buf.extend(wrap_manifest_line(f"SHA-256-Digest-Manifest: {manifest_digest_b64}"))
    sf_buf.extend(wrap_manifest_line("X-Android-APK-Signed: 2"))
    sf_buf.extend(b'\r\n')

    for name in entry_names:
        sec_digest_b64 = base64.b64encode(hashlib.sha256(entry_sections[name]).digest()).decode('ascii')
        sf_buf.extend(wrap_manifest_line(f"Name: {name}"))
        sf_buf.extend(wrap_manifest_line(f"SHA-256-Digest: {sec_digest_b64}"))
        sf_buf.extend(b'\r\n')

    sf_bytes = bytes(sf_buf)

    print("[4/6] Generating v1 detached PKCS#7 block (META-INF/TUNNELAP.RSA)...")
    cert_der, pubkey_der, pubkey_pem = ensure_signing_identity()
    with tempfile.TemporaryDirectory() as td:
        sf_file = os.path.join(td, 'TUNNELAP.SF')
        rsa_file = os.path.join(td, 'TUNNELAP.RSA')
        with open(sf_file, 'wb') as f:
            f.write(sf_bytes)
        subprocess.run([
            OPENSSL_BIN, "cms", "-sign",
            "-in", sf_file,
            "-out", rsa_file,
            "-outform", "DER",
            "-signer", CERT_PEM,
            "-inkey", KEY_PEM,
            "-md", "sha256",
            "-binary",
            "-nosmimecap"
        ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        with open(rsa_file, 'rb') as f:
            rsa_bytes = f.read()

    # Order entries cleanly (stored files: resources.arsc, .so)
    zip_entries: list[tuple[str, bytes, int]] = [
        ("META-INF/MANIFEST.MF", manifest_bytes, 8),
        ("META-INF/TUNNELAP.SF", sf_bytes, 8),
        ("META-INF/TUNNELAP.RSA", rsa_bytes, 8),
    ]
    priority = ["AndroidManifest.xml", "resources.arsc", "classes.dex"]
    for p in priority:
        if p in all_entries_map:
            comp = 0 if p == "resources.arsc" else 8
            zip_entries.append((p, all_entries_map[p], comp))
    for name in entry_names:
        if name not in priority:
            comp = 0 if name.endswith('.so') else 8
            zip_entries.append((name, all_entries_map[name], comp))

    print("[5/6] Building zipaligned ZIP & APK Signature Scheme v2 Signing Block...")
    sec1, cd, eocd_pre_v2 = build_zip_parts(zip_entries)
    signing_block = sign_v2_block(sec1, cd, eocd_pre_v2, cert_der, pubkey_der)

    final_cd_offset = len(sec1) + len(signing_block)
    eocd_final = eocd_pre_v2[:16] + struct.pack('<I', final_cd_offset) + eocd_pre_v2[20:]

    temp_apk = OUT_APK + ".tmp"
    with open(temp_apk, 'wb') as fp:
        fp.write(sec1)
        fp.write(signing_block)
        fp.write(cd)
        fp.write(eocd_final)

    print("[6/6] Verifying v1 + v2 signatures & zipalign offsets...")
    verify_apk_self(temp_apk, pubkey_pem)

    shutil.move(temp_apk, OUT_APK)
    if os.path.exists(OLD_IDSIG):
        os.remove(OLD_IDSIG)

    os.makedirs(os.path.dirname(PUBLIC_APK), exist_ok=True)
    os.makedirs(os.path.dirname(DOWNLOADS_APK), exist_ok=True)
    shutil.copy2(OUT_APK, PUBLIC_APK)
    shutil.copy2(OUT_APK, DOWNLOADS_APK)

    apk_size_mb = os.path.getsize(OUT_APK) / (1024 * 1024)
    print("======================================================================")
    print("   [SUCCESS] Zipaligned & v1+v2 Signed ARMv8 APK Ready!")
    print(f"   Location: {OUT_APK}")
    print(f"   Public:   {PUBLIC_APK}")
    print(f"   Size:     {apk_size_mb:.2f} MB")
    print(f"   Assets:   {dist_files_count} web files | v1+v2 Verified OK")
    print("======================================================================")


if __name__ == '__main__':
    main()
