// Cockpit Maya support station: orient the 360° Whipple shield arc to intercept incoming micrometeoroids.
import { enterCockpitStation } from './cockpit-ascent.mjs';

export default {
  id: 'cockpit-maya',
  fileId: 'cockpit-maya',
  maxSeconds: 26,
  speed: 1.8,
  endHoldMs: 1000,
  async setup(p) {
    await enterCockpitStation(p, 'maya', 202606, 620);
  },
  async play(p) {
    await p.wait(250);
    const rect = await p.rect('#cs-maya-canvas');
    if (!rect) return;
    const cx = rect.x + rect.width / 2;
    const cy = rect.y + rect.height / 2;
    const aimR = rect.width * 0.34;

    await p.move({ x: cx, y: cy - aimR }, { ms: 220 });
    await p.down();
    try {
      for (;;) {
        const s = await p.eval(() => window.ASTRO_COCKPIT_STATIONS?.getStationState?.());
        if (!s || s.finished) break;
        const bolts = s.bolts || [];
        if (bolts.length) {
          // Prioritize active bolts (warn <= 0) closest to the craft, otherwise the earliest warning bolt.
          bolts.sort((a, b) => {
            const aLive = a.warn <= 0 ? 0 : 1;
            const bLive = b.warn <= 0 ? 0 : 1;
            if (aLive !== bLive) return aLive - bLive;
            return aLive === 0 ? a.dist - b.dist : a.warn - b.warn;
          });
          const target = bolts[0];
          const x = cx + Math.cos(target.angle) * aimR;
          const y = cy + Math.sin(target.angle) * aimR;
          await p.move({ x, y }, { ms: 65, steps: 2 });
        } else {
          await p.wait(40);
        }
      }
    } finally {
      await p.up();
    }
  },
};
