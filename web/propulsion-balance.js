// Game balance for complete launch vehicles. Published per-engine specs remain in the manifest.
globalThis.ASTRO_PROPULSION_BALANCE = Object.freeze({
  raptor: Object.freeze({ defaultClusterCount: 10, costM: 8, gameIspFactor: 1.07 }),
  'rs-25': Object.freeze({ defaultClusterCount: 8, costM: 8, gameIspFactor: 1.09 }),
});
