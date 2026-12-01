import test from 'node:test';
import assert from 'node:assert/strict';
import { createModerator } from '../moderation.mjs';
import { openDatabase } from '../db.mjs';

test('moderation: censors PT/EN/ES profanity, leet-speak, and accents with ***', () => {
  const mod = createModerator();
  const r1 = mod.censorChat('Olá porra, isso é f0d4 demais!');
  assert.equal(r1.censored, true);
  assert.equal(r1.text, 'Olá ***, isso é *** demais!');

  const r2 = mod.censorChat('What the fuuuuck?!');
  assert.equal(r2.censored, true);
  assert.equal(r2.text, 'What the ***?!');

  const r3 = mod.censorChat('Tudo certo comandante Helena!');
  assert.equal(r3.censored, false);
  assert.equal(r3.text, 'Tudo certo comandante Helena!');
});

test('moderation: blocks reserved and profane names, respects allowlist', () => {
  const db = openDatabase(':memory:');
  db.addFilterWord('spacebad', 'block');
  db.addFilterWord('porra', 'allow');
  const mod = createModerator({ db });

  assert.equal(mod.checkName('Admin').ok, false);
  assert.equal(mod.checkName('Moderador').ok, false);
  assert.equal(mod.checkName('spacebad').ok, false);
  assert.equal(mod.checkName('porra').ok, true); // allowlisted
  assert.equal(mod.checkName('Helena Silva').ok, true);
  db.close();
});
