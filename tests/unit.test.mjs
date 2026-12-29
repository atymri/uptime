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

const { uslAt } = await import('../src/js/core.js');
const { price, refund, newState, U, setS, breakerOpen } = await import('../src/js/data.js');
const { wave, nodes, spawn } = await import('../src/js/sim.js');
const { LEVEL2, LEVEL3, LEVEL7, storyLevelDef, storyReact, storyResult, storySetup, storyWave, storyTick } = await import('../src/js/levels.js');
const { t, setLang, digits } = await import('../src/js/locale.js');
const { computeStep, defend, forecastCap, resolveChoice } = await import('../src/js/engine.js');
const { CHAPTERS, chapterLevels } = await import('../src/js/chapters.js');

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
  for (const k of ['mode','wave','t','money','spent','hp','served','failed','queue','L','P','pop','pos','m','spawn','ex','warm','latS','auto','down','dbDown','blame','cause','flash','story','open','next','reacted','crashed','hinted','level','T','ceil','ceilPrev','pend','mit','chKey','phKey','partDown','flap','atk','atkIn','atkLast','stun','boost','bosses','blocked','missed','bossDone'])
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

test('boss schedule: five bosses on waves 20-40, then the cycle repeats harder', () => {
  const id = w => wave(w - 1).boss?.id || null;
  assert.deepEqual([20, 25, 30, 35, 40].map(id), ['viral', 'ddos', 'sale', 'chaos', 'slash']);
  assert.equal(id(19), null); assert.equal(id(21), null); assert.equal(id(24), null);
  assert.equal(id(45), 'viral'); assert.equal(wave(44).boss.lap, 1);
  assert.ok(wave(44).rps > wave(19).rps * 2); // lap pressure on top of traffic growth
  assert.equal(wave(19).boss.len, 48);        // 4 phases x 12 s
  assert.equal(wave(29).boss.len, 60);        // flash sale: 5 phases
  assert.equal(wave(34).boss.len, 60);        // chaos monkey: 4 phases x 15 s
});

test('incident cards: every answer has a short title and consequence in both languages', () => {
  const bosses = [19, 24, 29, 34, 39].map(w => wave(w).boss);
  const s = newState(0); setS(s); storySetup(6);
  bosses.push(storyWave().boss); s.story = false;
  for (const lang of ['fa', 'en']) {
    setLang(lang);
    for (const b of bosses) for (let q = 1; q <= b.qs; q++) for (let r = 0; r < 3; r++)
      for (const suffix of ['h', 'd']) {
        const key = `boss.${b.id}.q${q}.${r}.${suffix}`;
        assert.ok(t(key) && t(key) !== key, `missing ${lang} ${key}`);
      }
  }
});

test('boss fight: incident answers, defence taps, reward on clear', () => {
  const s = newState(2); setS(s);
  Object.assign(s, { wave: 19, t: 0, money: 3000, hp: 80, ceilPrev: 700 });
  Object.assign(s.L, { v: 5, h: 12, lb: 3, cache: 3, db: 5, rep: 3, shard: 3, cdn: 1, q: 1, wk: 5,
    rl: 1, cb: 1, ex: 3, cp: 4, gz: 1, idx: 1, sb: 2, hc: 2, si: 3, ws: 3, waf: 3, rg: 2 });
  let choices = 0, clears = 0, attacks = 0;
  for (let i = 0; i < 30 * 60 && s.wave == 19; i++) {
    const ev = computeStep(s, 1 / 30, wave);
    for (const e of ev) {
      if (e.type == 'choice') { choices++; assert.ok(resolveChoice(s, 0)); }
      if (e.type == 'atk') { attacks++; assert.ok(defend(s, e.k)); }
      if (e.type == 'boss-clear') clears++;
      assert.notEqual(e.type, 'lose');
    }
    s.P.length = 0;
  }
  assert.equal(choices, 3);          // one incident per phase after the warm-up
  assert.ok(attacks >= 3);           // the boss aimed at parts between phases
  assert.equal(clears, 1);
  assert.equal(s.bosses, 1);
  assert.equal(s.wave, 20);          // rolled into wave 21
  assert.ok(s.hp > 80);              // +20 budget on clear (capped at 100)
});

