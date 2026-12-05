# Changelog

All notable changes to **Astro Romana** (`astro-romana-v2`) are documented in this file.

Versioning rules (per [AGENTS.md](AGENTS.md#10-git-versionamento-e-changelog)):
- Every commit bumps the version (`MAJOR.MINOR.PATCH`):
  - **Patch (`X.Y.Z`):** small changes, bug fixes, tweaks, docs, chores (`1.3.0` → `1.3.1`).
  - **Minor (`X.Y.0`):** major/significant features; resets the patch to `0` (`1.3.1` → `1.4.0`).
  - **Major (`X.0.0`):** only when explicitly requested by the user/team.
- `npm run version:bump -- patch` (or `minor`) sets the new version in `package.json`, `package-lock.json` and `web/version.js` and opens its section here; `npm run version:check` checks they all agree.

---

## [1.18.2] - 2026-12-04

- Integrate main with the cockpit audio branch and keep mission equipment placement compatible with saved assemblies.

## [1.18.1] - 2026-12-03

### Fixed
- **Per-module mission equipment placement (`web/app.js`, `web/views.js`, `tools/web/mobile-audit.mjs`):** Tracked equipment per mission module (`rocket.habitatModules`, synced to `rocket.habitat`) so newly installed equipment is placed in the currently selected mission module instead of falling into lower modules, with per-module slot counters (`used / 4`) and index-aware module insertion/removal.
- **Mission module part validation (`web/app.js`, `tools/web/mobile-audit.mjs`):** Validated mission module installations against `HABITAT_PARTS` instead of `category === 'equipment'`, fixing the "Unknown part." error when installing `cabin-ared-exercise` or `cabin-storm-shelter`.

## [1.18.0] - 2026-12-03

### Added
- **In-game Support / Bug Report modal & SQLite persistence (`index.html`, `web/app.js`, `web/net.js`, `web/styles.css`, `web/locales/{en,pt,es}.js`, `multiplayer/db.mjs`, `multiplayer/server.mjs`, `multiplayer/admin/{index.html,admin.js}`, `multiplayer/test/mission.test.mjs` — room server `1.1.5`):** Added a small floating Support button opening a bug report form (Screen dropdown auto-populated from current screen, Bug Type dropdown, Title, Description) backed by a new SQLite `support_tickets` table, rate-limited `POST /api/support`, authenticated `/api/admin/support` CRUD endpoints, and a dedicated **Support** tab in the Server Admin panel.

### Changed
- **Power deficit direct jump & highlight (`web/app.js`, `web/styles.css`, `web/locales/{en,pt,es}.js`):** Updated the telemetry power deficit alert to instruct installing a solar array or generator in Mission Modules and jump directly to Mission Modules → Engineering while gently pulsing both power cards (`power-rosa-solar` and `power-mmrtg-kilopower`).
- **Hard-only upper-stage propulsion customization (`web/app.js`, `web/views.js`, `web/styles.css`, `web/locales/{en,pt,es}.js`, `tools/web/mobile-audit.mjs`):** Restricted editing/removing Stage 2 and adding extra propulsion stages (`+`) to Hard mode; on Easy and Normal, Stage 2 stays coupled automatically to Stage 1, zoom `↑`/`↓` arrows and keyboard `↑`/`↓` skip directly to the next editable module above/below, and clicking Stage 2 gently pulses Stage 1 (showing a short pairing toast after 2+ clicks).

## [1.17.6] - 2026-12-04
- Add music volume and SFX toggles in Settings, top-bar settings shortcut on the Menu, and settings shortcut on the Mars EVA HUD (releasing pointer lock).
- Add UI sound effects for rocket part attach/detach/errors, directional module navigation (silencing the zoom toggle), difficulty cards, forward/back navigation (including solo/multiplayer mode cards), and minigame taps, restarts, and star-scaled results.
- Remove music during all cutscenes and in the cockpit, adding dedicated cutscene SFX (countdown, tower arm, liftoff roar, splashdown, stage separation, RCS puffs, docking clamp, propellant pump hum, touchdown), sporadic cockpit avionics/valve effects, and smoother Mars landing audio fade-out as velocity drops to safe touchdown speed.
- Render compact single-line crew perk bars and omit the host note from the multiplayer room panel in the lobby.

## [1.17.5] - 2026-12-04
- Replace crew perk descriptions with concise EVA ability summaries across EN/PT/ES and style `.crew-bio-card` as a compact single-line bar.
- Invert the mission equipment counter label to `{{used}}/{{total}} Equipment` (`Equipamentos` / `Equipos`) and add audio/SFX/guide locale keys across EN/PT/ES.
- Respect per-module `habitatPlacement` when rendering 3D mission equipment mounts in `web/views.js`.

## [1.17.4] - 2026-12-04
- Increase stroke advance in the L-S2 rock drill minigame and re-record its guide clips across EN/PT/ES (keyboard and touch).
- Replace the H-O2 brake icon with localized `STOP`/`PARAR` text across EN/PT/ES.
- Add a square close (`×`) button flush with the top-right corner of the minigame guide popup.

## [1.17.3] - 2026-12-04
- Generate offline sidereal themes (`rad_prep_theme.wav`, `rad_flight_theme.wav`, `rad_void_theme.wav`) from MSL RAD data and cockpit ambience/EDL loops (`cockpit_airflow.wav`, `cockpit_breaker_alert.wav`, `cockpit_descent.wav`, `cockpit_retrofire.wav`, `cockpit_touchdown.wav`), updating `tools/audio/` and `docs/audio.md`.

### Additional fixes from main (2026-12-03)
- **Emote wheel custom geometric SVG icons (`web/emotes.js`, `web/emotes.css`):** Replaced all system emojis across basic emotes, role actions, and learned solo/duo poses with custom low-poly geometric SVG icons matching the game's visual identity.
- **Lobby crew selection & singleplayer flow (`index.html`, `web/app.js`, `web/locales/{en,pt,es}.js`):** Removed `#crew-bio-card` from step 05 to eliminate vertical scroll on crew selection, restored automatic progression from Singleplayer mode straight to mission difficulty, and removed trailing `→` arrows from the Singleplayer/Multiplayer buttons.
- **Minigame list scroll & H-S2 controls (`web/minigames.css`, `web/minigames/o-s1.css`, `web/minigames/h-s2.js`, `web/minigames/h-s2.css`):** Fixed `.mg-list` / `.os1-list` collapsing to a single visible item inside `fit-content` dialogs on landscape mobile, and removed the redundant directional pad / side controls column from Helena's precision landing minigame (`H-S2`).

## [1.17.2] - 2026-12-03
- Enumerate propulsion combinations with the gameplay telemetry calculation and record Normal and Hard outcomes, including regression cases for oversized upper stages.

## [1.17.1] - 2026-12-03
- Open the six-step Dr. Roman guide automatically on a solo player's first visit, advance on completed actions and wait for Done on Cabin bonuses.
- Float the guide beside highlighted controls or near a screen edge, preserve readable compact layouts and frame Dr. Roman's face and torso.
- Cover the starter combination and automatic guide in the browser audit.

## [1.17.0] - 2026-12-03
- Split assembly into Propulsion, Mission Modules and Cabin, with module capacity, equipment filters, crew bonuses and landing cargo accounting.
- Add numbered stage selectors, separate Sets and Fins tabs, saturated insertion controls, an active 3D module outline and a muted rocket minimap.
- Preview complete rocket performance, install the cheapest viable upper stage, preserve working custom stages and flag unsuitable sets.
- Increase the base budget to $300M, rebalance Raptor and RS-25, and require a working upper stage for Mars transfer on Normal and Hard.
- Start new players with Merlin 1D and Falcon 9, small fins, and RL10 and Centaur III.

## [1.16.3] - 2026-12-03
- Keep solo mode, difficulty, destination and landing-site selections on their current screens until Continue is pressed.
- Exercise the selection and confirmation flow in the browser audit.

## [1.16.2] - 2026-12-03
- Show each astronaut's role, quote and mission perk with faceted specialty badges.

## [1.16.1] - 2026-12-03
- Center the EVA departure confirmation and stack its actions on narrow screens.
- Wait for pointer lock to release before opening an EVA experiment and notify the room only after the dialog opens. Cover Lucas's EVA dialogs in the mission smoke test.
- Add a navigation beacon above the lander during EVA.

## [1.16.0] - 2026-12-03

### Added
- **Cooperative surface crew interactions & landing radiation nausea (`web/views.js`, `web/app.js`, `web/experiment-run.js`, `web/styles.css`, `index.html`, `web/locales/{en,pt,es}.js`):**
  - **Landing radiation exposure:** Without a radiation shelter aboard (`cabin-storm-shelter` / `hab-veggie-rad-astrorad`), 1 random crew member (2 on Hard) lands irradiated with 3D camera nausea sway/FOV pulse, green-yellow vignette, distorted minigame stage (capped at 2★), a pulsing 3D ground ring + floating `RAD` tag, and a highlighted `RAD` badge on the crew bar (respecting `prefers-reduced-motion`).
  - **Proximity crew skills (`E` / tap within 3.4 m, synced in multiplayer via `crew_skill`):**
    - **Maya (Med-Kit EVA):** Treats any irradiated teammate (and can self-apply if she lands irradiated), clearing nausea and restoring full star caps.
    - **Helena (EVA Thrusters, up to 2 teammates):** Boosts movement speed by +65% and jump by +25% with dynamic sprint FOV feedback (`EVA+` badge).
    - **Oscar (Equipment Amplifier, 1 teammate):** Lowers that teammate's minigame difficulty by 1 level (`Hard → Normal`, `Normal → Easy`) and unlocks a balanced 4th bonus star (`+15` pts, `AMP` badge).
    - **Lucas (Suit Recovery Module, 1 teammate):** Adds a random surface recovery experiment to the map (3D block, goal entry, compass marker, `MOD` badge) that replaces the team's lowest base experiment score without inflating the mission score cap.
- **Persistent rocket compass indicator (`web/views.js`, `web/styles.css`):** Upgraded the lander marker on the surface compass to a high-contrast geometric SVG rocket badge with live distance in meters, clamping to the left/right edges with directional arrows whenever the rocket is behind the player.

## [1.15.9] - 2026-12-03

### Added
- **Guide clips and autopilots for the 3 cockpit support minigames (`tools/web/minigame-clips/cockpit-{lucas,oscar,maya}.mjs`, `tools/web/minigame-clips/cockpit-ascent.mjs`, `web/minigame-guide.js`, `web/app.js`, `web/cockpit-stations.js`, `web/locales/{en,pt,es}.js`, `assets/minigames/{en,pt,es}/`):** Registered `cockpit-lucas`, `cockpit-oscar`, and `cockpit-maya` in the `?` tutorial guide (including multiplayer guests on support seats), added autopilot clip scripts, and recorded all 18 GIF clips across `en`/`pt`/`es` for both desktop and `--input touch`.

## [1.15.8] - 2026-12-03

### Added
- **Cockpit support minigames for Lucas, Oscar, and Maya (`web/cockpit-stations.js`, `web/flight.js`, `web/app.js`, `web/dev.js`, `web/styles.css`, `index.html`, `web/locales/{en,pt,es}.js`):** Whenever Helena flies a manual cockpit intervention, Lucas (`C-L1` · 3×3/4×4 power circuit routing with a physical 3D breaker cabinet + 3 red→green status LEDs on the right cabin bulkhead), Oscar (`C-O1` · 2D polar DSN antenna radar mirrored on his 3D seat monitor), and Maya (`C-M1` · 360° Whipple shield MMOD orientation mirrored on her 3D seat monitor) each play a seeded, 3-difficulty minigame with live 0–3★ rating, completion screen, cooperative `crew_assist` bonuses, and a new 3rd-monitor Crew Systems status display. All three are also listed in Dev Mode's Individual Minigames grid.
- **Mars `"spin"` easter egg (`web/app.js`, `web/views.js`, `web/orbit.js`, `web/flight.js`, `assets/audio/spin.mp3`):** Hovering Mars and typing `spin` plays `assets/audio/spin.mp3` (with a brief fade-out) and continuously accelerates Mars, Phobos, Deimos (self-spin + orbits), and every rotating 3D element across the game.

## [1.15.7] - 2026-12-02

### Changed
- **Retroactive stranded score migration (`multiplayer/db.mjs`, `multiplayer/test/mission.test.mjs` — room server `1.1.4`):** Added a one-time idempotent SQLite migration (`PRAGMA user_version = 1`) that recalculates previously recorded missions with stranded astronauts using the −25% team penalty (or `0` / `F` when all human players were stranded), without deleting entries or affecting clean missions.

## [1.15.6] - 2026-12-02

### Added
- **Leaderboard player-count filter (`multiplayer/db.mjs`, `multiplayer/server.mjs`, `index.html`, `web/net.js`, `web/app.js`, `web/locales/{en,pt,es}.js`, `multiplayer/admin/admin.js` — room server `1.1.3`):** Added `players=all|1|2|3|4` filtering across `/api/leaderboard`, `/api/admin/leaderboard`, the in-game Leaderboard screen (while keeping `All` as the overall view), and the admin Leaderboard tab (with difficulty/site/size filters and `Stranded` badges).

### Changed
- **Stranded crew scoring penalty (`multiplayer/mission.mjs`, `web/app.js`, `multiplayer/test/mission.test.mjs`):** Each stranded astronaut now zeroes their own score and applies a −25% penalty (`STRANDED_TEAM_PENALTY = 0.25`) to the remaining crew and shared bonuses while capping mission grade below `S+`; if every human player is left stranded on Mars, the mission scores `0` (`F`) so AI bots cannot carry an unrescued human onto the podium.

## [1.15.5] - 2026-12-02

### Changed
- **Faster responsive layout audit (`tools/web/mobile-audit.mjs`, `tools/web/lib/browser.mjs`):** Reused a single loaded page across all 6 viewports via in-place `Emulation.setDeviceMetricsOverride` (reducing full page + WebGL loads from 12 to 2), used `deviceScaleFactor: 1` and `prefers-reduced-motion: reduce` when not capturing screenshots, enabled static-server HTTP caching, trimmed fixed sleeps, and added an optional `--profile` timing flag.
- **Parallel CI E2E jobs (`.github/workflows/ci.yml`):** Split `e2e-smoke` and `responsive-audit` into independent parallel jobs converging on the `checks` gate.

## [1.15.4] - 2026-12-02

### Added
- **Admin room chat viewer & GM messaging (`multiplayer/rooms.mjs`, `multiplayer/server.mjs`, `multiplayer/admin/admin.{js,css}`, `web/chat.js`, `web/styles.css` — room server `1.1.2`):** Added `GET /api/admin/rooms/:code/chat` (silent inspection logged to admin audit) and `POST /api/admin/rooms/:code/chat` to send highlighted `GM` messages into active rooms, with `Chat (N)` viewer and `Send as GM` form in the Active Rooms tab and a `GM` badge in the in-game chat.
- **Room password visibility toggle (`index.html`, `web/app.js`, `web/styles.css`, `web/locales/{en,pt,es}.js`):** Added show/hide password toggle buttons on both room creation (`#mp-room-password`) and protected room join (`#room-pw-input`).

### Changed
- **Admin Anti-Cheat & Logs organization (`multiplayer/admin/admin.{js,css}`):** Replaced the flat events table with KPI summary cards, category/type/room/search filters, collapsible grouping (`By Room`, `By Type`, and paginated `Timeline`), quick room/IP filtering, one-click `Ban IP` prefill, and a collapsible searchable Admin Audit Log.

### Fixed
- **Stale room password draft (`web/app.js`):** Cleared `draftRoomPassword` when creating a room succeeds, leaving a room, or when the room closes so new rooms no longer pre-fill the previous room's password.

## [1.15.3] - 2026-12-02

### Security
- **Room server (`multiplayer/package.json`, `multiplayer/package-lock.json` — room server `1.1.1`):** Updated `ws` (`8.22.1` → `8.23.1`) to fix high-severity DoS advisory `GHSA-37g9-w4hg-h9qr` (`npm run test:security` now passes with 0 vulnerabilities).

## [1.15.2] - 2026-12-02

### Security
- **Dev dependencies (`package-lock.json`):** Updated transitive dev dependency `cross-spawn` (`7.0.6` → `7.1.2`) to resolve `npm audit` vulnerability.

## [1.15.1] - 2026-12-02

### Fixed
- **Multiplayer sync & authoritative mission (`web/app.js`):** Started `net.startMission(...)` at `startFlight` for normal multiplayer missions, reported AI bot experiment completions (`net.finishExperiment(..., { bot: true })`) in orbit and surface, and moved `#minigame-dialog` closing inside `applySurface`'s transition/seed-change guard so periodic `syncSurface` ticks no longer close active guest minigames.
- **GitHub Pages auto-merge race (`.github/workflows/site-artifact.yml`):** Added a wait step before checking out `main` when triggered by `workflow_run` on `dev`, ensuring `main` reflects the auto-merged PR before assembling the Pages artifact.

### Changed
- **Mobile Rocket Construction Wizard (`web/styles.css`, `docs/mobile-responsiveness.md`):** Redesigned `.wizard-dock` / `.chalkboard` for mobile portrait (compact side-by-side layout without chalk tray) and landscape (zero-scroll horizontal briefing strip with buttons always visible).
- **Local Admin Panel (`multiplayer/admin/index.html`, `multiplayer/admin/admin.css`, `multiplayer/admin/admin.js`):** Styled with Astro Romana's low-poly faceted visual identity (`Chakra Petch` + `Barlow`, chamfered slabs, slanted buttons), added `file://` in-memory storage fallback, URL normalization, and pre-populated `Production VM`.

## [1.15.0] - 2026-12-01

### Added
- **Authoritative multiplayer mission & anti-cheat (`multiplayer/mission.mjs`, `multiplayer/rooms.mjs`, `multiplayer/server.mjs` — room server `1.1.0`):** Moved mission lifecycle (`mission_start`, `exp_start`, `exp_finish`, `mission_finish`) and score calculation to the server with seat ownership, minimum experiment duration, restart star caps, pose bounds/speed checks, and SQLite `verified` flag.
- **Server-side chat & name moderation (`multiplayer/moderation.mjs`, `web/chat.js`, `web/net.js`, `web/locales/{en,pt,es}.js`):** Native `{ t: 'chat' }` channel with room history, cooldown/anti-flood, `***` word censoring (PT-BR/EN/ES with accent/leet normalization), and blocked profane/reserved player & room names.
- **Local-only multi-server Admin Panel (`multiplayer/admin/`, `/api/admin/*`, `multiplayer/db.mjs`, `multiplayer/deploy/Caddyfile.site`):** Authenticated admin dashboard (IP bans, custom filter words, room/peer kick & close, maintenance mode, security & audit logs, leaderboard moderation, server restart) restricted to `file://`/`localhost` and blocked on production Caddy (`/multiplayer/admin*` → 404).
- **EVA accidental-exit guard (`index.html`, `web/views.js`, `web/locales/{en,pt,es}.js`):** Added a 3-second cooldown on `#surface-board` upon entering Mars surface or closing any minigame, plus a confirmation modal (`#board-confirm-dialog`).

### Changed
- **Global leaderboard security (`multiplayer/server.mjs`, `web/app.js`):** Closed client `POST /api/leaderboard` (`403 server-managed`); solo missions now save exclusively to local `localStorage` while global rankings record only server-verified multiplayer missions.

## [1.14.0] - 2026-11-30

### Added
- **Mandatory Mars Service Mini-Habitat (`service-habitat-mars`):** Added the orbital service & mini-habitat module (`tools/modeling/parts/structures.mjs`, `tools/modeling/parts/specs.mjs`, `references/parts/structures/service-habitat/`, `docs/service-habitat.md`), landing mass limit (`maxLandingMassKg = 3800`), Apollo-style transposition & docking cutscene (`cabinDock`), and Mars orbital separation (`landingOrbiter`) so only `crew-cabin` descends for EDL.
- **Multiplayer duo emotes handshake (`web/emotes.js`, `web/emotes.css`, `web/locales/emotes.js`):** Added a 5 s invite/accept window with a clickable `.duo-invite` prompt and automatic duo pose learning from nearby players.

### Changed
- **Image compression minigame (`O-O2`, `web/minigames/o-o2.js`):** Enabled lossy compression on Easy, added real low-res pixelation preview for compressed tiles, higher target contrast, partial multi-tile outline, `-75%` fine-detail warning, tap-to-cycle interaction, and live `host.starGauge`.
- **Mobile minigames & lobby polish (`web/styles.css`, `web/minigames.css`, `web/minigames/core.js`, `web/minigames/*.css`):** Added zero-scroll 2-column landscape layouts, dynamic canvas aspect ratio, compact centered portrait dialogs, removed permanent unselected highlight on Play Mode cards, and enlarged crew previews on mobile landscape.
- **Cockpit seats & Mars arrival polish (`tools/modeling/parts/cockpit.mjs`, `web/flight.js`, `web/views.js`, `web/app.js`, `docs/audio.md`):** Increased rear seat spacing (`z: 0.62 → 0.67`), reduced cockpit camera `near` (`0.02`), restored the 5-step flight stepper (`Cabin docking`), added smooth Mars storm audio fade, and updated Mars arrival framing.

### Fixed
- **Multiplayer EVA transition & experiment box sync (`web/app.js`):** Included `run` in `surfaceSnapshot`, closed residual cockpit cutscenes/dialogs on landing, handled `state` arriving before `phase`, and prevented guests from getting stuck in the cockpit.
- **Orbital docking 3D fallback (`web/views.js`):** Released WebGL context when inactive, synced canvas size on unhide/reparent, and avoided permanently locking to 2D fallback.

## [1.13.7] - 2026-11-29

### Fixed
- **Cutscene stepper alignment (`web/minigames.css`):** Set `.cutscene-stepper` to 4 equal centered columns (`repeat(4, minmax(0, 1fr))`) so the 4 cutscene phases span cleanly across the top of the screen instead of leaving an empty 5th column on the right.

## [1.13.6] - 2026-11-29

### Fixed
- **Automatic GitHub Releases after auto-merge (`.github/workflows/release.yml`):** Added a `workflow_run` trigger on `Deploy site to GitHub Pages` (checking out `main` with `concurrency` guard and tag-existence check) so releases publish automatically even when `dev → main` is auto-merged by `GITHUB_TOKEN`.

## [1.13.5] - 2026-11-29

### Added
- **H-O2 radar roll brake & low-poly controls (`web/minigames/h-o2.js`, `web/minigames/h-o2.css`, `web/locales/experiments/h-o2.js`):** Added a center Brake button (`Space` / `↓` / `S`) that zeroes spin using exact proportional propellant, widened the green target tolerance per difficulty (`±10° / ±7° / ±4°`), added a synchronized 1.5 s intro blink for the green band and yellow antenna needle, inverted left/right controls to match visual rotation, and replaced button labels with faceted low-poly SVG icons (keeping localized `title` and `aria-label`).

### Changed
- **H-O1 aerobraking visual clarity & difficulty balance (`web/minigames/h-o1.js`, `web/locales/experiments/h-o1.js`):** Split the drag corridor into a green ideal braking band (`q >= 2★`) and an amber weak-braking band, removed the redundant horizontal heat×braking bar, added a blinking cue on the green band until the spacecraft enters it, and shifted difficulty tiers down so Easy is noticeably wider and gentler.
- **Guide preview clips (`assets/minigames/{en,pt,es}/{h-o1,h-o2,h-s1,l-o2,m-o3,o-o1}.gif`, `tools/web/minigame-clips/h-o2.mjs`):** Updated the `H-O2` autopilot for the inverted controls and Brake button, and re-recorded the 18 guide clips across `en`, `pt`, and `es`.

### Fixed
- **Live star gauges aligned with final star outcome (`web/minigames/core.js`, `web/minigames/{h-o1,h-o2,l-o2,l-s1,l-s2,m-s1,m-s6}.js`, `web/locales/{en,pt,es}.js`):** Added `MG.lib.starFills(score, thresholds, opts)` and updated `host.starGauge` (default `Result` / `Resultado` caption) so live star gauges track projected final stars combining primary score, secondary penalties, and restart cap.
- **Minigame responsiveness & visual polish (`web/minigames/{o-o1,l-o2,m-o3,h-s1}.{js,css}`, `web/locales/experiments/h-s1.js`):** Added `{ flex: true }` canvas sizing for `O-O1` and `M-O3` with uniform centered scaling in `O-O1`, enlarged the purple trend arrow in `L-O2`, added crisp borders to gas cards in `M-O3`, and removed the D-pad in `H-S1` to center a larger board below the order bar.
- **Dev Mode completion & slashed zero (`web/dev.js`, `index.html`, `web/minigames.css`, `web/app.js`):** Hid the duplicate Close button in `#dev-exp-dialog`, renamed `New seed / Replay` to `Restart` and hid it when the player already earned the maximum stars for that attempt, and added `.slashed-zero` styling on uppercase `0`-star buttons (`End with 0 stars`, `Skip mine (0 stars)`).

### Docs
- **Star gauge invariant (`AGENTS.md`, `docs/experiments-implementation.md`):** Documented the requirement that all current and future minigame star gauges must reflect the player's final star outcome.

## [1.13.4] - 2026-11-29

### Fixed
- **Cutscene timer pacing & background 3D render (`web/app.js`, `web/flight.js`):** Relaxed the cutscene clock clamp from `0.05s` to `0.5s` per frame so cutscenes keep real-time pacing at low FPS (including SwiftShader on CI) without slowing the stepper countdown, and paused the hidden 3D cockpit render loop while a fullscreen flight cutscene overlay is active.

## [1.13.3] - 2026-11-29

### Fixed
- **Smoke test cutscene timer assertion (`tools/web/mobile-audit.mjs`):** Replaced the fixed `1250ms` delay with `waitFor` polling (10s timeout) so the cutscene stepper countdown assertion handles slower software WebGL (SwiftShader) frame rates on CI without false negatives.

## [1.13.2] - 2026-11-29

### Fixed
- **CI headless Chrome startup (`tools/web/lib/browser.mjs`):** Added `--disable-dev-shm-usage`, muted DBus session lookups on CI (`DBUS_SESSION_BUS_ADDRESS=/dev/null`), increased the DevTools startup timeout to 45s on CI, and added an automatic cold-start retry to prevent flaky `e2e-smoke` timeouts on Linux runners.

## [1.13.1] - 2026-11-29

### Fixed
- **Production bundle & 21-minigame DOM test (`tools/web/verify-prod-bundle.mjs`):** Fixed `startStaticServer` / `launchBrowser` CDP integration, replaced fixed delay with readiness polling, and added a live DOM mount check across all 21 minigames to catch `mount()` / `starGauge()` runtime errors.

### Changed
- **Higher-signal CI tests (`tools/web/mobile-audit.mjs`, `.github/workflows/ci.yml`):** Added `--fail-on-errors` to fail CI on any JS/console error or horizontal overflow across all 6 viewports, added a cutscene stepper countdown assertion to `--smoke`, and gated heavy GLB/WAV/terrain validators to run only when `assets/` or generator tools change.

## [1.13.0] - 2026-11-29

### Added
- **Multi-layer parallel CI pipeline (`.github/workflows/ci.yml`, `package.json`):** Split CI into 5 parallel jobs (`static-and-experiments`, `assets-and-security`, `server-tests`, `e2e-smoke`, `prod-bundle-verify`) converging into the single `checks` gate, covering all 21 minigame generators/solvers (`test:experiments`), 3D/audio/terrain manifest validation (`test:assets`), production dependency auditing (`test:security`), responsive mobile audit (`web:audit:mobile`), and production bundle verification.
- **Production bundle verifier (`tools/web/verify-prod-bundle.mjs`):** Assembles the exact Dev-Mode-stripped production package in a temp directory, verifies `web/dev.js` removal and all 91 local asset references in `index.html`, and checks clean browser boot with zero HTTP ≥ 400 responses or console errors.
- **Native GitHub Auto-Merge with `hold` brake (`.github/workflows/promote-pr.yml`):** Automatically enables `gh pr merge --auto --merge` on the `dev → main` promotion PR unless the PR carries the `hold` label.
- **Dependency security & PR governance (`.github/dependabot.yml`, `.github/pull_request_template.md`):** Added weekly Dependabot security checks targeting `dev` (root npm, `multiplayer/` npm, and GitHub Actions) and a standard PR checklist template.

## [1.12.13] - 2026-11-29

### Changed
- **GitHub Actions checkout v5 (`.github/workflows/promote-pr.yml`, `.github/workflows/release.yml`):** Upgraded `actions/checkout` from `v4` to `v5` (matching `ci.yml` and `site-artifact.yml`) to eliminate the Node.js 20 deprecation warning.

## [1.12.12] - 2026-11-29

### Added
- **Automated `dev → main` PR workflow (`.github/workflows/promote-pr.yml`):** Automatically creates or updates a promotion Pull Request from `dev` to `main` on every push to `dev`, populated with the `CHANGELOG.md` entries and commit log since `main`.

## [1.12.11] - 2026-11-29

### Changed
- **Unified Orbital Docking step & Lucas breaker interaction (`index.html`, `web/app.js`, `web/locales/{en,pt,es}.js`):** Removed the duplicate Cabin Docking step from the flight and cutscene steppers (now `01 Liftoff & Max-Q → 02 Orbital docking → 03 Mars orbit → 04 Mars landing`), routed power-deficit emergencies into the unified Orbital Docking alert-and-control sequence, and added a Lucas breaker-reset action button (also usable by Lucas in multiplayer while Helena flies).

## [1.12.10] - 2026-11-29

### Fixed
- **Continuous orbital docking countdown (`web/app.js`):** Combined the `refuel` and `mars` arrival cutscenes into a single continuous countdown on step `03` (`Acoplagem Orbital`) instead of resetting and counting down twice.

## [1.12.9] - 2026-11-29

### Fixed
- **Cutscene stepper timer (`web/app.js`):** Updated the flight stepper countdown and progress bar every frame during active cutscenes (`earthTransfer`, `refuel`, `mars`, `landing`) using `cutscene.duration - cutscene.t` instead of leaving the timer frozen.

### Changed
- **Strip Dev Mode from production builds (`.github/workflows/site-artifact.yml`, `.github/workflows/release.yml`):** Removed `web/dev.js` and its `<script>` tag from the production `/` GitHub Pages deployment and the downloadable `astro-romana-vX.Y.Z-web.zip` release bundle while preserving Dev Mode in the `/dev/` preview.

## [1.12.8] - 2026-11-28

### Fixed
- **GitHub Pages deployment reliability (`.github/workflows/site-artifact.yml`):** Split `build` and `deploy` into separate jobs (`needs: build`) and set `cancel-in-progress: false` so the `github-pages` artifact is always fully committed before `actions/deploy-pages@v4` runs.

## [1.12.7] - 2026-11-28

### Changed
- **Professional GitHub Releases (`.github/workflows/release.yml`):** Upgraded the automated release workflow with a `[!NOTE]` quick-start callout, component version table (Game, Multiplayer Server, Three.js, Commit), collapsible commit log and `@contributors` list since the previous tag, `Full Changelog` comparison link, pre-release auto-detection, and attached downloadable `astro-romana-vX.Y.Z-web.zip` offline build + `SHA256SUMS.txt` checksums with human-readable asset labels.

## [1.12.6] - 2026-11-28

### Fixed
- **Release notes extraction (`.github/workflows/release.yml`):** Replaced the multiline regex with direct section slicing (and CRLF normalization) so GitHub Releases include the full `CHANGELOG.md` notes for each version instead of falling back to `"Release vX.Y.Z"`.

## [1.12.5] - 2026-11-28

### Added
- **Automated GitHub Releases (`.github/workflows/release.yml`):** Automatically creates a Git tag (`vX.Y.Z`) and GitHub Release with the corresponding `CHANGELOG.md` notes on every version bump pushed to `main` (and supports manual `workflow_dispatch`).

## [1.12.4] - 2026-11-28

### Fixed
- **Lobby mobile layout & crew seat button (`web/styles.css`, `web/locales/{en,pt,es}.js`):** Balanced astronaut figure heights across Singleplayer and Multiplayer cards in desktop and mobile landscape, filled vertical space on the mobile landscape crew selection screen, and restyled/repositioned the seat selection button ("Choose" / "Escolher" / "Elegir") to the bottom-left under the specialties in the game's amber button style.

## [1.12.3] - 2026-11-28

### Changed
- **Dev Mode back in the code, never shown on `main`:** instead of deleting it from `main` (1.11.6), `web/dev.js` shows it only on the `dev` preview (GitHub Pages under `/dev/`) and on local copies (`file://`, `localhost`). Every other place serves `main` (Pages at its root, the VM on any domain) and gets no button, dialogs, secret code or `?dev=1`, so `dev` can merge into `main` without bringing it back (`web/dev.js`, `index.html`, `docs/visual-identity.md`).

## [1.12.2] - 2026-11-28

### Fixed
- **Smoke test (`Earth ascent` timeout, red on `main` too):** the booster check started the flight with `previewOrbital('manual')`, which opens the step-2 docking emergency and waits for the player, so the Earth ascent never began. It now uses a preview with no emergency (`'ascent'`), which flies the ascent, refuelling and Mars arrival cutscenes it checks (`tools/web/mobile-audit.mjs`).

## [1.12.1] - 2026-11-28

### Fixed
- **Smoke test in CI (`#results.active after boarding` timeout):** the departure cutscene advanced by the frame-capped dt (0.1 s), so at the ~3 fps of software WebGL its 5.2 s stretched past the test's 20 s. It now follows the clock (capped at 0.5 s for a tab coming back): board to results takes ~6.6 s at 2.5 fps (`web/views.js`).

## [1.12.0] - 2026-11-28

### Added
- **Poses for astronauts and alien kittens:** 3 solo poses (`pose_reach` lunge, `pose_horns` horns hand, `pose_lean` laughing lean-back) and 3 duo poses (`duo_frame`, `duo_lean`, `duo_cross`, one clip per partner, `_a` and `_b`) on every avatar GLB (`tools/modeling/lib/poses.mjs`). Each strikes with an overshoot, holds while breathing and releases to rest. Where each partner stands comes from `DUO_LAYOUT` (in the manifest and the GLB extras).
- **Hand shapes as morph targets:** `PartSet.add(..., { morph })` and `m: { <target>: weight }` in clips (`tools/modeling/lib/shapes.mjs`, `animations.mjs`). The left glove has a `horns` shape (index and little finger up), used by `pose_horns`; no new mesh, 24 triangles.
- **Emotes in their own file:** `web/emotes.js` (wheel, poses, duos, kittens, multiplayer), `web/emotes.css` and `web/locales/emotes.js` (en/pt/es).
  - The alien kittens strike a random pose every 12–24 s and turn to the viewer; watching one (close, looking at them, boulder not in the way) teaches you that pose, saved in the browser. They pose back when you pose at them; the horns hand has little fingers.
  - Learned poses join the emote wheel, which grows to fit up to 11 slices on any screen. During a pose the chase camera swings to the front and comes back after.
  - Duo poses need another astronaut (player or AI) within 2.6 m: the partner slides to its spot and plays side b. In multiplayer the request rides on the poses (`duo`), and the screen that moves the partner answers it (`docs/multiplayer.md`).
- **Dynamic key hints (keyboard × touch):** `web/input-mode.js` follows the last input (finger or keys; `?input=touch|keys` locks it); texts with keys get a `<key>_touch` variant that `t()` uses on touch, and `<kbd>` hides itself (`web/i18n.js`, locales, `web/minigame-guide.js`). `npm run web:clips -- --input touch` records a touch take of the guide clips (not recorded yet: see the Pendências in `docs/mobile-responsiveness.md`).
- **Mars surface easter egg:** Two low-poly green alien kittens peeking from behind a larger colliding boulder far from the landing site (`web/views.js`), with an intermittent distant reflection glint on the front-top of the boulder, emote imitation on proximity + eye contact, two distinct placeholder audio files (`assets/audio/alien-cat-1.wav`, `assets/audio/alien-cat-2.wav`), and dynamic slower/deeper `mwehehe.MP3` countdown audio after greeting them.
- **Dev Mode EVA config dialog:** Added `#dev-eva-dialog` (`index.html`, `web/dev.js`) with remaining EVA time (defaulting to full duration), landing site, difficulty, and Mars Sky & Eclipses controls, plus EN/PT/ES i18n keys (`web/locales/{en,pt,es}.js`).

### Changed
- **Avatar GLBs:** the 9 pose clips are keyed densely only on entry and exit (`at` in `buildClip`) to stay under the 400 KB budget (≤ 397 KB).
- **Emote labels:** moved from `surface.emoteLabels` to `emotes.labels`; the emote wheel styles moved from `web/styles.css` to `web/emotes.css`.
- **Dev Mode UI:** Removed the intro subtitle, duplicate Mars Sky section from `#dev-dialog`, and `Shift+D` shortcut (`web/dev.js`); grouped game phases into expandable category cards and collapsed the 21 minigames into a closed-by-default accordion (`index.html`, `web/styles.css`).

### Fixed
- **Refuel cutscene:** the 3D ship docking with the tanker was hidden behind the 2D fallback art since the cutscene stepper was inserted between them (`+` selectors became `~`, `web/styles.css`).
- **Mars orbit experiments on short landscape screens:** the cockpit card shrank and its chamfer clipped the list, hiding the 4th experiment and the end button behind an empty scroll; the card no longer shrinks below its content, each experiment fits one row, and the cabin HUD tags stay on one line (`web/styles.css`, `web/minigames.css`).

## [1.11.10] - 2026-11-28

### Added
- **Rocket planner wizard:** Added `#wizard-check` live problem diagnostics in `index.html`, step 1 issue counting in `web/app.js`, and beginner-friendly `reasons` copy across `web/locales/{en,pt,es}.js` so players see what is failing and how to fix it.
- **Mars surface:** Added a low-poly 3D green alien cat easter egg peeking out from behind a boulder in `web/views.js` with interactive antenna/tail/head/hop animations.

### Changed
- **Styles & docs:** Updated `web/styles.css` and `docs/visual-identity.md`.

## [1.11.9] - 2026-11-28

### Fixed
- **Play mode cards (`web/app.js`, `web/styles.css`):** Removed initial selected highlight on Singleplayer until clicked, added permanent red/amber card borders, enlarged astronaut figures inside the mode visual box, and made the entire Singleplayer and Multiplayer cards clickable.
- **Difficulty screen responsiveness (`web/styles.css`):** Made difficulty cards and Nancy portraits scale responsively to fit without a vertical scrollbar and kept all 3 Nancy portraits visible on mobile portrait and landscape layouts.
- **Room name localization & wrapping (`web/app.js`, `web/styles.css`):** Translated default `"<name>'s Crew"` room names (`lobby.room.defaultName`) and removed narrow `max-width` truncation on room name tags so they no longer clip.

## [1.11.8] - 2026-11-28

### Added
- **Live star gauge in minigames:** Added `host.starGauge()` in `web/minigames/core.js` and `web/minigames.css` so stars drain right-to-left with a vertical cut as secondary criteria are spent (supporting 3 or 4 stars), wired into `h-o1`, `h-o2`, `l-o2`, `l-s1`, `l-s2`, `m-s1`, and `m-s6` with translations in `en`, `pt`, and `es`.
- **Fail-screen accidental click lock:** Disabled the retry and give-up buttons on the minigame fail screen for 1.5s (`web/minigames/core.js`) to prevent accidental clicks at the end of a run.

## [1.11.7] - 2026-11-28

### Fixed
- **Local fonts:** Remove the Google Fonts request from `tools/minigame-lab/index.html` so the minigame lab uses local fonts like the game.
- **Flight cutscenes & rocket continuity:** Pass the player's rocket assembly state across flight scenes, record first-stage separation, fix the opaque background covering the orbital refueling scene (`web/views.js`, `web/app.js`, `web/styles.css`, `docs/visual-identity.md`), and add an automated sequence check in `tools/web/mobile-audit.mjs`.

## [1.11.6] - 2026-11-28

### Changed
- **Official game:** Remove the Dev Mode button, dialogs and script from `main`; the `dev` preview retains developer tools.

## [1.11.5] - 2026-11-28

### Changed
- **Game fonts:** Serve Barlow and Chakra Petch WOFF2 files locally instead of requesting them from Google Fonts, with source records and SIL OFL license texts bundled in `web/fonts/`.

## [1.11.4] - 2026-11-28

### Fixed
- **CI workflow:** Remove a YAML-invalid colon from the lint step name so pushes to `main` and `dev` run checks and successful `dev` checks can trigger the Pages preview deploy.

## [1.11.3] - 2026-11-28

### Fixed
- **GitHub Pages preview:** Deploy after a successful `dev` CI run from the default branch, respecting the `github-pages` environment's main-only protection rule.

## [1.11.2] - 2026-11-28

### Added
- **GitHub Pages preview:** Publish one static site from `main` at the project root and `dev` at `/dev/` on pushes to either branch.

### Changed
- **CI:** Run checks on pushes to `dev` as well as `main`.

## [1.11.1] - 2026-11-28

### Changed
- **Rocket planner wizard:** Removed the left-side `#wizard-action` select button (`index.html`, `web/app.js`), automatically focused and highlighted each step's component on entry, and kept step 1 (`welcome`) zoomed out.
- **Flight & Mars cutscenes:** Assembled the player's actual rocket as a single continuous vehicle in `web/views.js`, stopped the Mars arrival camera outside the cabin exterior to avoid clipping into the hollow hull, and included the Earth departure (`earthTransfer`) staging scene.
- **Styles & docs:** Updated `web/styles.css` and `docs/visual-identity.md`.

### Fixed
- **Cockpit 3D model:** Eliminated pedestal Z-fighting in `tools/modeling/parts/cockpit.mjs` by seating the top plate cleanly above the column (`PED_Y - PED_TOP`), and rebuilt/bundled models (`assets/models/`, `index.models.js`).

## [1.11.0] - 2026-11-27

### Added
- First-time broken starter rocket (`brokenStarterRocket`) vs returning-player Mars-ready rocket (`readyStarterRocket`) persisted via `astro-romana-rocket-built` once a rocket is launched or completed in the wizard.
- Step-by-step failure diagnosis in Dr. Nancy Roman's wizard (`booster`, `staging`, `mars`, `bays`, `cabin`, `launch`), step health pips (`.has-issue`), fix-celebration pulse + Nancy wave/salute, and mobile catalog auto-switch on wizard action.

## [1.10.15] - 2026-11-27

### Added
- Host-only cockpit landing mode indicator (`AUTO LANDING` / `MANUAL LANDING` in EN/PT/ES) and dynamic resolution scaling (DRS) on Mars surface.

### Changed
- Optimize 3D performance across all scenes: cap DPR (`1.5` desktop / `1.25` mobile, `1.0` mobile background orbit), reduce Mars surface shadow map (`1024` desktop / `512` mobile), disable shadow casting on instanced rocks, and halve mobile rock count.
- Center the minigame guide popup on screen with a 3-second click-outside cooldown on auto-open and a smooth collapse animation into the `?` button.
- Restrict big cockpit warning banners (`#orbital-emergency`) and the cockpit guide popup to the host (and solo) only.

## [1.10.14] - 2026-11-27

### Fixed
- Let completed and failed minigame dialogs fit their content on mobile instead of forcing full viewport height.

## [1.10.13] - 2026-11-27

### Added
- Show a spacecraft transfer from liftoff to Earth orbital refuelling, with text in English, Portuguese, and Spanish.

### Changed
- Combine the trip to Mars, orbital arrival, and camera move into one continuous cutscene ending inside the cabin.
- Keep the cutscene loading safe when the 3D scene closes while Earth is still loading.

## [1.10.12] - 2026-11-27

### Fixed
- Keep multiplayer room details on one line above the host button and align it with the solo button.
- Align the room leave button with room details on the crew selection screen.

## [1.10.11] - 2026-11-27

### Fixed
- Hide the minigame stage when the completion card is shown on mobile so the completion dialog does not scroll (`web/minigames.css`).
- Fit the completion/failure dialog height to its content (`height: fit-content`) instead of stretching to full viewport height (`web/minigames.css`).
- Allow dismissing the minigame completion dialog by clicking its backdrop (`web/experiment-run.js`).

## [1.10.9] - 2026-11-27

### Fixed
- Center and neatly group the H-S2 Precision Landing directional pad and primary action button on mobile portrait and landscape viewports (`web/minigames/h-s2.css`).

## [1.10.8] - 2026-11-26

### Fixed
- Prevent 3D canvases from turning white due to WebGL context limit eviction by lazily creating and disposing temporary/off-screen renderers (`web/views.js`, `web/flight.js`, `web/launch.js`), disposing `PMREMGenerator` in `makeView()`, and handling `webglcontextlost` across 3D views.

## [1.10.7] - 2026-11-26

### Changed
- Update the menu subtitle to "NASA Space Apps - Space Mission Design Game" in English, Portuguese, and Spanish.

## [1.10.6] - 2026-11-26

### Fixed
- Pause host cockpit, Mars-orbit, and surface timers/bots while the host WebSocket is disconnected.
- Rename `web/locales/experiments/_common.js` to `common.js` and add `.nojekyll` so GitHub Pages does not 404 it and leak raw `experiments.orbit.*` keys.
- Localize the `host-offline` room error message in English, Portuguese, and Spanish.

## [1.10.5] - 2026-11-26

### Added
- Mobile landscape preference: set `manifest.webmanifest` `"orientation": "landscape"`, request fullscreen + `'landscape'` orientation lock on mobile Play/fullscreen tap, and show a localized dismissible `#rotate-overlay` prompt on portrait touch screens (EN/PT/ES).

### Changed
- Browser default language: support both `-` and `_` locale tags in `detectBrowserLang()`, avoid persisting `language` in `localStorage` unless explicitly chosen by the player, and restore the browser default on settings reset.

## [1.10.4] - 2026-11-26

### Added
- "How to solve" clips recorded from the real game: every one of the 21 experiments and the 4 cockpit stages played the right way (3 stars, or a clean docking and landing), as looping GIFs in English, Portuguese and Spanish (`assets/minigames/{en,pt,es}/`, 75 clips, ~18 MB). The guide shows the clip in the player's language (English when one is missing) at its own aspect ratio in a wider popup; with reduced motion it waits on its first frame behind a ▶ button. They replace the generic SVG animation per mechanic, which stays as the fallback.
- `npm run web:clips` (`tools/web/minigame-clips.mjs`) records them: it opens each experiment in the minigame lab (the cockpit stages in `index.html`) in headless Edge/Chrome, runs its autopilot (`tools/web/minigame-clips/<id>.mjs`, one per clip, playing through real browser input with a visible cursor and key caps and reading the seeded layout to make the right moves) and encodes the GIF with a dependency-free encoder (`tools/web/lib/gif.mjs`). `--only <id>`, `--lang pt`, `--sheet <dir>` for contact sheets.
- Mars sky on the surface, from real ephemerides (`web/mars-sky.js`): the Sun from the NASA GISS Mars24 algorithm (Allison & McEwen 2000), Phobos and Deimos from the JPL satellite elements (Jacobson 2010) with their real phases, the IAU Mars rotation, solar transits and lunar eclipses of both moons, a day → blue Martian twilight → night cycle with a sidereal starfield, a headlamp and a lander beacon at night, and the local Mars time (LMST, sol) on the surface HUD with an eclipse badge. Dev Mode gains sky controls (real UTC, dawn, noon, blue sunset, night, the next Phobos eclipses, speed).
- The 3D solar system moves the planets on real 3D Keplerian ellipses (JPL SSD J2000.0 elements at the current UTC, compressed radial scale), with the main asteroid belt and a Hohmann-style transfer arc from Earth's real position to Mars's orbit.
- New sources in `references/README.md`: Mars24, the JPL satellite elements, the IAU WGCCRE report and the J2000.0 planetary elements.

### Fixed
- Cockpit: the EDL parachute button now matters. Once out, the parachute damps the gusts of the landing burn (×0.7 deployed by the crew with Terrain Relative Navigation or LOFTID, ×0.85 by the crew without them, ×0.92 by the automatic trigger); before, its stability bonus was overwritten on the next tick.
- Cockpit: the orbital docking card's alignment and approach countdown update during the approach instead of staying at their first values.
- Cockpit: on phones the header and the active stage label stay on one line, so the panel no longer jumps 20 px when the stage changes (the long stage-1 title pushed the audio button to a second row).
- Cockpit: the cabin docking guide describes the stage as it is (centre the port, hold Close In, brake; Lucas resets a tripped breaker), in the three languages; the booster separates on its own.
- M-O1 and M-S5: the shutter and the Shelter buttons stay in place while the result chips change (the chip numbers have a fixed width).
- O-S2: the first frame keeps the intro text instead of "Lock lost". M-S3: the hour ticks read 07:00, not 06:59. M-S6: no LED button stays enabled after the run ends.
- Removed a stale comment saying the landing controls are mirrored (they never were).

### Changed
- Merged `origin/main` orbital docking, Mars arrival cutscene, and Dev Mode updates (`1.10.3`) with the live Mars sky, Keplerian orbits, and minigame clips.
- `tools/web/lib/browser.mjs`: the headless browser, static server and DevTools client shared by the page audit, the smoke test and the clip recorder. The minigame lab also loads the Spanish texts.
- README, AGENTS.md, `assets/minigames/README.md` and the visual identity describe the clips and when to re-record them.

## [1.10.3] - 2026-11-26

### Changed
- Integrate the upstream audit fixes and centralized version label with the orbital flight and Dev Mode updates.

## [1.10.2] - 2026-11-26

### Added
- Add Dev Mode shortcuts for automatic docking, the manual emergency sequence, the six-direction controls, the live exterior view, and Mars arrival.

## [1.10.1] - 2026-11-26

### Changed
- Describe the three difficulty cards by player experience level in English, Portuguese, and Spanish.

## [1.10.0] - 2026-11-26

### Added
- Add full-screen orbital docking and refuelling with the assembled rocket, a cryogenic tanker and Earth below.
- Add localized docking telemetry and source references for docking and orbital propellant transfer.

### Changed
- Show the exterior approach before automatic capture or a construction-triggered pilot intervention.
- Limit cockpit flight to one manual intervention. Helena sees a triangular warning and enters the cockpit while the rest of the crew watches her live motion from outside.
- Show soft and hard capture, propellant transfer into the receiving stage and departure from the tanker.
- Show a 15-second arrival at Mars with Phobos and Deimos, and automate landing when no manual intervention is required.

### Fixed
- Resolve splashdown aborts before orbital minigames and refuelling.

## [1.9.21] - 2026-11-26

### Changed
- Connect rocket assembly labels to the corresponding stages with leader lines.

## [1.9.20] - 2026-11-26

Technical debt from `AUDITORIA.md` (revision 2 marks what each finding's status is now).

### Fixed
- Room server 1.0.3 (the VM restarts it once no room is open): one client can no longer crash it.
  - Messages nested deeper than `MAX_JSON_DEPTH` (32) and message types such as `__proto__` or `constructor` get `bad-message`. A message that still makes the server fail closes only its own socket (NET-01, NET-02).
  - Rooms keep their cached `state` and poses as JSON text within `MAX_ROOM_STATE_BYTES` (128 KiB; over it, `too-large`). Broadcasts are serialized once, and a socket with more than 1 MiB unsent is dropped (NET-03).
  - Per-IP limits on connections (32), open rooms (8) and rooms created per minute (12), plus 2,500 connections in total. Behind Caddy the client IP comes from `X-Forwarded-For` (`TRUSTED_PROXIES`), and the leaderboard POST limit now uses it too; before, every player behind Caddy shared 127.0.0.1 (NET-04).
- `npm run web:sites` works again: it imported `readRegion`, which no longer exists; the regenerated site photos are byte-identical (MOD-01).
- The MMRTG / Kilopower part's 900 W is labelled `game-balance ⚠` instead of real: a real MMRTG gives ~110 W continuous and its batteries cover ~900 W peaks (MOD-02).
- The surface Geiger counter plays the generated `geiger_click_*.wav` files at a rate that follows the dose (random exponential intervals, random click) instead of synthesizing a square wave live (PIPE-01).
- The solar storm timing in the README, `docs/audio.md` and the RAD dataset notes: the last normal reading is 05:05 UTC, about 70 minutes before the 06:15 UTC peak, not 53 minutes; the ~79× rise stands (PIPE-02).
- 18 locals named `t` that hid the i18n helper `t()` (the bug behind GAME-01, SURF-01 and FLT-01) renamed in `web/app.js`, `web/views.js`, `web/launch.js` and `web/minigames/core.js`.

### Added
- Show installed mission bonuses on the launch review and award a fourth experiment star with telecom equipment.
- `npm run lint`: ESLint 10 with bug rules only (undefined names, use before define in the same scope, duplicates, unreachable code) and `astro/no-shadow-t`, which flags a `t` that hides the i18n helper.
- `npm run check:imports`: every relative import in the `.mjs` tools resolves to a file that exports the names asked for.
- `npm run web:smoke`: a mission end to end in headless Chrome/Edge with reduced motion (menu, lobby, planner, launch pad, cockpit, surface with the player's experiments done, boarding, results); fails on any exception, `console.error` or step that never happens. The mobile audit now also reports `console.error`.
- `npm run check` (lint, imports, versions, translations) and a GitHub Actions workflow (`.github/workflows/ci.yml`) that runs it, the room server tests and the smoke test on every push and pull request (REPO-01).

### Changed
- The game version lives only in `package.json`, `package-lock.json` and the new `web/version.js`, which fills the menu label. It is no longer in `index.html` or the locales, where every pair of parallel commits collided.
- README brought up to date with the game:
  - Gameplay: the 21 experiments and the draw of 8 per mission (orbit and ground per crew member), the Mars orbit window, the solar storm and shelter, star scoring and the difficulty multiplier, the leaderboards and the AI crewmates.
  - Facts corrected: the builder offers 46 of the 55 modelled parts; the Δv targets are game values; the Earth model is not shown yet; the cockpit roles of Oscar and Maya; the interface beeps are still synthesized live.
  - Setup: what still needs the internet (three.js, i18next, Google Fonts, the room server), the languages and settings, the scripts load as classic scripts, the missing `web/` files, the team play features, Node 20.19/22.13, the new check commands and CI, and the repository's rule and history files.
  - Credits: i18next, ESLint and the AI coding assistants the team used (Claude Code, OpenAI Codex, Google Antigravity).

## [1.9.19] - 2026-11-25

### Added
- Color-coded geometric SVG impact icons on each rocket part card (cyan bolt for Minigames, amber star for Score, green gear for Engineering/Flight; dual icons on parts affecting both Minigames and Score) with a compact legend above the parts list in EN/PT/ES.

### Changed
- Simplified Dr. Nancy Roman's rocket-building wizard by removing the formula bar, duplicate status pill, and redundant Skip button, and tightening step descriptions.
- Kept Easy mode rocket building free of engineering warnings (only budget/cost remains as a constraint).
- Rewrote rocket part role descriptions in EN/PT/ES to state each part's actual gameplay impact (liftoff gusts, 3★ experiment cap, solar storm shelter, cockpit control, landing stability, power reliability, and science score bonus).

## [1.9.18] - 2026-11-25

### Fixed
- Paused experiment minigame and cockpit flight stage timers (and minigame keyboard actions) while the "How to solve" tutorial popup is open, resuming once the player closes it.

## [1.9.17] - 2026-11-25

### Changed
- Added ornate faceted gold, silver, and bronze borders, left ribbons, and hexagonal rank medallions to the top 3 cards in both Top Missions and Top Astronauts leaderboards.

### Fixed
- Stopped the Play Mode buttons ("Play solo" and "Play multiplayer") from stretching on mobile: the illustration now takes the flexible row and the buttons keep a fixed height (36 px in landscape, 40 px in portrait). Also raised the cockpit direction pad buttons and the lobby planet pins to the 32 px touch minimum in landscape (`web/styles.css`).
- Fitted all 21 experiment minigames in `#minigame-dialog` and `#dev-exp-dialog` on phones without scrolling the dialog, in portrait and landscape (checked at 390×844, 667×375 and 844×390):
  - a compact header with the title on the left and the "i" and "?" buttons on the right (`index.html`);
  - canvases that cap their height to the screen (`web/minigames/core.js`);
  - a dialog locked to the screen height where only the choice lists scroll (`web/minigames.css`, `m-s4.css`, `o-s1.css`);
  - side-by-side or compact landscape layouts for H-S1, M-S1, O-O2, O-S2, M-S6, M-O3 and M-S5, keeping the H-O2 grid.

## [1.9.16] - 2026-11-25

### Changed
- Changed the menu "Contact us" chip from a `mailto:` link to a button that only copies `sabor.pinguim@proton.me` to the clipboard.
- Kept Dr. Nancy Roman's Saturn V breakup notice unskippable for the first 2 seconds before allowing outside-click dismissal.

## [1.9.15] - 2026-11-25

### Added
- "How to solve" guide for all 21 science experiments and the 4 cockpit flight stages (`web/minigame-guide.js`): a chamfered popup that opens once per minigame (remembered in `localStorage`) and reopens from a new "?" button next to the experiment "i" button and in the cockpit HUD, without pausing the game. It shows the goal, a tip for the mechanic (keep, timing, aim, choice, pattern, route or piloting) and an animated faceted SVG demo, which stops with reduced motion.
- Optional walkthrough clips: a `assets/minigames/<id>.gif` or `.webp` replaces the SVG demo when present; `assets/minigames/README.md` lists the 25 file names.
- Guide texts in English, Portuguese and Spanish.

## [1.9.14] - 2026-11-25

### Added
- Room server 1.0.2: `POST /api/admin/restart` closes every room and restarts the server (systemd brings it back with the code the VM has pulled). It needs `Authorization: Bearer <ADMIN_TOKEN>`; without a token of 32+ characters the endpoint does not exist, the token is compared in constant time and never logged, and 10 wrong tokens in a minute block every attempt until the minute ends.
- `npm run server:status` (the VM's game and room server versions next to this checkout's, uptime, rooms and players online) and `npm run server:restart` (asks before closing rooms with players; `-- --yes` skips it), in `tools/server-admin.mjs`. They read `ASTRO_ADMIN_TOKEN` (and optionally `ASTRO_SERVER_URL`) from a local `.env`; `.env.example` shows the format and `.gitignore` keeps `.env` out of Git.

### Changed
- `multiplayer/deploy/setup-v2.sh` creates a random admin token once in `/etc/astro-romana-v2/admin.env` (root only), passes it to the room server and prints it on that run for the local `.env`. Run it once on the VM after this version: it restarts the room server. The auto-updater also restarts it for 1.0.2 once no room is open.
- Documented the admin restart in `multiplayer/README.md` and the new commands in `AGENTS.md`.

## [1.9.13] - 2026-11-25

### Added
- Added a menu easter egg: clicking the Play button 10+ times breaks the display Saturn V into falling pieces, glides a new rocket smoothly back in, and shows a full-body 3D Dr. Nancy Roman notice (dismissed on outside click or after 7 seconds).

## [1.9.12] - 2026-11-25

### Changed
- Grouped the Settings screen into separate chamfered responsibility cards (Interface & display, Language & units, Gameplay & assistance) above the collapsed Advanced options disclosure.

## [1.9.11] - 2026-11-25

### Changed
- Highlighted the H-O2 "Roll for the radar" side thruster buttons with faceted solar amber (Pulse) and amethyst/violet (Tap) fills for stronger contrast against the dark background.

## [1.9.10] - 2026-11-25

### Fixed
- Block browser context menus on cockpit minigame controls during touch input.
- Load shared minigame labels from the main locale packs so restart and failure messages remain translated.

## [1.9.9] - 2026-11-25

### Changed
- Use square cockpit directional buttons with centered arrows and even spacing across screen sizes.

## [1.9.8] - 2026-11-25

### Fixed
- Prevent page scrolling in rocket assembly and keep the launch review within the viewport, with pagination when needed.

### Changed
- Show launch risks as individual shortcuts to the relevant parts or stage controls. Briefly highlight the destination using the guide's amber outline.

## [1.9.7] - 2026-11-25

### Changed
- Group leaderboard source, ranking view, and mission filters visually, and remove room codes from result rows.
- Load rankings on entry or refresh and reuse the response when switching filters. Older room servers load each requested filter once until the next refresh.
- Bump the room server to 1.0.1 to serve both rankings and all filter combinations in a single response.

## [1.9.6] - 2026-11-25

### Changed
- Place settings at the right edge of headers and retain Nancy's desktop guide appearance on mobile.
- Position the mobile planner chat between the stage labels and module totals.
- Expand cockpit minigame controls to use the available landscape height.
- Place radar roll controls beside the game and compact completion facts for short landscape screens.

## [1.9.5] - 2026-11-25

### Changed
- Require leaving the multiplayer room before returning to the main menu, including room entry and reconnection flows.
- Show ordered character-colored borders on rocket modules viewed by room members, with a mustard highlight for Lucas.
- Guarantee a surface experiment for every crew member and protect that minimum from budget cuts.
- Keep real-fact completion cards open for seven seconds or until dismissed with the close button.
- Fill the mobile landscape cockpit viewport, reposition rocket navigation arrows, and raise the planner chat above module totals.
- Give the chat button a solid light-purple background.

## [1.9.4] - 2026-11-25

### Added
- The v2 VM updates itself: `setup-v2.sh` installs `astro-update-v2.timer`, which runs `multiplayer/deploy/auto-update.sh` every minute. It pulls `main` (the game's files are live at once) and restarts the room server when its version changes, once no room is open (60 minutes at most). A version that fails to start is logged and left alone until a newer one arrives. The timer runs a copy installed outside the repository, so pulled code never runs as root; changes to `multiplayer/deploy/` still need `setup-v2.sh` by hand. Run `setup-v2.sh` once to install it.
- The room server has its own version (room server 1.0.0, in `multiplayer/package.json`), shown at `/health`. `npm run version:bump:server -- patch` raises it, and the pre-commit hook blocks a change to the server's `.mjs` files or dependencies that does not.

## [1.9.3] - 2026-11-25

### Fixed
- Removing a player now works on both screens. The host's room panel used to keep the removed player listed, because it skipped redraws while the just-tapped × still had the focus; it now skips them only while a text field is being typed in. The removed player used to stay on the crew screen as a solo player with the host's mission; they now leave the mission for the menu, as when leaving the room, and `?room=` is dropped from the address so a reload does not join again.
- The "Remove?" confirmation stays armed when the room panel redraws between the two taps (another player joining, for example).

## [1.9.2] - 2026-11-25

### Changed
- Fit rocket assembly and cockpit layouts to the viewport and place fullscreen first in settings.
- Standardize player-facing automated crew labels as BOT in English, Portuguese and Spanish.
- Open the full leaderboard from results through a dedicated button and return to results afterward.
- Fold experiment descriptions, instructions and contextual information into a shared information button across all minigames.
- Replace failed minigame previews and controls with the failure message and retry actions in the same screen.

## [1.9.1] - 2026-11-25

### Changed
- Integrated the advanced multiplayer server controls with the updated fullscreen settings.

## [1.9.0] - 2026-11-25

### Added
- Added a host-only "remove player" action to the room panel: an × on each other player's chip that asks for a second tap within 4 s. The room server gains a `kick` message: the removed player gets a localized notice, their seat goes back to the AI and their old session can no longer be resumed (`npm test` covers it). The server changed, so the VM needs `setup-v2.sh` again, which restarts the room server.
- Added a web app manifest, home-screen icons and Apple web-app metas, so the game installed on the home screen opens fullscreen (also on iPhone). The fullscreen setting now stays visible where the browser cannot go fullscreen and explains "Add to Home Screen" instead.
- Added translation QA: `npm run i18n:check` now also catches keys used in code or HTML that no language defines, experiment keys, text identical to English and hard-coded HTML, canvas and toast text. The new `npm run i18n:audit` opens 19 screens in en, pt, es and pseudo-localization (`index.html?pseudo`) and reports raw keys, missing keys and silent English fallbacks. `npm run web:audit:mobile` accepts `--lang pt|es` and `--pseudo`.
- Added `npm run version:bump -- patch|minor` and `npm run version:check` (`tools/version.mjs`), which keep the version in step in all 7 places (now including `package-lock.json`) and open the new section here. A pre-commit hook (`.githooks/pre-commit`, turned on by `npm install`) blocks commits that keep the last version, disagree between files or leave this section empty.

### Changed
- Caddy now serves the game with `Cache-Control: no-cache`, so a phone no longer mixes a new `index.html` with an old `styles.css` and locale files (the cause of the unstyled chat showing raw keys on mobile). It takes effect after the next `setup-v2.sh`.
- Trimmed `AGENTS.md` from 24 KB to 16 KB: the 3D model and viewer rules moved to `tools/modeling/AGENTS.md` and the audio rules to `tools/audio/AGENTS.md`, with the same section numbers, and the version rule now uses the script.

### Fixed
- Translated nine hard-coded screen-reader labels and the cockpit's docking camera titles.
- The launch review no longer cuts the ascent time out of a translated sentence, which would show "undefined" in a translation without the " · " separator.
- The leaderboard shows the stored default solo name ("Commander") in the current language.
- The HiRISE caption follows the unit setting; Portuguese "Timing" became "Sincronia"; long text wraps inside the landing-site card; language buttons carry their `lang`; the Nancy Grace Roman name is marked `translate="no"`.
- Pseudo-localization keeps placeholder values (an e-mail, a player's name) as they are.
- Fixed the broken link to the characters document in `AGENTS.md`.

## [1.8.3] - 2026-11-25

### Changed
- Moved the multiplayer server controls into a collapsed Advanced options section.

## [1.8.2] - 2026-11-25

### Added
- Added a desktop-only, localized Nancy Grace Roman biography popover to the difficulty screen, linked to NASA's official biography.

### Changed
- Moved the multiplayer "Take seat" action from crew cards into the selected character preview and compacted the room layout for short landscape screens.
- Prevented mobile controls from selecting their text during taps and long presses.

## [1.8.1] - 2026-11-25

### Added
- Added Nancy Grace Roman portraits to desktop difficulty cards using the approved low-poly constellation artwork and difficulty theme colors.
- Added reproducible portrait generation and validation, including the source concept, generated assets, and web model bundle.
- Added a contact shortcut beside the menu version that opens email and copies the address with a localized confirmation toast.

### Changed
- Removed the Simulation badge from the rocket assembly header.
- Kept difficulty portraits hidden on narrow and mobile screens to preserve space.

## [1.8.0] - 2026-11-25

### Added
- **Multiplayer room text chat (`web/chat.js`, `index.html`, `web/styles.css`, `web/locales/{en,pt,es}.js`):** live text chat available across all screens while connected to a multiplayer room over `window.ASTRO_NET`, featuring host-synced history (`setState('chat', ...)` for up to 30 recent messages), unread badge and 3.5 s peek preview when collapsed, localized system notices (connect, peer join/leave, host promotion), `T`/`Esc` shortcuts, `200`-char cap, `500 ms` send cooldown, `textContent`-only escaping, and responsive desktop/mobile layouts.
- **Rocket build consequences (`web/app.js`, `web/experiment-run.js`, `web/flight.js`, `web/views.js`, `web/locales/experiments/_common.js`, `docs/rocket-consequences.md`, `docs/audio.md`):** recoverable Normal/Hard mission complications when a rocket lacks power (periodic cockpit brownouts and screen dimming until Lucas resets a breaker), has low TWR (second-half ascent pogo oscillation and +15% orbital refueling penalty), lacks an antenna (2-star experiment cap), lacks storm shielding (solar storm event with Curiosity RAD storm audio and 70% surface movement speed for one dosed crew member), or exceeds budget (cancels one seeded surface experiment), surfaced across the launch review, flight alerts, landing toast, and final report.

### Fixed
- **Keyboard focus isolation (`web/app.js`, `web/views.js`, `web/launch.js`):** prevented Cockpit, Mars Surface, and launchpad/splashdown `Escape` listeners from capturing keystrokes while typing in form inputs, textareas, selects, or editable controls.

## [1.7.6] - 2026-11-25

### Added
- Added a fullscreen toggle button to the main menu top-right bar (`#menu-fullscreen-btn`) and Settings screen (`#settings-fullscreen-btn`), with responsive touch sizing and automatic hiding when the browser Fullscreen API is unavailable.

### Changed
- Adapted the launch review modal (`#launch-dialog`) for portrait and landscape mobile with a scrollable 2-column summary and pinned bottom action buttons.
- Updated the 3D pilot cockpit model, flight deck visuals, documentation, and reference images (`tools/modeling/parts/cockpit.mjs`, `web/flight.js`, `web/app.js`, `assets/models/`, `index.models.js`).

### Fixed
- Adjusted the 3D results podium camera distance dynamically from aspect ratio so all 4 astronauts and pedestals remain framed without edge clipping on every screen size (`web/flight.js`).
- Initialized `i18next` synchronously (`initImmediate: false`, `nsSeparator: false`) with local-dictionary fallback in `web/i18n.js` to prevent raw translation keys from appearing, and added the missing `lobby.setup.steps.mode.next` key across EN/PT-BR/ES.

## [1.7.5] - 2026-11-24

### Changed
- Transferred host ownership to the next player in join order when the host leaves or times out (closing the room only when empty), and allowed the host to take over any active flight or surface simulation loop on promotion.
- Allowed the multiplayer host to freely switch to any unoccupied crew seat in the lobby (defaulting to Helena on room creation), while hiding player/NPC status badges on crew cards in solo mode where the player controls all four astronauts.
- Redistributed the mobile crew screen layout: overlaid the character name inside the full-height 3D preview above a full-width Continue button, compacted the multiplayer room panel into a single horizontal strip, and matched the "Take seat" button proportions to player name tags.

## [1.7.4] - 2026-11-24

### Changed
- Highlighted the multiplayer "Leave room" button in orange across the crew room panel (full-width below the list of connected players) and the mode selection strip (right-aligned), with a confirmation dialog that returns the player to the main menu.
- Added the assigned player's name badge to the bottom-right corner of their crew card and made the astronaut name edit control more prominent on a single row.
- Refined the hexagonal header settings shortcut (even 1.15:1 hexagon proportion, borderless orange fill at rest, and full starlight-cream fill on hover, focus, and active states) and compact mobile multiplayer header.

## [1.7.3] - 2026-11-24

### Changed
- Stacked the main menu actions with left-side icons, equal widths, and centered labels.
- Moved the crew continue button inside the dossier on mobile and removed the difficulty shortcut from the crew screen.
- Hid the duplicate multiplayer heading on mobile, made the lobby back button gold by default, and made the rocket wizard close button red by default.

## [1.7.2] - 2026-11-24

### Changed
- Replaced the site and crew lobby dossier titles with localized action-focused headings and removed the redundant site instruction.
- Moved the selected crew member's name into the desktop 3D preview above their specialties and anchored the multiplayer room panel to the bottom of the left crew column.

## [1.7.1] - 2026-11-24

### Changed
- Simplified the play-mode cards and used Offline, Online, player-count and NPC labels consistently across English, Portuguese and Spanish.
- Made crew cards select the character shown in a fixed 3D preview. Each specialty appears once beside its full localized name in the preview, with a compact layout for portrait and landscape phones.

## [1.7.0] - 2026-11-24

### Added
- **Experiment draw in the game (`web/app.js`, `web/experiment-run.js`, `web/experiments.js`):** every mission draws 8 of the 21 experiments when it starts (1 orbit and 1 ground experiment per crew member, pure random, seeded), revealed only when each one comes into play. In a room the host sends the draw with the flight state. Plan and decisions: [docs/experiments-implementation.md](docs/experiments-implementation.md).
- **Mars orbit stage (`web/app.js`, `index.html`, `web/flight.js`, `web/minigames.css`):** a new cockpit stage between orbital docking and the landing ("04 · Mars orbit" in the flight stepper; the landing becomes 05). Four experiment cards, one per crew member, plus a 150 s orbit window (game-balance) and a "Start the descent" button once every experiment has a result. Mars shows in the cockpit window. Solo: you play your own and may take over an AI seat while its bot works. In a room each player plays their own seat.
- **H-S2 in the descent:** when drawn, the precision-landing minigame opens before the landing burn starts (the burn waits for it).
- **Bots for AI seats (`web/experiment-run.js`, `web/app.js`):** AI crew members do their experiments "on average, nothing amazing" (1–2 stars, seeded) after the typical time of each minigame, in orbit and on the surface; taking over an astronaut stops its bot.
- **Star scoring and difficulty multiplier:** each crew member scores 25 points per star of their experiments, replacing the fixed points per surface experiment. The mission total is multiplied by the difficulty (easy ×0.75, normal ×1, hard ×1.5, game-balance decided by the team), and the grade is computed before the multiplier. The debrief lists the 8 experiments with their stars (and which ones the AI did), plus the multiplier line.
- **Leaderboard fields (`web/app.js`, `multiplayer/`):** missions send `experiments` (`[{ id, stars, bot? }]`), `runSeed` and `scoreMultiplier`. The room server already accepts and stores them (optional fields; older databases get the columns in place).
- **Spanish texts for the 21 experiments (`web/locales/experiments/*.js`):** every experiment and the shared texts now have `en`, `pt` and `es`; `tools/web/check-experiments.mjs` checks the three languages.
- **Dev Mode:** "Cockpit · Mars orbit" jump, using the Dev Mode seed.
- **Interface scale setting (`web/settings.js`, `index.html`, `web/styles.css`, `web/locales/{en,pt,es}.js`):** Settings → Interface scale (Auto, 75%, 85%, 100%, 115%), applied as the root font size (`html[data-ui-scale]`) and saved with the other settings.
- **Rocket assembly tabs on phones (`index.html`, `web/app.js`, `web/styles.css`):** Rocket / Parts / Telemetry tabs in portrait and short landscape screens, with an alert badge on Telemetry; selecting a module or following an engineering hint opens the Parts tab.

### Changed
- **Surface experiments (`web/views.js`, `index.html`):** the blocks and goals are the drawn ground experiments, played with the new minigames in `#minigame-dialog` (seeded layouts, 3 levels, stars). The legacy `web/scout.js` and the four fixed panels are removed (`scout.js` also overwrote `window.ASTRO_MINIGAMES` from the new core).
- **Compact touch controls and landscape layouts (`web/styles.css`, `web/minigames.css`):** faceted 32 px info, stage and tab buttons on touch screens, tighter Step 01 cards in short landscape screens (merged with the 1.6.3 expandable multiplayer panel), smaller minigame canvases and grids on short screens, and the surface toast moved under the HUD.
- **Mobile audit (`tools/web/mobile-audit.mjs`):** updated for the new layouts (`npm run web:audit:mobile`: 73 checks over 6 viewports, 0 issues).
- **README:** file table, the experiments validator command and the minigame lab.

### Fixed
- **Stars rendering:** the hollow star (☆) looks filled in bold Chakra Petch, so a 0-star result showed as ★★★. Missing stars are now dimmed full stars in the UI (minigame cap, restart button, completion card, orbit cards, debrief, cockpit stars) and "★ n/3" in logs and toasts.
- **Experiment dialog race (`web/experiment-run.js`):** the dialog `close` event arrives a moment after closing; when another experiment opened in between (orbit window closing straight into the H-S2 descent), it stopped the new minigame. The handler now ignores a dialog that is open again.
- **Surface joystick (`web/views.js`):** the touch stick returns to its default place when released.

## [1.6.3] - 2026-11-24

### Changed
- **Step 01 Play Mode separation & expandable Multiplayer panel (`index.html`, `web/app.js`, `web/styles.css`, `web/locales/{en,pt,es}.js`):**
  - Restored symmetric initial Play Mode cards (Singleplayer + Multiplayer) in Step 01 (`#lobby-step-mode`) with crew illustrations and primary action buttons (`#mode-solo-btn`, `#mode-mp-btn`), where Singleplayer advances directly to Step 02 (`difficulty`).
  - Added smooth in-step Multiplayer expansion (`mpExpanded`) that collapses the Singleplayer card (`aria-hidden="true"` / removed on collapse, `inert`, zeroed layout box, honoring `prefers-reduced-motion`) and expands the Multiplayer panel to 100% width with a clean top bar (`#mp-collapse-btn` `← Back` + inline-editable astronaut Name bar, removing the server IP bar).
  - Updated `#step-summary-mode` and `.setup-card.selected` to reflect the active mode selection (`soloTitle` when collapsed, `mpTitle` when expanded, `coop · CODE` in a room), and cleaned up the expanded Step 01 header by hiding `.micro` and `.setup-lead` while switching `.dossier-title` to `lobby.setup.mpTitle` (synced across `EN`, `PT-BR`, and `ES`).
  - Rendered side-by-side Find (`#room-browser-refresh`, `#room-browser-list`, join-by-code) and Host (`#mp-room-name`, `#mp-room-password`, `#mp-room-private`, `#mode-create-btn`) columns on desktop and mobile landscape (`915×412`, `844×390`, `667×375`), with portrait-only tab switching (`≤ 760px` portrait) preserving input drafts.
  - Updated `#lobby-back` to `← Play mode` (`lobby.setup.steps.difficulty.back`) while expanded so both `#lobby-back` and `#mp-collapse-btn` collapse back to the mode cards, guarded room browser fetches, fixed `enterRoom()` button recovery, and synchronized all new i18n keys across `en`, `pt`, and `es`.
  - Fixed Step 01 expansion reset on step/screen exit (`setLobbyStep()` calling `renderModeStep()` and `showScreen()` resetting `mpExpanded` / `editingPlayerName` when leaving `#lobby`), removed legacy multiplayer `.is-browser` / `.mp-create-box` / `.mp-create-inputs` / `.room-panel input` / `.room-or` CSS rules and unused multiplayer locale keys (`lobby.room.create`, `lobby.room.or`, `lobby.room.join`, `lobby.roomBrowser.serverLabel`, `lobby.roomBrowser.changeServer`, `lobby.roomBrowser.backToModeBtn`), removed the redundant inner `#mp-collapse-btn`, and upgraded `#lobby-back` to a prominent faceted header back button across `en`, `pt`, and `es`.
- **Step 02 Difficulty cards cleanup (`web/app.js`, `web/styles.css`):**
  - Removed the redundant `.diff-about` paragraph below each difficulty card in `renderDifficultyStep()` (and its CSS rules) while preserving `title` tooltips and `difficulty.*.about` locale keys.

## [1.6.2] - 2026-11-24

### Added
- **Hidden Dev Mode unlock easter egg (`web/dev.js`, `web/views.js`, `assets/audio/sabobor-pinguim.mp3`):**
  - Hid the Dev Mode menu button (`#dev-button`) by default and persisted unlock state in `localStorage` (`astro-romana-dev-unlocked`), also gating `Shift+D` and `?dev=1` / `#dev` until unlocked, with a **Hide Dev Mode** (`#dev-hide-btn`) toggle added inside the Dev panel (`dev.hideBtn` localized across EN/PT-BR/ES).
  - Added the Gentoo Penguin SVG icon inside `#dev-button` alongside a dedicated `<span data-i18n="dev.openBtn">` so `ASTRO_I18N.applyDOM()` updates only the label.
  - Hovering Mars on `#menu` and typing `13136767` triggers `sabobor-pinguim.mp3`, bursts a custom 3D flat-shaded low-poly **Gentoo Penguin** ("Absolute Cinema" raised gold hands + white belly + Gentoo head bonnet + blazing fire eyes) out of Mars in front of the menu UI, spin-dives into `#dev-button`, and triggers a radial shockwave/particle explosion revealing the button (replayable even after unlocking).
- **Menu Mars moons & overdrive (`web/app.js`, `web/styles.css`):**
  - Updated the faceted Mars SVG (`menuMars()`) to animate both **Phobos** and **Deimos** orbiting along dashed back/front orbital arcs in real time (`startMenuMoons()`), plus `window.ASTRO_OVERDRIVE_MARS()` which spins Mars faster and accelerates Mars and both moons indefinitely when the easter egg triggers.

## [1.6.1] - 2026-11-23

### Changed
- **Merge integration (i18n + mobile + Dev Mode + 21 experiments):** synced Spanish (`web/locales/es.js`) translations for `lobby.stepShort.*` and `dev.*`, loaded `web/locales/es.js` alongside the experiment locale packs, merged localized `lobbyStepMeta()` with neutral landing-site hint across EN/PT-BR/ES, and adapted `#menu-lang-bar` touch target height (`>= 36 px`) and landscape positioning.

## [1.6.0] - 2026-11-23

### Added
- **Full i18n support across English (`en`), Brazilian Portuguese (`pt-BR`), and Spanish (`es`):**
  - Added complete Spanish locale pack ([web/locales/es.js](web/locales/es.js)) with 100% key and rocket-part parity.
  - Added automatic browser language detection (`navigator.languages` / `navigator.language`) on first visit in `web/i18n.js`, respecting manual overrides saved in Settings.
  - Added a quick flag language switcher (`#menu-lang-bar`) with geometric SVG flags (`EN`, `PT-BR`, `ES`) on the main menu and in Settings (`web/settings.js`, `web/styles.css`).
  - Added `npm run i18n:check` (`tools/web/check-i18n.mjs`) to validate key parity, `{{placeholder}}` parity, and coverage of all 55 rocket parts across every locale pack.
- **Translated all 55 rocket parts (`parts.*`)** in `web/locales/en.js`, `web/locales/pt.js`, and `web/locales/es.js`, wired into `web/app.js` via `partName()` / `partRole()`.
- **Mobile responsiveness (Phases 0–4):** added short-height landscape breakpoints (`@media (max-height:500px) and (orientation:landscape)`), portrait compact hex stepper (`<= 640px`), `100dvh` fallbacks, `viewport-fit=cover` + `env(safe-area-inset-*)` sticky bars, `pointer:coarse` >= 36–44 px touch targets, collapsible surface experiment goals showing the nearest incomplete task (`web/views.js`), localized `lobby.stepShort.*` labels, `tools/web/mobile-audit.mjs` (`npm run web:audit:mobile`), and updated documentation (`docs/mobile-responsiveness.md`, `AGENTS.md`).
- **Dev Mode sandbox (`#dev-dialog`, `#dev-exp-dialog`):** added `web/dev.js` with Menu button (`#dev-button`), `Shift+D` shortcut, and `?dev=1` / `#dev` launcher to override difficulty/site/seed, jump straight to any mission screen/phase, and test all 21 science experiment minigames individually via `ASTRO_RUN.play`.
- **21 science experiment minigames & multiplayer schema:** added `web/experiments.js`, `web/experiment-run.js`, the 21 minigame modules/styles (`web/minigames/`, `web/minigames.css`), EN/PT experiment locales (`web/locales/experiments/`), validation/lab tools (`tools/minigame-lab/`, `tools/web/check-experiments.mjs`, `docs/experiments-implementation.md`), and optional leaderboard experiment tracking (`multiplayer/`).

### Changed
- **Eliminated remaining hardcoded English UI strings:** added `data-i18n` / `data-i18n-aria` across the 5-step Lobby (`index.html`), migrated `lobbyStepMeta()`, difficulty specs, mode badges, and cockpit docking readouts (`web/app.js`), and added an `astro:lang` listener to live-refresh every dynamic view on language change.
- **Clearer mission-abort and ocean-landing terminology in PT-BR and ES:** replaced `"Aborto"` with `"Abortar missão"` / `"Abortar misión"` and `"Amerissagem"` / `"Amerizaje"` with `"Pouso no mar"` / `"Descenso en el mar"` in `web/locales/pt.js` and `web/locales/es.js`.

### Removed
- **Dead EVA inventory UI:** removed leftover empty `#surface-inventory` markup and `.surface-inv-label` / `.surface-inventory` styles from `index.html` and `web/styles.css`.

## [1.5.2] - 2026-11-23

### Changed
- **AI Crew robot icon (`ROBOT_ICON` in `web/app.js`):** redesigned the low-poly SVG robot icon with a lighter silver faceted head, side ear bolts, diamond-tipped antenna, bright cyan visor eyes, and metallic mouth grille for clearer recognition and contrast.

## [1.5.1] - 2026-11-23

### Changed
- **Editable astronaut name on mode selection screen:** added a geometric SVG pencil button (`#mp-name-edit`) next to the saved astronaut name on `#lobby-step-mode` to allow editing (`Enter` / Confirm to save, `Escape` to cancel) while keeping the name locked on all other screens and inside active rooms (`web/app.js`, `web/net.js`, `web/styles.css`, `web/locales/en.js`, `web/locales/pt.js`).

## [1.5.0] - 2026-11-23

### Added
- **Rocket Construction Wizard narrated by Dr. Nancy Grace Roman (`#rocket-wizard`):** compact interactive 7-step guided builder inside `#planner` featuring Nancy's 3D low-poly avatar (`assets/models/characters/nancy.glb`, bundled into `index.models.js` via `npm run web:models`) with `wave`, `action_loop` (wooden ruler tap), `salute`, and `idle_loop` animations, classroom chalkboard (*lousa*) UI & toggle button, plain-language goals, live checklists, blinking-to-solid target highlights (`.wizard-blink` / `.wizard-highlight`), and a slim first-access recommendation prompt (`#wizard-prompt`, persisted in `localStorage`).
- **Auto-fullscreen on Play:** clicking the main menu **Play** button (`#play-button`) requests browser fullscreen via the Fullscreen API (failing silently if unsupported or blocked).
- **Keyboard module navigation in Rocket Assembly:** press `↑` / `↓` (`ArrowUp` / `ArrowDown`) on `#planner` to step through rocket modules without scrolling the page, and repositioned `.rocket-navigation` to avoid overlapping the cabin label.

### Changed
- **Collapsible Telemetry Details (`.meter-info-btn`):** hid verbose `.meter-hint` explanations under all 5 telemetry gauges by default behind an amber hexagonal `i` info button beside each metric value.
- **Unified Full-Image HiRISE Crater Cards (Step 04):** removed the non-interactive middle Satellite View card and merged the full-bleed HiRISE satellite imagery + `512 m walk area` overlay directly into the clickable crater selection cards alongside the 3D Mars globe.

## [1.4.6] - 2026-11-23

### Added
- **2D cabin docking scope:** added a simplified `.kir.kir-2d` docking scope (`#port-dock-ring`, `#kir-mark`) beside the directional pad, a Z-approach progress bar (`#port-dock-z-fill`), and side-by-side depth buttons (`.dock-depth-grid`) to the right cockpit panel during Phase 05B (`web/app.js`, `web/styles.css`).

### Changed
- **Repository documentation:** updated the exclusive repository reference in `AGENTS.md` to `Sabor-Pinguim/astro-romana-release`.

## [1.4.5] - 2026-11-23

### Removed
- **Multiplayer & cockpit UI emojis:** removed lock (`🔒`), gear (`⚙`), and double-arrow (`⏫`, `⏬`) emojis from the lobby room browser, locked name badges, and cockpit docking buttons (`web/app.js`, `web/locales/en.js`, `web/locales/pt.js`), replacing them with flat triangles (`▲`, `▼`) and the CSS `.settings-glyph` icon.

## [1.4.4] - 2026-11-23

### Changed
- **Astronaut name locked after first selection:** once a valid name (2–20 chars) is confirmed in `localStorage`, `ASTRO_NET.setPlayerName` ignores overwrites and the multiplayer lobby replaces the input with a read-only badge (with a one-time confirm prompt when joining directly via an invite link without a saved name).

## [1.4.3] - 2026-11-23

### Fixed
- **GitHub Pages default CORS & WebSocket origin:** included `https://sabor-pinguim.github.io` in default `ALLOWED_ORIGINS` in `multiplayer/deploy/setup-v2.sh` and `multiplayer/deploy/setup.sh`.

## [1.4.2] - 2026-11-23

### Added
- **Side-by-side VM deploy script (`multiplayer/deploy/setup-v2.sh`):** clones/updates `/srv/astro-romana-v2`, runs `astro-rooms-v2.service` on `127.0.0.1:8788` with its own SQLite database (`/var/lib/astro-romana-v2/astro.sqlite`), and appends an isolated `v2.<ip>.sslip.io` Caddy import without altering `/etc/caddy/Caddyfile`'s existing v1 server or `/srv/astro-romana`.

## [1.4.1] - 2026-11-23

### Added
- **Nancy Grace Roman NPC 3D model & non-suited NPC pipeline (`astronaut: false`):** added [tools/modeling/characters/nancy.mjs](tools/modeling/characters/nancy.mjs) and generated [assets/models/characters/nancy.glb](assets/models/characters/nancy.glb), updated `tools/modeling/` (`build-avatars.mjs`, `characters/index.mjs`, `lib/avatar.mjs`, `lib/palette.mjs`, `validate.mjs`), `assets/models/manifest.json`, and documented her accent (`#9B5DE5`) in `docs/visual-identity.md`.
- **Local multi-agent coordination rule:** added `SHARED_CONTEXT.md` to `.gitignore` and documented shared coordination rules in `AGENTS.md` (§10).

### Changed
- **Multiplayer card:** split into "Find a room" and "Host a room" tabs, so connecting to a server no longer pushes you into creating a room; added an active-server bar with a shortcut to Settings.
- **Server change:** saving another server in Settings now clears and reloads the room browser.
- Default `NET_SERVER` is now `wss://v2.35-193-156-110.sslip.io/ws` (the v2 server running next to the old one on the same VM).

## [1.4.0] - 2026-11-23

### Added
- **Server Room Browser, Private & Password Rooms:** hosts can set a room name, mark a room as private (hidden from the browser, joinable only by code or invite link), and protect it with a salted `scrypt` password verified on join without ever exposing the plaintext secret.
- **Server SQLite Database & REST API (`multiplayer/db.mjs`, `multiplayer/server.mjs`):** built-in `node:sqlite` (`WAL` mode) stores finished co-op missions and individual astronaut scores, exposed over CORS-enabled `GET /api/rooms`, `GET /api/rooms/:code`, `GET /api/leaderboard`, and `POST /api/leaderboard`.
- **Player Name & Local Solo Leaderboard:** multiplayer requires an astronaut name persisted in `localStorage` (`astro-romana-player-name`) and shown in the crew cards; solo runs are stored locally in `localStorage` (`astro-romana-solo-leaderboard`).
- **Leaderboards Screen (`#leaderboard`) & Results Ranking:** new **Leaderboards** button on the main menu with Server (Co-op) / Local (Solo) and Top Missions / Top Astronauts views filtered by difficulty and landing site, plus a live leaderboard panel on the Mission Results screen.
- **VM Infrastructure Updates (`multiplayer/deploy/`):** added `StateDirectory=astro-romana` to `astro-rooms.service`, `handle /api/*` reverse proxy to `Caddyfile.site`, and `DB_PATH` + `astro-romana-v2` repo default in `setup.sh`.

## [1.3.1] - 2026-11-23

### Changed
- Versioning policy is now `MAJOR.MINOR.PATCH`: patch for small changes and fixes, minor for big features, major only on request (`AGENTS.md` §10–11 and this file's header).

## [1.3.0] - 2026-11-23

### Added
- **3D cockpit controls for every flight minigame:** the three monitors, the navball, both joysticks and the throttle lever can be clicked, held and dragged to steer liftoff, cabin docking, orbital docking and the Mars landing. Holding near a control's centre applies a guidance assist.
- **Mobile / touch controls:** cabin docking now has an on-screen D-pad plus Close In / Brake buttons (it was keyboard only); orbital docking has a D-pad and a draggable reticle; Mars landing has Deploy EDL Parachute and Trim buttons; the liftoff reticle accepts touch drag.
- Multiplayer guests now also send the `forward` / `back` hold states.

### Changed
- `EDL_Arm_Switch` now arms the EDL parachute; `Stage_Sep_Switch` and `Controller_THC` act in every phase; `Controller_THC` tilts with the command.
- `steer` / `stabilize` now correct the active minigame instead of only the cosmetic stick angle.
- The held-input state is cleared on every phase change.
- Compact 390 px layout for the control pads; touch-action disabled on the cockpit canvas and pads.

## [1.2.0] - 2026-11-23

### Added
- **Salute emote (`🫡 Salute` / `Continência`):**
  - Added procedural `salute` 3D animation clip (`salutePose` in `tools/modeling/lib/animations.mjs`) to all 4 astronaut GLBs (`helena.glb`, `lucas.glb`, `oscar.glb`, `maya.glb`), `assets/models/manifest.json`, and `index.models.js`.
  - Added `🫡 Salute` / `Continência` to the Mars surface emote wheel (`web/views.js`, `web/locales/en.js`, `web/locales/pt.js`) with multiplayer pose synchronization.
- **Lander gear retraction on Mars liftoff (`web/views.js`):**
  - Articulated the lander's 4 landing legs and boarding ladder so they fold and retract smoothly against the hull as the ascent engine lifts off from Mars.

### Changed
- **Ghost podium & stranded crew scoring (`web/app.js`, `web/flight.js`):**
  - Hidden all backpacks, sample bags, chest modules, screens, LEDs, and tool props on ghost astronauts (`👻`) in both the 3D podium and 2D fallback SVG so only the clean legless ghost suit silhouette remains.
  - Stranded astronauts now have their individual score zeroed (`0 pts`, grade `F`) and are always ranked last on the leaderboard and podium; the team's total score is computed directly from the sum of the crew members' individual points so the team penalty comes strictly from the stranded astronaut's lost points.
  - Removed the redundant `Radiation (RAD)` row from the final results breakdown (`#results-breakdown`).

## [1.1.0] - 2026-11-23

### Added
- **Engineering Hints setting (`#settings`, `web/settings.js`):**
  - Added an **Engineering hints** (`On` / `Off`, enabled by default, persisted in `localStorage`) preference with full EN/PT-BR localization (`web/locales/en.js`, `web/locales/pt.js`).
- **Contextual fix hints & quick shortcuts in rocket telemetry (`web/app.js`):**
  - Each telemetry warning (`#booster-alert`, `#stage-alert`, `#twr-alert`, `#dv-alert`, `#budget-alert`, `#power-alert`) now displays a dynamic, contextual fix suggestion based on the current rocket state (propellant type, budget overshoot, power deficit, upper-stage presence) plus a one-click shortcut button that opens the relevant module and catalog tab.
- **Scrollable telemetry alerts (`index.html`, `web/styles.css`):**
  - Wrapped telemetry alerts in `.telemetry-alerts` with vertical scrolling so multiple active warnings never get clipped.

## [1.0.0] - 2026-11-23

### Added
- **5-Step Mission Setup & Interactive 3D Mars Globe (`#lobby`):**
  - Refactored mission setup into a 5-step flow (`01 Play mode` → `02 Difficulty` → `03 Destination` → `04 Landing site` → `05 Crew`) with step summaries and singleplayer/co-op cards.
  - Added interactive 3D low-poly Mars globe (`#mars-globe-view`) with real Martian albedo regions and clickable crater markers (`Jezero Crater`, `Gale Crater`) paired with HiRISE satellite preview cards.
- **Settings screen (`#settings`):**
  - Multi-language support (`English` and `Português (BR)`) powered by `i18next` (`23.16.8`) with an offline fallback (`web/i18n.js`, `web/locales/en.js`, `web/locales/pt.js`).
  - Measurement system selector (`Metric (SI)` vs. `Imperial (US)`) converting mass, thrust, velocity, distance, altitude, and temperature across all screens (`web/units.js`).
  - Configurable multiplayer WebSocket room server IP/URL with live normalization preview and local persistence (`web/settings.js`, `web/net.js`).
- **Mars surface timeout departure & ghost podium mechanic:**
  - 10-second return rush warning and autonomous NPC sprint back to the lander (`CREW_BOARD`) when `timerSec <= 10`, with far-away crew members able to miss the boarding window (`BOARD_SAFE_R = 6.5 m`).
  - Automatic lander ignition and departure when the surface mission timer reaches zero (`playDeparture` in `web/views.js`).
  - Two-stage departure camera: ground view of the rocket rising into the Martian sky followed by a rocket-mounted camera looking down at stranded crew members waving both arms.
  - Team-wide and individual crew score penalties when any crew member is left behind on Mars.
  - Translucent legless ghost representation (`👻`, with a 3D faceted wavy ghost tail in `#podium-viewport` and a legless wavy ghost SVG in `#podium-fallback`) for stranded crew members on the debrief podium.
- **Project audit & versioning policy:**
  - Added comprehensive project audit report ([AUDITORIA.md](AUDITORIA.md)).
  - Established automatic minor version bumping (`1.0.0` baseline) and mandatory `CHANGELOG.md` updates in [AGENTS.md](AGENTS.md).

### Fixed
- Fixed `ReferenceError` caused by local `let t` / `const t` variables shadowing the `t()` translation helper in `web/launch.js`, `web/views.js`, and `web/app.js`.
- Prevented WebGL context exhaustion by disposing the offscreen part-thumbnail studio context after rendering and lazily initializing the launchpad and 3D podium renderers.
