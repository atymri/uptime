// Unit tests for the pure pieces: USL curve, pricing, i18n, state shape.
// DOM stub first, then dynamic import (modules read document at load).
import { test } from 'node:test';
import assert from 'node:assert';
const noop = () => {};
const fakeEl = () => new Proxy({ style: {}, dataset: {}, classList: { toggle: noop, add: noop, remove: noop, contains: () => false },
  getContext: () => new Proxy({}, { get: () => noop }), addEventListener: noop,
  querySelector: () => fakeEl(), querySelectorAll: () => [], appendChild: noop,
  getBoundingClientRect: () => ({ width: 1000, height: 600 }), offsetWidth: 240 },
  { get: (t, k) => k in t ? t[k] : noop, set: (t, k, v) => (t[k] = v, true) });
globalThis.document = { getElementById: () => fakeEl(), querySelector: () => fakeEl(),
  querySelectorAll: () => [], addEventListener: noop, createElement: () => fakeEl(),
  documentElement: { dataset: { theme: 'dark' }, classList: { toggle: noop, contains: () => false }, lang: 'en' },
  body: { appendChild: noop } };
globalThis.window = globalThis;
globalThis.localStorage = { getItem: () => null, setItem: noop, removeItem: noop };
globalThis.matchMedia = () => ({ matches: false, addEventListener: noop });
globalThis.requestAnimationFrame = noop;
globalThis.devicePixelRatio = 1;

const { uslAt } = await import('../js/core.js');
const { price, newState, U, setS } = await import('../js/data.js');
const { t, setLang, digits } = await import('../js/locale.js');
const { computeStep } = await import('../js/engine.js');

test('USL: one server is 1x, scaling is sublinear and bends down', () => {
  assert.equal(uslAt(1), 1);
  assert.ok(uslAt(4) > 3 && uslAt(4) < 4);
  assert.ok(uslAt(16) > uslAt(32) && uslAt(32) > uslAt(128));
});

test('price: catalog prices, then undefined past the catalog (except infinite parts)', () => {
  assert.equal(price('cache', 0), U.cache.prices[0]);
  assert.equal(price('cache', U.cache.prices.length), undefined);
  assert.ok(price('h', 99) > price('h', 98)); // horizontal scaling never caps
  assert.equal(price('v', 5), undefined);     // Metal is the last size
});

test('newState: every field initialized, campaign starts with a server', () => {
  const s = newState(1);
  for (const k of ['mode','wave','t','money','spent','hp','served','failed','queue','L','P','pop','pos','m','spawn','ex','warm','latS','auto','down','dbDown','blame','cause','flash','story','open','next','reacted','crashed','hinted'])
    assert.ok(k in s, 'missing ' + k);
  assert.equal(s.L.v, 1);
  assert.equal(newState(0).L.v, 0);
  assert.ok(Object.keys(s.L).length >= 20);
});

test('i18n: keys resolve in both languages, args and digits localize', () => {
  setLang('en');
  assert.match(t('ui.wave'), /Wave/);
  setLang('fa');
  assert.match(t('ui.lockedWave', 3), /۳/);
  assert.equal(digits('wave 12'), 'wave ۱۲');
  setLang('en');
  assert.equal(digits('wave 12'), 'wave 12');
});

test('engine: one step from fresh state keeps metrics finite', () => {
  const s = newState(0); setS(s); // cap()/dbcap() read the module state
  const waveFn = () => ({ name: 'x', rps: 20, mix: [.7, .1, .1, .1, 0], q: 1, tip: '' });
  const ev = computeStep(s, 1 / 30, waveFn);
  assert.ok(Array.isArray(ev));
  for (const k of ['rps','lat','p50','p95','p99','cpu','udb','err'])
    assert.ok(Number.isFinite(s.m[k]), k + ' finite');
});
