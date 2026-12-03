// Cockpit Lucas support station: rotate conductor tiles 90° to route power from PWR to LIFE, NAV, and COMM.
import { enterCockpitStation } from './cockpit-ascent.mjs';

const rotMask = m => ((m << 1) | (m >> 3)) & 15;
const stepsToMatch = (cur, target) => {
  let m = cur;
  for (let k = 0; k < 4; k++) {
    if (m === target) return k;
    m = rotMask(m);
  }
  return 0;
};

export default {
  id: 'cockpit-lucas',
  fileId: 'cockpit-lucas',
  maxSeconds: 22,
  speed: 1.5,
  endHoldMs: 1100,
  async setup(p) {
    await enterCockpitStation(p, 'lucas', 202604, 620);
  },
  async play(p) {
    await p.wait(350);
    const st = await p.eval(() => window.ASTRO_COCKPIT_STATIONS?.getStationState?.());
    if (!st || st.seat !== 'lucas') return;

    for (let r = 0; r < st.rows; r++) {
      for (let c = 0; c < st.cols; c++) {
        if (st.fixed[r][c]) continue;
        const clicks = stepsToMatch(st.grid[r][c], st.solution[r][c]);
        if (!clicks) continue;
        const idx = r * st.cols + c + 1;
        const sel = `#cs-circuit .cs-cell:nth-child(${idx})`;
        for (let i = 0; i < clicks; i++) {
          const live = await p.eval(() => window.ASTRO_COCKPIT_STATIONS?.getStationState?.());
          if (!live || live.finished) return;
          await p.click(sel, { moveMs: i === 0 ? 220 : 40, holdMs: 65, after: 80 });
        }
      }
    }
    await p.until(() => window.ASTRO_COCKPIT_STATIONS?.getStationState?.()?.finished, { timeout: 3000 }).catch(() => {});
  },
};
