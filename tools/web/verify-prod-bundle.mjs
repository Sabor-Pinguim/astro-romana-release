// Verifies the exact production bundle published to `/` (GitHub Pages) and `astro-romana-vX.Y.Z-web.zip`
// without touching the working tree:
//   1. Copies the production file set into a temp directory and strips `web/dev.js` + its <script> tag.
//   2. Static checks (< 200 ms, pure Node): asserts `web/dev.js` is absent, `index.html` has no dev.js ref,
//      and every local <script src> / <link href> in `index.html` resolves inside the bundle.
//   3. Browser boot + 21-minigame DOM mount check (enabled unless --static-only): serves the bundle on localhost,
//      opens it in headless Chrome/Edge and fails on any HTTP >= 400, console error, page exception,
//      exposed `window.ASTRO_DEV`, or minigame `mount()` failure.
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
  const profileDir = await fs.mkdtemp(path.join(os.tmpdir(), 'astro-prod-profile-'));
  let proc = null, server = null, cdp = null;
  try {
    console.log('Production bundle assembly');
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
      console.log('Browser boot & 21-minigame DOM mount check');
      const exe = findBrowser();
      if (!exe) {
        bad('no Chromium/Edge binary found (pass --static-only to skip browser check)');
      } else {
        const started = await startStaticServer(tmpDir);
        server = started.server;
        const baseUrl = started.baseUrl;
        const launched = await launchBrowser(exe, profileDir);
        proc = launched.proc;
        cdp = await connectCDP(launched.wsUrl);

        const { browserContextId } = await cdp.send('Target.createBrowserContext');
        const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank', browserContextId });
        const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });

        const consoleErrors = [];
        const pageErrors = [];
        const failedRequests = [];

        await cdp.send('Page.enable', {}, sessionId);
        await cdp.send('Runtime.enable', {}, sessionId);
        await cdp.send('Network.enable', {}, sessionId);

        cdp.on('Runtime.consoleAPICalled', ev => {
          if (ev.type === 'error') {
            consoleErrors.push(ev.args.map(a => a.value ?? a.description ?? '').join(' '));
          }
        });
        cdp.on('Runtime.exceptionThrown', ev => {
          pageErrors.push(ev.exceptionDetails?.exception?.description || ev.exceptionDetails?.text || 'Uncaught exception');
        });
        cdp.on('Network.responseReceived', ev => {
          if (ev.response.status >= 400 && ev.response.url.startsWith(baseUrl)) {
            failedRequests.push(`${ev.response.status} ${ev.response.url}`);
          }
        });

        await cdp.send('Page.navigate', { url: `${baseUrl}/index.html` }, sessionId);
        const deadline = Date.now() + 15000;
        while (Date.now() < deadline) {
          const ready = await cdp.send('Runtime.evaluate', {
            expression: 'Boolean(window.ASTRO && window.ASTRO_EXPERIMENTS && window.ASTRO_MINIGAMES)',
            returnByValue: true,
          }, sessionId);
          if (ready.result?.value) break;
          await delay(150);
        }

        const check = await cdp.send('Runtime.evaluate', {
          expression: `JSON.stringify({
            hasAstro: Boolean(window.ASTRO),
            hasDevGlobal: typeof window.ASTRO_DEV !== 'undefined',
            devBtnVisible: Boolean(document.querySelector('#dev-mode-btn') && getComputedStyle(document.querySelector('#dev-mode-btn')).display !== 'none'),
            menuActive: Boolean(document.querySelector('#menu.screen.active')),
          })`,
          returnByValue: true,
        }, sessionId);
        const state = JSON.parse(check.result.value);

        if (state.hasAstro && state.menuActive) ok('production game boots cleanly to menu');
        else bad(`unexpected boot state: ${JSON.stringify(state)}`);

        if (!state.hasDevGlobal && !state.devBtnVisible) ok('no Dev Mode runtime or button present');
        else bad(`Dev Mode leaked into production boot: ${JSON.stringify(state)}`);

        // Mount every registered minigame into a live DOM container to catch mount() / starGauge() runtime bugs.
        const mgCheck = await cdp.send('Runtime.evaluate', {
          expression: `(() => {
            const EXP = window.ASTRO_EXPERIMENTS, MG = window.ASTRO_MINIGAMES;
            if (!EXP || !MG) return JSON.stringify({ error: 'ASTRO_EXPERIMENTS or ASTRO_MINIGAMES missing' });
            const stage = document.createElement('div');
            stage.style.cssText = 'position:fixed;left:0;top:0;width:520px;height:600px;opacity:0;pointer-events:none';
            document.body.appendChild(stage);
            const failed = [];
            let mounted = 0;
            for (const e of EXP.list) {
              try {
                const ctrl = MG.open(e.id, { root: stage, seed: 42, level: 'normal', attempt: 1 });
                if (!stage.querySelector('.mg')) failed.push(e.id + ': no .mg rendered');
                ctrl.stop();
                mounted++;
              } catch (err) {
                failed.push(e.id + ': ' + (err?.message || String(err)));
              }
            }
            stage.remove();
            return JSON.stringify({ mounted, total: EXP.list.length, failed });
          })()`,
          returnByValue: true,
        }, sessionId);
        const mgRes = JSON.parse(mgCheck.result.value);
        if (mgRes.error) bad(mgRes.error);
        else if (mgRes.failed?.length) mgRes.failed.forEach(f => bad(`minigame mount failed: ${f}`));
        else ok(`all ${mgRes.mounted}/${mgRes.total} minigames mounted and stopped cleanly in DOM`);

        if (!failedRequests.length) ok('zero HTTP >= 400 responses on local assets');
        else failedRequests.forEach(r => bad(`failed request: ${r}`));

        if (!consoleErrors.length && !pageErrors.length) ok('zero console errors or page exceptions');
        else [...consoleErrors, ...pageErrors].forEach(e => bad(`runtime error: ${e}`));

        await cdp.send('Target.closeTarget', { targetId });
        await cdp.send('Target.disposeBrowserContext', { browserContextId });
      }
    }
  } finally {
    if (cdp) cdp.close();
    if (proc) proc.kill();
    if (server) server.close();
    await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
    await fs.rm(profileDir, { recursive: true, force: true }).catch(() => {});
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
