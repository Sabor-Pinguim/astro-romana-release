# Radiation soundscape

The game's background sound is generated from **real radiation measurements** taken by the RAD detector on the Curiosity rover, on the surface of Mars. What the player hears follows what the instrument measured.

- **Data and sources:** [references/datasets/msl-rad/](../references/datasets/msl-rad/README.md)
- **Generator:** `tools/audio/` (rules in [tools/audio/AGENTS.md](../tools/audio/AGENTS.md))
- **Generated files:** `assets/audio/`, with the `manifest.json`

The audio is generated **ahead of time**, outside the game. The game only plays the files and sets the volume, so everything works the same in the web version.

---

## The sounds

### Pre-EVA preparation theme: `rad_prep_theme.wav` (44 s loop)

Four quiet sols (1 to 5 May 2024) compressed into 44 s, sonified as an instrumental D Lydian sidereal theme for the Menu, Lobby, and Planner screens.

| Data | Sound |
|---|---|
| Detector B dose rate (sampled every 0.5 s) | Main sidereal synth melody quantized to D Lydian; brightness responds to local dose deltas |
| Detector E readings above the smoothed trend | Crystalline counter-notes panned right |
| Smoothed detector-B diurnal curve | Warm D Lydian cosmic pad chord opening and brightness |

### Spaceflight theme: `rad_flight_theme.wav` (44 s loop)

Forty-eight hours around the 20 May 2024 solar event compressed into 44 s on a log scale, sonified as an instrumental D Dorian propulsive theme for the Launchpad and Cockpit phases.

| Data | Sound |
|---|---|
| `log(detector B dose rate)` (sampled every 0.25 s) | Propulsive D Dorian synth arpeggio |
| `log(detector E dose rate)` (sampled every 0.75 s) | High shimmer counter-notes panned right |
| Smoothed log dose curve | D Dorian cosmic pad opening and D2/A2 orbital bass pulse |

### Deep-space void base: `rad_void_theme.wav` (44 s loop)

Four quiet sols (1 to 5 May 2024) compressed into 44 s as a sparse, deep breathing base for the **Planner** (rocket construction) screen, with long stretches of space between distant notes.

| Data | Sound |
|---|---|
| Smoothed detector-B diurnal curve × 3-cycle breathing wave | Minimalist D2/A2/D3 base swell and filtered cosmic air that rises and fades |
| Detector B dose rate (sampled sparsely every 2.0 s, skipping repeats) | Distant, reverberant D minor pentatonic synth notes |

### Surface ambience: `rad_surface_bed.wav` (40 s loop)

Four quiet sols (1 to 5 May 2024) compressed into 40 s, that is, one sol every 10 s.

| Data | Sound |
|---|---|
| Smoothed dose from detector B (slow trend) | Brightness of the drone and how many notes of the chord sound: more dose, a more open chord |
| The same curve | Cutoff and volume of the background hiss. You can hear the cycle of each sol, because the dose changes with air pressure through the day |
| Each reading well above the trend (> 1.25 standard deviations) | A bell-like note. The bigger the deviation, the higher the note. Detector B (silicon) plays high, on the left; detector E (plastic) plays lower, on the right |

### Solar storm: `rad_storm_2024_05_20.wav` (32 s, plays once)

Forty-eight real hours (20 and 21 May 2024) in 32 s, that is, 1 s = 1.5 h. It is the largest radiation event Curiosity has recorded: the dose rose ~79-fold in a little over an hour (~70 min from the last normal reading to the peak).

| Data | Sound |
|---|---|
| Measured dose (linear between readings) | Click rate (a built-in, discreet Geiger counter): 0.4 per second before the event, proportional to the dose after it (~31 per second at the peak) |
| Dose on a log scale | Volume and brightness of the noise, dissonance and flutter of the drone |
| The largest jump between two readings | The deep impact, at ~3.7 s |

It plays over the ambience, in the same key (D).

### Geiger counter: `geiger_click_1…4.wav`

