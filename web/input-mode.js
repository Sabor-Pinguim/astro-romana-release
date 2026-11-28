// Input mode: is the player on a keyboard (desktop) or a touch screen? Texts and on-screen hints follow it, so a
// phone never shows "press Space" and a desktop keeps its key hints. It starts from the device (a coarse pointer
// means touch) and then follows the last thing the player used: a finger or pen switches to touch; a key press or
// the mouse switches back to keys. `?input=touch` or `?input=keys` in the URL locks it (tests, audits).
// Result: <html data-input="touch|keys"> (CSS hides <kbd> hints on touch), window.ASTRO_INPUT, and an
// 'astro:input' event when it changes (web/i18n.js then re-renders the texts that have a `<key>_touch` variant).
(() => {
  'use strict';
  const root = document.documentElement;
  // Tools that load the page (tools/web/minigame-clips.mjs) may set window.ASTRO_INPUT_FORCE before it runs.
  const preset = ['touch', 'keys'].includes(window.ASTRO_INPUT_FORCE) ? window.ASTRO_INPUT_FORCE : null;
  const forced = /[?&]input=(touch|keys)\b/.exec(location.search)?.[1] || preset;
  let mode = forced || (window.matchMedia?.('(pointer: coarse)').matches ? 'touch' : 'keys');
  root.dataset.input = mode;

  function set(next) {
    if (forced || next === mode) return;
    mode = next;
    root.dataset.input = mode;
    window.dispatchEvent(new CustomEvent('astro:input', { detail: { mode } }));
  }
  const editable = el => !!el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));

  window.addEventListener('pointerdown', e => set(e.pointerType === 'mouse' ? 'keys' : 'touch'), true);
  // Typing in a field (a phone's on-screen keyboard included) says nothing about how the game is played.
  window.addEventListener('keydown', e => { if (!editable(e.target) && e.key !== 'Unidentified') set('keys'); }, true);

  window.ASTRO_INPUT = {
    get mode() { return mode; },
    get touch() { return mode === 'touch'; },
    forced,
  };
})();