test('chaos monkey: servers flap for 60 s, down servers serve nothing, good answer stops it', () => {
  const s = newState(0); setS(s);
  Object.assign(s, { wave: 34, t: 0, money: 9000, hp: 100, ceilPrev: 900, ceil: 900 });
  Object.assign(s.L, { v: 5, h: 11, lb: 3, cache: 3, db: 5, rep: 3, shard: 3, cdn: 1, q: 1, wk: 5,
    rl: 1, cb: 1, ex: 3, cp: 4, gz: 1, idx: 1, sb: 2, hc: 2, si: 3, ws: 3, waf: 3, rg: 2 });
  const seen = new Set(); let multi = 0, downSteps = 0, clears = 0;
  for (let i = 0; i < 30 * 75 && s.wave == 34; i++) {
    const ev = computeStep(s, 1 / 30, wave);
    for (const e of ev) {
      if (e.type == 'choice') resolveChoice(s, 1);       // half a fix: monkey keeps going
      if (e.type == 'atk') defend(s, e.k);
      if (e.type == 'boss-clear') clears++;
      assert.notEqual(e.type, 'lose');
    }
    const down = s.m.down || [];
    down.forEach(i2 => seen.add(i2));
    if (down.length >= 2) multi++;
    if (down.length) downSteps++;
    s.P.length = 0;
  }
  assert.equal(clears, 1);                              // survivable with ok answers + defence
  assert.ok(seen.size >= 6, 'many different servers flapped: ' + seen.size);
  assert.ok(multi > 0, 'sometimes a few servers are down at once');
  assert.ok(downSteps > 30 * 10, 'flapping spans the fight, down steps: ' + downSteps);
  // a down server's share is lost without health checks, rerouted with them
  const s2 = newState(0); setS(s2);
  Object.assign(s2, { wave: 34, t: 20, money: 9000, hp: 100, ceilPrev: 400, ceil: 400 });
  Object.assign(s2.L, { v: 5, h: 11, lb: 3, cache: 3, db: 5, rep: 3, shard: 3, q: 1, wk: 5, cp: 4, rg: 2, hc: 2 });
  s2.mit = { key: '34:1', r: 'ok' }; s2.chKey = '34:1';
  s2.flap = { list: [{ i: 3, since: -10, until: 1e9 }], next: 1e9, shoutAt: 1e9 };
  computeStep(s2, 0, wave);
  const withHc = s2.m.err, loadWithHc = Math.max(...s2.m.loads);
  assert.equal(s2.m.loads[3], 0, 'health check: dead server gets no share');
  s2.L.hc = 0; computeStep(s2, 0, wave);
  assert.ok(s2.m.loads[3] > 0, 'no health check: share still aimed at the dead server');
  assert.ok(s2.m.err > withHc, 'no health check: dead share becomes errors');
  assert.ok(loadWithHc > Math.max(...s2.m.loads), 'health check: survivors carry the extra load');
  // good answer: monkey stops for that phase and servers reconnect
  s2.L.hc = 2; s2.mit = { key: '34:1', r: 'good' };
  computeStep(s2, 1 / 30, wave);
  assert.deepEqual(s2.flap.list, []);
  assert.deepEqual(s2.m.down, []);
});

test('boss incident: wrong answer costs budget and coins, dt=0 asks nothing', () => {
  const s = newState(2); setS(s);
  Object.assign(s, { wave: 19, t: 12, money: 1000, hp: 90, ceilPrev: 700 });
  Object.assign(s.L, { v: 5, h: 8, lb: 3, cache: 2, db: 4, rg: 1 });
  assert.deepEqual(computeStep(s, 0, wave), []); // paused refresh never opens an incident
  assert.equal(s.pend, null);
  const ev = computeStep(s, 1 / 30, wave);
  assert.ok(ev.some(e => e.type == 'choice'));
  assert.ok(resolveChoice(s, 2));
  assert.ok(Math.abs(s.hp - 70) < .1, 'wrong answer: -20 budget');
  assert.ok(s.money < 950, 'wrong answer: -10% coins');
  assert.equal(resolveChoice(s, 0), false); // nothing pending any more
});