The game fires the clicks:

- **Rate:** `clicksPerSecondAtQuiet × dose / quietDoseRateUgyPerDay`, capped at `maxClicksPerSecond`. The numbers are in the `manifest.json`: the quiet dose is real, and the click rate is `game-balance`.
- **Intervals:** random (exponential draw), as in a real counter.
- **Variety:** pick one of the 4 clicks at random each time.

---

## How the game should use them

- **Surface of Mars:** `rad_surface_bed` on loop. The loop is already marked in the WAV, with no import settings.
- **Storm event** (for example, the M-S5 "Shelter!" minigame):
  - play `rad_storm_2024_05_20` over the ambience;
  - optionally, lower the ambience by ~6 dB while it plays;
  - to sync the dose meter and the clicks with the sound, use `stems[1].envelope`: the dose (µGy/day) every `stepS` seconds of the file.
- **Multiplayer:** the dose is game state and the host decides it (see [multiplayer.md](multiplayer.md)). The sound is local: each client plays its own from the state it receives.
- **Web:** the game only plays the finished WAVs and sets the volume; no real-time synthesis or effects.

---

## "Real fact" card (ready to use)

> "On 20 May 2024, a solar storm made the radiation measured by the Curiosity rover, on the surface of Mars, rise about 79-fold in a little over an hour."

**Source:** RAD detector, `MSL_RAD_OBS-L2` data (NASA SPDF). Calculated in [references/datasets/msl-rad/](../references/datasets/msl-rad/README.md): from a median of 92.8 µGy/day before the storm to 7,295.7 µGy/day at the peak (06:15 UTC); the last normal reading is at 05:05 UTC, ~70 min before the peak. The 05:22 UTC reading is already far above normal (the storm had begun), so it is not the "last normal reading".

The press figures ("8,100 micrograys") do not match the data. Check the ⚠ marks in the README before using them.

---

## What is missing

- **Game integration:** `web/app.js` plays the ambience and the Geiger clicks on the surface (`radAudio`; the click numbers are copied from the manifest into `GEIGER`, because `file://` cannot fetch it, and the surface uses the quiet dose, ~0.5 clicks/s), and the storm once at the solar storm event on the way to Mars (`radAudio.storm`, [rocket-consequences.md](rocket-consequences.md)), under the Mars arrival cutscene: it swells in over 4 s to 30% volume and fades out before the cutscene ends, or in 1.5 s if it is skipped (`STORM_FADE`, game mix values; never an abrupt start). The dose meter is not synced to `stems[1].envelope` yet.
- **Trip to Mars:** CDAWeb has no RAD data from the cruise (2011–2012). If the game wants a cruise sound, the data has to come from the PDS archive.
- **Listen and tune:** validation checks format, volume and the loop seam, not whether it sounds good. The volumes and the key are `game-balance` and can change freely.
### Ambiente e alertas do cockpit

- `cockpit_airflow.wav` é um loop de 8 s que simula ventilação e o zumbido dos equipamentos.
- `cockpit_breaker_alert.wav` é um loop de 4 s com três bipes, repetido enquanto houver um disjuntor desarmado.
- Os dois efeitos são fictícios, gerados offline e controlados pela opção de efeitos sonoros.

### Descida e toque do solo

- `cockpit_descent.wav` traz vento turbulento em volume baixo. Ele perde força quando o paraquedas abre e na aproximação final.
- `cockpit_retrofire.wav` entra quando os retropropulsores acendem, com graves e um ruído de combustão pulsante. Os dois loops duram 24 segundos, com uma sobreposição de dois segundos na emenda.
- Durante o pouso, a trilha musical fica em silêncio e o volume dos dois loops acompanha a descida.
- Quando a EVA começa a carregar, o vento e os retropropulsores somem gradualmente em 1,4 s.
- `cockpit_touchdown.wav` marca o contato do trem de pouso com o solo. Os sons são efeitos fictícios gerados offline.
