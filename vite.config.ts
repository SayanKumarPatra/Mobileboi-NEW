import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import {execSync} from 'child_process';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

const pkg = JSON.parse(fs.readFileSync(path.resolve(__dirname, 'package.json'), 'utf8')) as {
  version?: string;
};
const appVersion = typeof pkg.version === 'string' && pkg.version.trim() ? pkg.version.trim() : '0.0.0';

const buildDate = new Date();
const appBuildTime = buildDate.toISOString();
const pad2 = (n: number) => String(n).padStart(2, '0');
const fallbackBuildId = `${buildDate.getUTCFullYear()}${pad2(buildDate.getUTCMonth() + 1)}${pad2(buildDate.getUTCDate())}.${pad2(buildDate.getUTCHours())}${pad2(buildDate.getUTCMinutes())}`;

let appBuildId = fallbackBuildId;
let appAutoNotes: string[] = [];
try {
  const hash = execSync('git rev-parse --short HEAD', {
    stdio: ['ignore', 'pipe', 'ignore'],
    timeout: 1500,
  })
    .toString()
    .trim();
  if (hash) {
    appBuildId = `${hash}`;
  }
  const rawLog = execSync('git log -n 6 --no-merges --pretty=format:%s', {
    stdio: ['ignore', 'pipe', 'ignore'],
    timeout: 1500,
  })
    .toString()
    .trim();
  if (rawLog) {
    appAutoNotes = rawLog
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length >= 4 && line.length <= 160);
  }
} catch {
  // No .git directory available; use UTC build timestamp ID cleanly
}

export default defineConfig(() => {
  return {
    define: {
      __APP_VERSION__: JSON.stringify(appVersion),
      __APP_BUILD_TIME__: JSON.stringify(appBuildTime),
      __APP_BUILD_ID__: JSON.stringify(appBuildId),
      __APP_AUTO_NOTES__: JSON.stringify(appAutoNotes),
    },
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'prompt',
        includeAssets: ['favicon.ico', 'favicon.png', 'apple-touch-icon.png'],
        manifest: {
          id: '/',
          name: 'MOBILE BOI — মোবাইল বই',
          short_name: 'মোবাইল বই',
          description:
            'সম্পূর্ণ বিনামূল্যে আপনার পছন্দের বাংলা বই পড়ুন, ডাউনলোড করুন এবং নিজের ডিজিটাল লাইব্রেরি গড়ে তুলুন।',
          lang: 'bn',
          dir: 'ltr',
          theme_color: '#102447',
          background_color: '#102447',
          display: 'standalone',
          orientation: 'portrait-primary',
          start_url: '/',
          scope: '/',
          icons: [
            {
              src: '/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          cleanupOutdatedCaches: true,
          maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2}'],
          globIgnores: ['**/assets/aistudio/**', '**/storage/**'],
          navigateFallback: '/index.html',
          navigateFallbackDenylist: [/^\/api\//, /^\/\.well-known\//],
          runtimeCaching: [
            {
              urlPattern: ({url}) =>
                url.pathname.startsWith('/assets/aistudio/') &&
                /\.(webp|png|jpe?g|svg)$/i.test(url.pathname),
              handler: 'StaleWhileRevalidate',
              options: {
                cacheName: 'mb-static-media-v1',
                expiration: {
                  maxEntries: 40,
                  maxAgeSeconds: 60 * 60 * 24 * 30,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: ({url}) =>
                url.pathname === '/api/site-logo' ||
                url.pathname.startsWith('/api/banners/') ||
                /^\/api\/books\/[^/]+\/cover$/.test(url.pathname),
              handler: 'StaleWhileRevalidate',
              options: {
                cacheName: 'mb-public-covers-v1',
                expiration: {
                  maxEntries: 80,
                  maxAgeSeconds: 60 * 60 * 24 * 7,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: ({url}) =>
                url.pathname.startsWith('/api/') || url.pathname.startsWith('/.well-known/'),
              handler: 'NetworkOnly',
            },
            {
              urlPattern: /^https:\/\/.*(?:firebasedatabase\.app|firebaseio\.com)\/.*/i,
              handler: 'NetworkOnly',
            },
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-stylesheets',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-webfonts',
                expiration: {
                  maxEntries: 20,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: false,
        },
      }),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (!id.includes('node_modules')) return undefined;
            if (id.includes('pdfjs-dist') || id.includes('page-flip') || id.includes('pdf-lib')) {
              return 'vendor-pdf';
            }
            if (id.includes('firebase')) {
              return 'vendor-firebase';
            }
            if (id.includes('lucide-react')) {
              return 'vendor-icons';
            }
            if (
              id.includes('react-dom') ||
              id.includes('react-router') ||
              id.includes('/react/')
            ) {
              return 'vendor-react';
            }
            return undefined;
          },
        },
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