test('regions + bosses: max build passes wave 27, ceiling is far later', () => {
  const s = newState(2); setS(s);
  Object.assign(s, { wave: 14, money: 1e9, hp: 100 });
  Object.assign(s.L, { v: 5, h: 15, lb: 3, cache: 3, db: 5, rep: 3, shard: 3, cdn: 1, q: 1, wk: 5,
    rl: 1, cb: 1, ex: 3, cp: 4, gz: 1, idx: 1, sb: 2, hc: 2, si: 3, ws: 3, waf: 3, rg: 3 });
  let lostWave = null, passed27 = false;
  for (let i = 0; i < 30 * 30 * 60 && !lostWave; i++) {
    // keep buying regions like a rich late-game player would
    if (s.money > 1e8 && s.wave % 5 == 4 && s.t < .1) s.L.rg = Math.min(8, s.L.rg + 1);
    const ev = computeStep(s, 1 / 30, wave);
    for (const e of ev) {
      if (e.type == 'choice') resolveChoice(s, 0);
      if (e.type == 'atk') defend(s, e.k);
      if (e.type == 'wave-start' && s.wave >= 27) passed27 = true;
      if (e.type == 'lose') lostWave = s.wave + 1;
    }
    s.P.length = 0;
  }
  assert.ok(passed27, 'max build with regions gets past wave 27');
  assert.ok(lostWave && lostWave > 40 && lostWave <= 75, 'new ceiling wave: ' + lostWave);
});

test('story final level: the whole level is a boss fight with dialogue', () => {
  const s = newState(0); setS(s); storySetup(6);
  assert.equal(s.level, 6);
  assert.ok(s.L.rg >= 1 && s.L.shard >= 1);          // grown-up stack, region running
  const w = storyWave();
  assert.ok(w.boss, 'level 7 wave is a boss, not a normal wave');
  assert.equal(w.boss.id, 'db7');
  assert.equal(w.boss.len, 60);                       // 5 phases x 12 s
  assert.equal(w.boss.qs, 4);                         // 4 incident questions
  assert.deepEqual(w.boss.ph.map(p => p.fx.join('+')),
    ['', 'stampede', 'rowlock', 'hotkey+rowlock', 'dbdown+hotkey']);
  assert.ok(LEVEL7.intro.length >= 3);                // Bit still talks
  let choices = 0;
  for (let i = 0; i < 30 * 70 && !s.bossDone; i++) {
    const ev = computeStep(s, 1 / 30, storyWave);
    for (const e of ev) {
      if (e.type == 'choice') { choices++; resolveChoice(s, 0); }
      if (e.type == 'atk') defend(s, e.k);
      assert.notEqual(e.type, 'lose');
    }
    s.P.length = 0;
  }
  assert.equal(choices, 4);
  assert.ok(s.bossDone);
  assert.equal(s.bosses, 1);
  assert.equal(storyTick().type, 'done');
  // level 1 is untouched: still a normal story wave
  const s1 = newState(0); setS(s1); storySetup(0);
  assert.equal(storyWave().boss, undefined);
});

test('engine: one step from fresh state keeps metrics finite', () => {
  const s = newState(0); setS(s); // cap()/dbcap() read the module state
  const waveFn = () => ({ name: 'x', rps: 20, mix: [.7, .1, .1, .1, 0], q: 1, tip: '' });
  const ev = computeStep(s, 1 / 30, waveFn);
  assert.ok(Array.isArray(ev));
  for (const k of ['rps','lat','p50','p95','p99','cpu','udb','err'])
    assert.ok(Number.isFinite(s.m[k]), k + ' finite');
});

