import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';

/** The face model's program is too large to commit: it is copied from node_modules into the build. */
function faceProgram(): Plugin {
  return {
    name: 'face-program',
    apply: 'build',
    generateBundle() {
      for (const f of ['vision_wasm_internal.js', 'vision_wasm_internal.wasm']) {
        this.emitFile({ type: 'asset', fileName: `mediapipe/${f}`, source: readFileSync(`node_modules/@mediapipe/tasks-vision/wasm/${f}`) });
      }
    },
  };
}

/**
 * The page may speak only to the place it came from. The library that reads a face tries to send its makers a log
 * of its use; this is what stops it. (Only in the built page: the development server needs its own socket.)
 */
function shut(): Plugin {
  const policy = "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' blob: data:; media-src 'self' blob: mediastream:; worker-src 'self' blob:; object-src 'none'; base-uri 'none'; form-action 'none'";
  return {
    name: 'shut',
    apply: 'build',
    transformIndexHtml: () => [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: policy }, injectTo: 'head-prepend' }],
  };
}

/** A service worker that keeps every file of the build, so that the page opens with no internet after the first time. */
function offline(): Plugin {
  return {
    name: 'offline',
    apply: 'build',
    generateBundle(_, bundle) {
      // The fonts also come as .woff for browsers that cannot run this page anyway.
      const files = ['./', 'manifest.webmanifest', 'icon.svg', ...Object.keys(bundle).filter((f) => !f.endsWith('.woff') && !f.startsWith('mediapipe/') && !f.includes('vite-browser-external'))];
      const version = createHash('sha256').update(files.join() + Object.values(bundle).map((b) => ('code' in b ? b.code : '')).join()).digest('hex').slice(0, 12);
      // The model and its program have a store of their own, named by what is in them: an update of the page does
      // not fetch 18 MB again.
      const big = createHash('sha256');
      for (const f of ['public/models/face_landmarker.task', 'node_modules/@mediapipe/tasks-vision/wasm/vision_wasm_internal.wasm']) big.update(readFileSync(f));
      const model = big.digest('hex').slice(0, 12);
      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source: `const CACHE = 'tana-${version}';
const MODEL = 'tana-model-${model}';
const FILES = ${JSON.stringify(files)};
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((all) => Promise.all(all.filter((k) => k.startsWith('tana-') && k !== CACHE && k !== MODEL).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  // The face model is large and fetched only when the camera is chosen; once fetched it is kept too.
  const big = /\\/(mediapipe|models)\\//.test(new URL(e.request.url).pathname);
  e.respondWith(caches.match(e.request, { ignoreSearch: true, ignoreVary: true }).then((hit) => hit ?? fetch(e.request).then((got) => {
    if (big && got.ok) { const copy = got.clone(); e.waitUntil(caches.open(MODEL).then((c) => c.put(e.request, copy))); }
    return got;
  })));
});
`,
      });
    },
  };
}

export default defineConfig({ base: './', build: { target: 'es2022' }, plugins: [shut(), faceProgram(), offline()] });
