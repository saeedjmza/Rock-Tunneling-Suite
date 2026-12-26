#!/usr/bin/env node
/**
 * version-utils.cjs
 * Single source of truth for TunnelApp release versioning.
 * Version format: MAJOR.MINOR.PATCH where each component is strictly 0..9.
 * Rollover rule: 1.0.0 -> 1.0.1 -> ... -> 1.0.9 -> 1.1.0 -> ... -> 1.9.9 -> 2.0.0
 */

const fs = require('fs');
const path = require('path');

const VERSION_REGEX = /^v?(\d)\.(\d)\.(\d)$/;

function parseVersion(input) {
  if (!input) return null;
  const match = VERSION_REGEX.exec(String(input).trim());
  if (!match) return null;
  return {
    major: Number(match[1]),
    minor: Number(match[2]),
    patch: Number(match[3]),
  };
}

function formatVersion(parts) {
  return `${parts.major}.${parts.minor}.${parts.patch}`;
}

function normalizeVersion(input, fallback = '1.0.0') {
  const parsed = parseVersion(input);
  return parsed ? formatVersion(parsed) : fallback;
}

function versionToAndroidCode(input) {
  const parsed = parseVersion(input);
  if (!parsed) return 100;
  return parsed.major * 100 + parsed.minor * 10 + parsed.patch;
}

function versionToAssemblyVersion(input) {
  const normalized = normalizeVersion(input);
  return `${normalized}.0`;
}

function bumpVersionBase10(input) {
  const parsed = parseVersion(input);
  if (!parsed) {
    throw new Error(`Invalid base-10 version format (expected X.Y.Z with 0-9 digits): "${input}"`);
  }
  let { major, minor, patch } = parsed;
  patch += 1;
  if (patch > 9) {
    patch = 0;
    minor += 1;
  }
  if (minor > 9) {
    minor = 0;
    major += 1;
  }
  if (major > 9) {
    throw new Error('Maximum supported base-10 version 9.9.9 has been reached.');
  }
  return formatVersion({ major, minor, patch });
}

function findHighestTagVersion(tags) {
  let highest = null;
  let highestCode = -1;
  for (const raw of tags) {
    const parsed = parseVersion(raw);
    if (!parsed) continue;
    const code = parsed.major * 100 + parsed.minor * 10 + parsed.patch;
    if (code > highestCode) {
      highestCode = code;
      highest = formatVersion(parsed);
    }
  }
  return highest;
}

function getAppVersion(rootDir = path.resolve(__dirname, '..')) {
  if (process.env.APP_VERSION) {
    const parsed = parseVersion(process.env.APP_VERSION);
    if (parsed) return formatVersion(parsed);
  }
  try {
    const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));
    if (pkg && pkg.version) {
      const parsed = parseVersion(pkg.version);
      if (parsed) return formatVersion(parsed);
    }
  } catch {
    // Fallback below
  }
  return '1.0.0';
}

function generateAssemblyInfoCs(version) {
  const norm = normalizeVersion(version);
  const asmVer = versionToAssemblyVersion(norm);
  return [
    'using System.Reflection;',
    'using System.Runtime.InteropServices;',
    '',
    '[assembly: AssemblyTitle("TunnelApp")]',
    '[assembly: AssemblyDescription("Empirical Rock Tunnel Classification & Design Suite")]',
    '[assembly: AssemblyConfiguration("Release")]',
    '[assembly: AssemblyCompany("Rock-Tunneling-Suite")]',
    '[assembly: AssemblyProduct("TunnelApp - Empirical Rock Tunnel Classification & Design")]',
    '[assembly: AssemblyCopyright("Copyright (c) Saeed Jamali Zavareh (Apache-2.0)")]',
    '[assembly: AssemblyTrademark("")]',
    '[assembly: AssemblyCulture("")]',
    '[assembly: ComVisible(false)]',
    `[assembly: AssemblyVersion("${asmVer}")]`,
    `[assembly: AssemblyFileVersion("${asmVer}")]`,
    `[assembly: AssemblyInformationalVersion("${norm}")]`,
    '',
  ].join('\n');
}

function writeAssemblyInfo(buildDir, version) {
  fs.mkdirSync(buildDir, { recursive: true });
  const target = path.join(buildDir, 'AssemblyInfo.cs');
  fs.writeFileSync(target, generateAssemblyInfoCs(version), 'utf8');
  return target;
}