test('breaker: sits in the circuit before the database and sheds failures there', () => {
  const s = newState(0); setS(s);
  Object.assign(s.L, { h: 2, lb: 1, cache: 1, cb: 1 });
  const N = nodes();
  assert.ok(N.cb, 'breaker is a scene node, not a corner module');
  assert.ok(N.cb[0] > N.a0[0] && N.cb[0] < N.db[0], 'breaker between servers and database');
  assert.equal(N.cb[1], N.db[1], 'breaker on the database row, in the wire');
  // database fully overloaded: every request would fail at the db, so the
  // breaker must turn all of them back at itself with a 503 — none may
  // travel the broken wire to the database
  s.m = { mix: [1, 0, 0, 0, 0], xs: [0, 0, 0], loads: [10, 10, 10], p50: 100, aok: 1, dok: 0, hit: 0, admit: 1, udb: 2 };
  assert.ok(breakerOpen(), 'overloaded database trips the breaker');
  for (let i = 0; i < 200; i++) spawn();
  const shed = s.P.filter(p => p.path[p.path.length - 1] == 'cb');
  assert.ok(shed.length > 40, 'failures shed at the breaker, got ' + shed.length);
  assert.ok(shed.every(p => p.code == 503), 'shed requests reply 503 from the breaker');
  assert.ok(!s.P.some(p => p.path.includes('db')), 'no failing request reaches the database');
});

test('breaker: database down trips it even at low load, nothing reaches the db', () => {
  const s = newState(0); setS(s);
  Object.assign(s.L, { h: 2, lb: 1, cache: 1, cb: 1, q: 1 });
  // database crashed but utilization is low: the breaker must still read
  // open (blade, label and wire all key off breakerOpen)
  s.dbDown = { age: 0 };
  s.m = { mix: [.4, .15, .1, .15, .2], xs: [0, 0, 0], loads: [10, 10, 10], p50: 100, aok: 1, dok: 1, hit: 0, admit: 1, udb: .4 };
  assert.ok(breakerOpen(), 'dead database trips the breaker');
  for (let i = 0; i < 500; i++) spawn();
  assert.ok(!s.P.some(p => p.path.includes('db')), 'no request reaches the dead database, queue jobs included');
  const shed = s.P.filter(p => !p.bg && p.path[p.path.length - 1] == 'cb');
  assert.ok(shed.length > 100 && shed.every(p => p.code == 503), 'the 503 comes back from the breaker itself');
  // healthy again: breaker closes and requests flow to the database
  s.dbDown = null; s.P = [];
  s.m = { ...s.m, udb: .5 };
  assert.ok(!breakerOpen(), 'healthy database closes the breaker');
  for (let i = 0; i < 200; i++) spawn();
  assert.ok(s.P.some(p => p.path.includes('db')), 'closed breaker lets requests through');
  assert.ok(!s.P.some(p => p.code == 503 && p.path[p.path.length - 1] == 'cb'), 'closed breaker sheds nothing');
  // reads survive a dead primary on a replica, bypassing it entirely
  Object.assign(s.L, { rep: 1 }); s.dbDown = { age: 0 }; s.P = [];
  s.m = { ...s.m, mix: [1, 0, 0, 0, 0] };
  for (let i = 0; i < 100; i++) spawn();
  assert.ok(s.P.length && s.P.every(p => !p.path.includes('db')), 'replica reads never touch the dead primary');
  assert.ok(s.P.some(p => p.path.includes('r0') && p.code == 0), 'replica reads succeed');
});

test('chapters: eight book-based chapters, 34 levels, only chapter 1 open', () => {
  assert.equal(CHAPTERS.length, 8);
  assert.equal(chapterLevels(), 34);
  assert.deepEqual(CHAPTERS.map(c => c.levels), [7, 5, 5, 4, 3, 3, 4, 3]);
  assert.deepEqual(CHAPTERS.filter(c => c.open).map(c => c.id), ['first-shift']);
  assert.deepEqual(CHAPTERS.map(c => c.volume), [1, 1, 1, 1, 2, 2, 2, 2]);
  for (const lang of ['fa', 'en']) {
    setLang(lang);
    CHAPTERS.forEach((c, i) => {
      assert.notEqual(t(`chapter.${i + 1}.title`), `chapter.${i + 1}.title`);
    });
    assert.notEqual(t('ui.bookCredit'), 'ui.bookCredit');
    assert.notEqual(t('ui.bookRepo'), 'ui.bookRepo');
  }
  setLang('en');
});

