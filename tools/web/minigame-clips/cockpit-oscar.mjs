// Cockpit Oscar support station: track the moving Earth signal on the 2D polar DSN radar until 100% downlink.
import { enterCockpitStation } from './cockpit-ascent.mjs';

export default {
  id: 'cockpit-oscar',
  fileId: 'cockpit-oscar',
  maxSeconds: 26,
  speed: 1.8,
  endHoldMs: 1000,
  async setup(p) {
    await enterCockpitStation(p, 'oscar', 202605, 620);
  },
  async play(p) {
    await p.wait(300);
    const rect = await p.rect('#cs-oscar-canvas');
    if (!rect) return;
    const cx = rect.x + rect.width / 2;
    const cy = rect.y + rect.height / 2;
    const R = rect.width * 0.45;

    const first = await p.eval(() => window.ASTRO_COCKPIT_STATIONS?.getStationState?.());
    if (!first || first.finished) return;
    await p.move({ x: cx + first.tx * R, y: cy + first.ty * R }, { ms: 260 });
    await p.down();
    try {
      for (;;) {
        const s = await p.eval(() => window.ASTRO_COCKPIT_STATIONS?.getStationState?.());
        if (!s || s.finished || s.progress >= 1) break;
        await p.move({ x: cx + s.tx * R, y: cy + s.ty * R }, { ms: 45, steps: 2 });
      }
    } finally {
      await p.up();
    }
  },
};