function syncProjectVersionFiles(rootDir, version) {
  const norm = normalizeVersion(version);
  const pkgPath = path.join(rootDir, 'package.json');
  if (fs.existsSync(pkgPath)) {
    const pkgRaw = fs.readFileSync(pkgPath, 'utf8');
    const pkgUpdated = pkgRaw.replace(
      /("version"\s*:\s*")[^"]+(")/,
      `$1${norm}$2`
    );
    if (pkgUpdated !== pkgRaw) {
      fs.writeFileSync(pkgPath, pkgUpdated, 'utf8');
    }
  }

  const cffPath = path.join(rootDir, 'CITATION.cff');
  if (fs.existsSync(cffPath)) {
    const cffRaw = fs.readFileSync(cffPath, 'utf8');
    const cffUpdated = cffRaw.replace(
      /^(version:\s*")[^"]+(")/m,
      `$1${norm}$2`
    );
    if (cffUpdated !== cffRaw) {
      fs.writeFileSync(cffPath, cffUpdated, 'utf8');
    }
  }

  const asmPath = writeAssemblyInfo(path.join(rootDir, 'build'), norm);
  return {
    version: norm,
    tag: `v${norm}`,
    versionCode: versionToAndroidCode(norm),
    assemblyVersion: versionToAssemblyVersion(norm),
    assemblyInfoPath: asmPath,
  };
}

function runCli() {
  const args = process.argv.slice(2);
  const cmd = args[0];
  const rootDir = path.resolve(__dirname, '..');

  if (cmd === 'next') {
    const overrideArg = args.find((a) => a.startsWith('--override='));
    const overrideVal = overrideArg ? overrideArg.slice('--override='.length).trim() : '';
    const latestArg = args.find((a) => a.startsWith('--latest-tag='));
    const readStdin = args.includes('--tags-stdin');
    const asJson = args.includes('--json');

    let nextVer = '1.0.0';
    if (overrideVal) {
      const parsed = parseVersion(overrideVal);
      if (!parsed) {
        console.error(`Invalid version override "${overrideVal}". Expected X.Y.Z where each digit is 0-9 (e.g. 1.0.0, 1.1.0).`);
        process.exit(1);
      }
      nextVer = formatVersion(parsed);
    } else if (latestArg) {
      const tag = latestArg.slice('--latest-tag='.length).trim();
      const parsed = parseVersion(tag);
      nextVer = parsed ? bumpVersionBase10(formatVersion(parsed)) : '1.0.0';
    } else if (readStdin) {
      const raw = fs.readFileSync(0, 'utf8');
      const tags = raw.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
      const highest = findHighestTagVersion(tags);
      nextVer = highest ? bumpVersionBase10(highest) : '1.0.0';
    }

    const result = {
      version: nextVer,
      tag: `v${nextVer}`,
      versionCode: versionToAndroidCode(nextVer),
      assemblyVersion: versionToAssemblyVersion(nextVer),
    };

    if (asJson) {
      process.stdout.write(JSON.stringify(result) + '\n');
    } else {
      process.stdout.write(result.version + '\n');
    }
    return;
  }

  if (cmd === 'sync') {
    const verArg = args.find((a) => a.startsWith('--version='));
    const ver = verArg ? verArg.slice('--version='.length).trim() : getAppVersion(rootDir);
    const parsed = parseVersion(ver);
    if (!parsed) {
      console.error(`Invalid version "${ver}". Expected X.Y.Z where each digit is 0-9.`);
      process.exit(1);
    }
    const info = syncProjectVersionFiles(rootDir, formatVersion(parsed));
    console.log(
      `[Version Sync] v${info.version} | Android versionCode=${info.versionCode} | Windows AssemblyVersion=${info.assemblyVersion}`
    );
    return;
  }

  if (cmd === 'info') {
    const ver = getAppVersion(rootDir);
    process.stdout.write(
      JSON.stringify({
        version: ver,
        tag: `v${ver}`,
        versionCode: versionToAndroidCode(ver),
        assemblyVersion: versionToAssemblyVersion(ver),
      }) + '\n'
    );
    return;
  }

  console.error('Usage: node scripts/version-utils.cjs <next|sync|info> [options]');
  process.exit(1);
}

if (require.main === module) {
  runCli();
}

module.exports = {
  VERSION_REGEX,
  parseVersion,
  normalizeVersion,
  bumpVersionBase10,
  findHighestTagVersion,
  versionToAndroidCode,
  versionToAssemblyVersion,
  getAppVersion,
  generateAssemblyInfoCs,
  writeAssemblyInfo,
  syncProjectVersionFiles,
};