test('chapter catalog: volume 1 chapters 2-3 list every locked level bilingually', () => {
  for (const chapter of CHAPTERS.slice(1, 3)) {
    assert.equal(chapter.catalog.length, chapter.levels);
    assert.equal(chapter.open, false);
    for (const level of chapter.catalog) {
      assert.ok(level.book >= chapter.book[0] && level.book <= chapter.book[1]);
      assert.equal(level.title.length, 2); assert.ok(level.title.every(Boolean));
      assert.equal(level.mechanic.length, 2); assert.ok(level.mechanic.every(Boolean));
    }
  }
});

test('chapter catalog: chapter 4 completes volume 1 without opening it', () => {
  const chapter = CHAPTERS[3];
  assert.equal(chapter.open, false);
  assert.equal(chapter.catalog.length, 4);
  assert.deepEqual(chapter.catalog.map(l => l.book), [14, 14, 15, 16]);
  assert.ok(chapter.catalog.every(l => l.title.every(Boolean) && l.mechanic.every(Boolean)));
  assert.equal(CHAPTERS.slice(1, 4).reduce((n, c) => n + c.catalog.length, 0), 14);
});

test('chapter catalog: chapters 5-6 cover volume 2 chapters 1-6', () => {
  for (const chapter of CHAPTERS.slice(4, 6)) {
    assert.equal(chapter.open, false);
    assert.equal(chapter.catalog.length, chapter.levels);
    assert.ok(chapter.catalog.every(l => l.book >= chapter.book[0] && l.book <= chapter.book[1]));
    assert.ok(chapter.catalog.every(l => l.title.every(Boolean) && l.mechanic.every(Boolean)));
  }
});

test('chapter catalog: all 27 future levels are specified and locked', () => {
  const future = CHAPTERS.slice(1);
  assert.equal(future.reduce((n, c) => n + c.catalog.length, 0), 27);
  assert.ok(future.every(c => !c.open && c.catalog.length === c.levels));
  assert.ok(future.every(c => c.catalog.every(l =>
    l.book >= c.book[0] && l.book <= c.book[1] &&
    l.title.length === 2 && l.title.every(Boolean) &&
    l.mechanic.length === 2 && l.mechanic.every(Boolean))));
});

test('story level 2: estimation beats talk before the surge, autoscaler unlocks at the TV beat', () => {
  const s = newState(0); setS(s); storySetup(1);
  assert.equal(s.level, 1);
  assert.equal(storyLevelDef(1), LEVEL2);
  assert.deepEqual(s.open, LEVEL2.open);
  assert.ok(!s.open.includes('ex'), 'autoscaler locked until the TV beat');
  assert.ok(s.est && s.est.bonus == 0, 'estimate tracking armed');
  for (const b of LEVEL2.beats) {
    assert.ok(b.forecast > 0, b.id + ' carries a forecast');
    if (b.id != 'quiet') assert.ok(b.talk < b.at, b.id + ': Bit talks before traffic jumps');
  }
  const tv = LEVEL2.beats.find(b => b.id == 'tv');
  assert.deepEqual(tv.open, ['ex']);
  // level 1 and the boss keep their old shape: no estimate tracking
  const s1 = newState(0); setS(s1); storySetup(0);
  assert.equal(s1.est, null);
  const s7 = newState(0); setS(s7); storySetup(6);
  assert.equal(s7.est, null);
});

test('story level 2: forecast capacity is the real engine capacity and moves with purchases', () => {
  const s = newState(0); setS(s); storySetup(1);
  const viral = LEVEL2.beats[0];
  const bare = forecastCap(s, viral.forecast, viral.mix);
  assert.ok(bare < viral.forecast * .5, 'bare build far under forecast: ' + bare);
  Object.assign(s.L, { cdn: 1, cache: 1, v: 2 }); s.warm = 2.5;
  const right = forecastCap(s, viral.forecast, viral.mix);
  assert.ok(right > viral.forecast && right < viral.forecast * 1.3,
    'right-sized build lands in the green band: ' + right);
  // autoscaler capacity counts at the TV forecast once unlocked and bought
  Object.assign(s.L, { db: 1 });
  const tv = LEVEL2.beats.find(b => b.id == 'tv');
  const before = forecastCap(s, tv.forecast, tv.mix);
  s.L.ex = 2;
  const after = forecastCap(s, tv.forecast, tv.mix);
  assert.ok(before < tv.forecast * .92 && after > tv.forecast * .92,
    'autoscaler crosses the forecast line: ' + before + ' -> ' + after);
});

