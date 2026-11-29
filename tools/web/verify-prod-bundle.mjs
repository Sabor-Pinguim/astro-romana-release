// Verifies the exact production bundle published to `/` (GitHub Pages) and `astro-romana-vX.Y.Z-web.zip`
// without touching the working tree:
//   1. Copies the production file set into a temp directory and strips `web/dev.js` + its <script> tag.
//   2. Static checks (< 200 ms, pure Node): asserts `web/dev.js` is absent, `index.html` has no dev.js ref,
//      and every local <script src> / <link href> in `index.html` resolves inside the bundle.
//   3. Optional browser boot check (enabled unless --static-only): serves the bundle on localhost,
//      opens it in headless Chrome (preinstalled on CI runners) and fails on any HTTP >= 400, console error,
//      page exception, or exposed `window.ASTRO_DEV`.
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { connectCDP, delay, findBrowser, launchBrowser, startStaticServer } from './lib/browser.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const staticOnly = process.argv.includes('--static-only');

let failures = 0;
const ok = msg => console.log(`  ✔ ${msg}`);
const bad = msg => { failures++; console.log(`  ✘ ${msg}`); };

async function exists(p) {
  try { await fs.access(p); return true; } catch { return false; }
}

async function main() {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'astro-prod-bundle-'));
  let browser, server;
  try {
    console.log('Production bundle assembly');
    // Mirror site-artifact.yml / release.yml production copy
    for (const name of ['index.html', 'manifest.webmanifest', 'index.models.js']) {
      await fs.copyFile(path.join(ROOT, name), path.join(tmpDir, name));
    }
    const entries = await fs.readdir(ROOT);
    for (const name of entries) {
      if (/^index\.terrain\..+\.js$/.test(name)) {
        await fs.copyFile(path.join(ROOT, name), path.join(tmpDir, name));
      }
    }
    await fs.cp(path.join(ROOT, 'web'), path.join(tmpDir, 'web'), { recursive: true });
    await fs.cp(path.join(ROOT, 'assets'), path.join(tmpDir, 'assets'), { recursive: true });
    await fs.mkdir(path.join(tmpDir, 'multiplayer'), { recursive: true });
    await fs.cp(path.join(ROOT, 'multiplayer', 'client'), path.join(tmpDir, 'multiplayer', 'client'), { recursive: true });

    // Strip Dev Mode (identical to site-artifact.yml & release.yml)
    await fs.rm(path.join(tmpDir, 'web', 'dev.js'), { force: true });
    const htmlPath = path.join(tmpDir, 'index.html');
    const rawHtml = await fs.readFile(htmlPath, 'utf8');
    const prodHtml = rawHtml.replace(/\s*<script[^>]+src="web\/dev\.js"[^>]*><\/script>\s*/g, '\n');
    await fs.writeFile(htmlPath, prodHtml);

    console.log('Static bundle checks');
    if (await exists(path.join(tmpDir, 'web', 'dev.js'))) bad('web/dev.js still exists in production bundle');
    else ok('web/dev.js stripped from bundle');

    if (/web\/dev\.js/.test(prodHtml)) bad('index.html still references web/dev.js');
    else ok('index.html has no web/dev.js reference');

    // Verify all local script/stylesheet/icon paths referenced in index.html resolve inside the bundle
    const refs = [...prodHtml.matchAll(/\b(?:src|href)="([^"]+)"/g)]
      .map(m => m[1])
      .filter(u => u && !/^(https?:|data:|#|mailto:)/i.test(u));
    let missingRefs = 0;
    for (const ref of refs) {
      const clean = ref.split(/[?#]/)[0];
      if (!clean) continue;
      if (!(await exists(path.join(tmpDir, clean)))) {
        bad(`missing local asset referenced by index.html: ${clean}`);
        missingRefs++;
      }
    }
    if (!missingRefs) ok(`all ${refs.length} local asset references in index.html resolve`);

    if (!staticOnly) {
      console.log('Browser boot check');
      const exe = findBrowser();
      if (!exe) {
        bad('no Chromium/Edge binary found (pass --static-only to skip browser check)');
      } else {
        server = await startStaticServer(tmpDir);
        browser = await launchBrowser(exe, { width: 1280, height: 800 });
        const cdp = await connectCDP(browser.wsUrl);
        const consoleErrors = [];
        const pageErrors = [];
        const failedRequests = [];

        await cdp.send('Page.enable');
        await cdp.send('Runtime.enable');
        await cdp.send('Network.enable');

        cdp.on('Runtime.consoleAPICalled', ev => {
          if (ev.type === 'error') {
            consoleErrors.push(ev.args.map(a => a.value ?? a.description ?? '').join(' '));
          }
        });
        cdp.on('Runtime.exceptionThrown', ev => {
          pageErrors.push(ev.exceptionDetails?.text || 'Uncaught exception');
        });
        cdp.on('Network.responseReceived', ev => {
          if (ev.response.status >= 400 && ev.response.url.startsWith(server.url)) {
            failedRequests.push(`${ev.response.status} ${ev.response.url}`);
          }
        });

        await cdp.send('Page.navigate', { url: `${server.url}/index.html` });
        await delay(2200);

        const check = await cdp.send('Runtime.evaluate', {
          expression: `JSON.stringify({
            hasAstro: Boolean(window.ASTRO),
            hasDevGlobal: typeof window.ASTRO_DEV !== 'undefined',
            devBtnVisible: Boolean(document.querySelector('#dev-mode-btn') && getComputedStyle(document.querySelector('#dev-mode-btn')).display !== 'none'),
            menuActive: Boolean(document.querySelector('#menu.screen.active')),
          })`,
          returnByValue: true,
        });
        const state = JSON.parse(check.result.value);

        if (state.hasAstro && state.menuActive) ok('production game boots cleanly to menu');
        else bad(`unexpected boot state: ${JSON.stringify(state)}`);

        if (!state.hasDevGlobal && !state.devBtnVisible) ok('no Dev Mode runtime or button present');
        else bad(`Dev Mode leaked into production boot: ${JSON.stringify(state)}`);

        if (!failedRequests.length) ok('zero HTTP >= 400 responses on local assets');
        else failedRequests.forEach(r => bad(`failed request: ${r}`));

        if (!consoleErrors.length && !pageErrors.length) ok('zero console errors or page exceptions');
        else [...consoleErrors, ...pageErrors].forEach(e => bad(`runtime error: ${e}`));

        await cdp.close();
      }
    }
  } finally {
    if (browser) await browser.close().catch(() => {});
    if (server) await server.close().catch(() => {});
    await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
  }

  if (failures) {
    console.error(`\n✘ Production bundle verification failed with ${failures} error(s).`);
    process.exit(1);
  }
  console.log('\n✔ Production bundle verification passed.');
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
