import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import fs from 'fs';
import path from 'path';
import { defineConfig } from 'vite';

function resolveAppVersion(): string {
  const envVer = process.env.APP_VERSION?.replace(/^v/i, '').trim();
  if (envVer && /^\d\.\d\.\d$/.test(envVer)) {
    return envVer;
  }
  try {
    const pkg = JSON.parse(fs.readFileSync(path.resolve(__dirname, 'package.json'), 'utf8'));
    const pkgVer = String(pkg.version || '').replace(/^v/i, '').trim();
    if (/^\d\.\d\.\d$/.test(pkgVer)) {
      return pkgVer;
    }
  } catch {
    // Fallback below
  }
  return '1.0.0';
}

export default defineConfig(() => {
  const appVersion = resolveAppVersion();

  return {
    base: './',
    define: {
      __APP_VERSION__: JSON.stringify(appVersion),
    },
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'inject-app-version-html',
        transformIndexHtml(html) {
          return html.replace(/\bv1\.0(?:\.0)?\b/g, `v${appVersion}`);
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    build: {
      chunkSizeWarningLimit: 2000,
      sourcemap: false,
    },
    server: {
      host: '0.0.0.0',
      port: 3000,
      strictPort: true,
      allowedHosts: true as const,
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