test('story level 2: right-sized estimate earns the savings bonus, under/over/quiet are scored', () => {
  // drive the whole level with the right-sized autoscaler plan from simulation
  const s = newState(0); setS(s); storySetup(1);
  const plan = { viral: ['cdn', 'cache', 'v', 'v'], reserve: ['db'], tv: ['ex', 'ex'], quiet: [], dinner: ['q', 'wk'] };
  let done = false;
  for (let i = 0; i < 30 * 300 && !done; i++) {
    const ev = computeStep(s, 1 / 30, storyWave);
    assert.ok(!ev.some(e => e.type == 'lose'), 'right-sized player never loses');
    const e = storyTick();
    if (e?.type == 'talk') for (const k of plan[e.beat.id] || []) {
      const p = price(k, s.L[k]); assert.ok(p != null && s.money >= p && s.open.includes(k), 'can buy ' + k);
      s.money -= p; s.spent += p; s.L[k]++; if (k == 'cache') s.warm = 2.5;
    }
    if (e?.type == 'done') done = true;
    s.P.length = 0;
  }
  assert.ok(done && s.hp > 90, 'clean win, hp ' + s.hp);
  assert.equal(s.est.bonus, 120, 'four right-sized peaks x 30 savings bonus');
  assert.ok(s.est.maxPeak >= 190 && s.est.maxPeakCap > 160, 'peak vs capacity recorded');
  const res = storyResult();
  assert.ok(res.lines[1][0].includes('۱۹۰') && res.lines[1][1].includes('190'),
    'result quotes the real peak in both languages');
  // idle player loses on the first surge
  const idle = newState(0); setS(idle); storySetup(1);
  let lost = false;
  for (let i = 0; i < 30 * 120 && !lost; i++) {
    if (computeStep(idle, 1 / 30, storyWave).some(e => e.type == 'lose')) lost = true;
    storyTick(); idle.P.length = 0;
  }
  assert.ok(lost, 'doing nothing loses');
  // fabricated verdicts: over-bought and quiet-heavy reactions quote numbers
  const o = newState(0); setS(o); storySetup(1);
  o.est.last = { id: 'tv', forecast: 190, peak: 190, peakCap: 300, ratio: 1.58, failed: 0,
    lostShare: 0, hpDelta: 0, verdict: 'over', bonus: 0, upkeep: 2 };
  assert.ok(storyReact('tv')[1].includes('300'), 'over reaction quotes capacity');
  o.est.last = { id: 'quiet', forecast: 35, peak: 35, peakCap: 245, ratio: 7, failed: 0,
    lostShare: 0, hpDelta: 0, verdict: 'heavy', bonus: 0, upkeep: 1.6, quietUpkeep: 47 };
  o.est.quietUpkeep = 47;
  assert.ok(storyReact('quiet')[1].includes('47'), 'quiet reaction quotes quiet upkeep');
});

