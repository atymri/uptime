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
const { wave } = await import('../js/sim.js');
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

test('engine: dt=0 refresh shows paused upgrades without advancing the game', () => {
  const s = newState(0); setS(s);
  Object.assign(s, { wave: 7, t: 29.9, money: 500, hp: 64, served: 1000, failed: 50, queue: 120 });
  Object.assign(s.L, { lb: 1, cache: 1, q: 1, wk: 1 });
  const waveFn = () => ({ name: 'x', rps: 220, mix: [.5, .2, .1, .2, .1], q: 1, tip: '' });
  computeStep(s, 0, waveFn);
  // upgrade each kind of part the way a paused player would, one at a time
  // (all at once would confound it: a bigger balancer admits more traffic)
  const util = () => s.m.loads[0] / s.m.c;
  let before = util(); s.L.v++; computeStep(s, 0, waveFn);
  assert.ok(util() < before, 'server cools immediately');
  before = s.m.udb; s.L.db++; computeStep(s, 0, waveFn);
  assert.ok(s.m.udb < before, 'database load drops immediately');
  before = s.m.hit; s.L.cache++; computeStep(s, 0, waveFn);
  assert.ok(s.m.hit > before, 'cache hit rate rises immediately');
  before = s.m.lb; s.L.lb++; computeStep(s, 0, waveFn);
  assert.ok(s.m.lb < before, 'balancer load drops immediately');
  s.L.wk++;
  const ev = computeStep(s, 0, waveFn);
  assert.deepEqual(ev, []);
  assert.equal(s.t, 29.9); assert.equal(s.wave, 7);
  assert.equal(s.money, 500); assert.equal(s.hp, 64);
  assert.equal(s.served, 1000); assert.equal(s.failed, 50); assert.equal(s.queue, 120);
  for (const k of ['rps','lat','p95','cpu','udb','err','hit','conn'])
    assert.ok(Number.isFinite(s.m[k]), k + ' finite after dt=0');
});

test('region: price curve, and it lifts the load-balancer ceiling itself', () => {
  assert.equal(U.rg.unlock, 15);
  assert.equal(price('rg', 0), 1100);
  assert.equal(price('rg', 1), 1760);
  assert.ok(price('rg', 8) > price('rg', 7) * 1.5); // never caps, but each one bites more
  const s = newState(2); setS(s);
  Object.assign(s, { wave: 19, t: 10 });
  Object.assign(s.L, { v: 5, h: 10, lb: 3, cache: 3, db: 5 });
  const waveFn = () => wave(19);
  computeStep(s, 0, waveFn);
  assert.equal(s.m.lbCap, 700);            // the old hard ceiling
  s.L.rg = 1; computeStep(s, 0, waveFn);   // paused buy refreshes immediately
  assert.equal(s.m.lbCap, 1260);           // +80% of a full stack
  assert.equal(s.m.regM, 1.8);
  s.L.rg = 2; computeStep(s, 0, waveFn);
  assert.equal(s.m.lbCap, 1820);
});

test('endless schedule: generated themes, traffic keeps growing past wave 14', () => {
  const rps = n => wave(n).rps;
  assert.ok(rps(14) > 300 && rps(14) < 420);       // wave 15 continues from the campaign, no reset
  assert.ok(rps(20) > rps(14) && rps(30) > rps(20) && rps(40) > rps(30));
  assert.ok(wave(14).ex && wave(14).name);          // themed wave with extra traffic kinds
});

test('engine: one step from fresh state keeps metrics finite', () => {
  const s = newState(0); setS(s); // cap()/dbcap() read the module state
  const waveFn = () => ({ name: 'x', rps: 20, mix: [.7, .1, .1, .1, 0], q: 1, tip: '' });
  const ev = computeStep(s, 1 / 30, waveFn);
  assert.ok(Array.isArray(ev));
  for (const k of ['rps','lat','p50','p95','p99','cpu','udb','err'])
    assert.ok(Number.isFinite(s.m[k]), k + ' finite');
});