test('story level 3: herd beats spike in 3s, first goal warns live, second does not', () => {
  const s = newState(0); setS(s); storySetup(2);
  assert.equal(s.level, 2);
  assert.equal(storyLevelDef(2), LEVEL3);
  assert.ok(s.match && s.match.score == 0, 'match tracking armed');
  assert.equal(s.est, null, 'no forecast gauge in the derby');
  const [attack, goal1, varBeat, goal2] = LEVEL3.beats;
  assert.equal(goal1.ramp, 3); assert.equal(goal2.ramp, 3);
  assert.ok(goal1.live && goal1.warn > 0 && goal1.talk == goal1.at - goal1.warn,
    'first goal: live countdown before the spike');
  assert.ok(goal2.live && !goal2.warn && goal2.talk == goal2.at,
    'second goal: no warning at all');
  assert.ok(goal2.rps > goal1.rps && goal1.rps > attack.rps * 1.8, 'spikes dwarf the attack');
  // traffic really jumps inside the 3 second ramp and falls after the hold
  s.t = goal1.at; const before = storyWave().rps;
  s.t = goal1.at + 3; const peak = storyWave().rps;
  s.t = goal1.at + 3 + goal1.fall.hold + goal1.fall.dur; const after = storyWave().rps;
  assert.ok(peak >= goal1.rps && peak > before * 1.5, 'herd lands in 3s: ' + before + ' -> ' + peak);
  assert.ok(after < peak * .8, 'surge falls again: ' + after);
  assert.ok(varBeat.rps < goal1.rps, 'VAR is sustained, not a spike');
});

test('story level 3: both routes win, idle and sell-everything lose, goals are measured', () => {
  const drive = (plan, sellAfterGoal1 = false) => {
    const s = newState(0); setS(s); storySetup(2);
    const buy = k => { const p = price(k, s.L[k]);
      assert.ok(p != null && s.money >= p && s.open.includes(k), 'can buy ' + k);
      s.money -= p; s.spent += p; s.L[k]++; if (k == 'cache') s.warm = 2.5; };
    (plan.start || []).forEach(buy);
    let pending = [], buyAt = 0, lost = false, done = false;
    for (let i = 0; i < 30 * 300 && !done && !lost; i++) {
      if (computeStep(s, 1 / 30, storyWave).some(e => e.type == 'lose')) lost = true;
      const e = storyTick();
      if (e && (e.type == 'talk' || e.type == 'live')) pending.push(...(plan[e.beat.id] || []));
      if (pending.length && s.t >= buyAt) { const k = pending[0], p = price(k, s.L[k]);
        if (p != null && s.money >= p) { buy(k); pending.shift(); buyAt = s.t + .5; } }
      if (sellAfterGoal1 && e?.type == 'react' && e.beat.id == 'goal1')
        for (const k of Object.keys(s.L)) while (s.L[k] > 0) { s.money += refund(k); s.L[k]--; }
      if (e?.type == 'done') done = true;
      s.P.length = 0;
    }
    return { s, lost, done };
  };
  const cacheRoute = drive({ start: ['cdn', 'cache', 'v'], attack: ['v', 'db', 'lb'],
    goal1: ['v', 'lb'], var: ['h', 'q', 'wk', 'db', 'wk'] });
  assert.ok(cacheRoute.done && !cacheRoute.lost && cacheRoute.s.hp > 80,
    'cache/CDN route wins, hp ' + cacheRoute.s.hp);
  assert.ok(cacheRoute.s.match.goals.goal1.lostShare < .05, 'ready build: first goal seen live');
  const queueRoute = drive({ start: ['v', 'h', 'lb', 'q'], attack: ['wk', 'db', 'lb'],
    goal1: ['v', 'h'], var: ['wk', 'db', 'cache', 'cdn'] });
  assert.ok(queueRoute.done && !queueRoute.lost && queueRoute.s.hp > 90,
    'server/queue route wins, hp ' + queueRoute.s.hp);
  const res = storyResult();
  assert.equal(res.stars, 3, 'third star: high health and <5% lost at both goals');
  assert.ok(res.lines[1][0].includes('۲۴۰') && res.lines[1][1].includes('240'),
    'result quotes the real first peak in both languages');
  const idle = drive({});
  assert.ok(idle.lost, 'doing nothing loses');
  const sold = drive({ start: ['cdn', 'cache', 'v'], attack: ['v', 'db', 'lb'],
    goal1: ['v', 'lb'], var: [] }, true);
  assert.ok(sold.lost, 'selling everything after the first goal loses the second');
  const scaler = drive({ start: ['ex', 'ex', 'v'], attack: ['ex'], goal1: [], var: ['ex'] });
  assert.ok(scaler.lost, 'auto-scaler alone wakes too late for a 3s herd');
});
