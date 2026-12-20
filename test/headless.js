// test/headless.js: run the game engine in Node with a tiny DOM stub, no browser, no npm.
// Usage: node test/headless.js [seed]     (exit code 0 = all checks passed)
//
// Checks:
//   1. the USL curve is finite and saturates (more servers are not linear speedup)
//   2. an unprovisioned cluster loses (the SLO error budget can actually drain)
//   3. a sane build order survives all 14 campaign waves on the given seed
//   4. no metric ever turns NaN / Infinity along the way
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const seed = Number(process.argv[2]) || 12345;

const noop = () => {};
const fakeEl = () => new Proxy({ style: {}, dataset: {}, classList: { toggle: noop, add: noop, remove: noop },
  getContext: () => new Proxy({}, { get: () => noop }),
  addEventListener: noop, querySelector: () => fakeEl(), querySelectorAll: () => [],
  getBoundingClientRect: () => ({ width: 1000, height: 600 }),
  appendChild: noop, remove: noop, focus: noop, closest: () => null,
  textContent: '', innerHTML: '', value: '', offsetWidth: 240 },
  { get: (t, k) => k in t ? t[k] : noop, set: (t, k, v) => (t[k] = v, true) });

const sandbox = {
  console, Math, Date, JSON, Object, Array, Number, String, Boolean, Set, Map, Proxy,
  isNaN, isFinite, parseFloat, parseInt, setTimeout: noop, clearTimeout: noop,
  requestAnimationFrame: noop, devicePixelRatio: 1,
  localStorage: { getItem: () => null, setItem: noop, removeItem: noop },
  matchMedia: () => ({ matches: false }),
  document: {
    getElementById: () => fakeEl(),
    querySelector: () => fakeEl(),
    querySelectorAll: () => [],
    addEventListener: noop,
    documentElement: { dataset: { theme: 'dark' }, classList: { toggle: noop }, lang: 'en' },
    body: { appendChild: noop },
    createElement: () => fakeEl(),
  },
  MutationObserver: class { observe(){} disconnect(){} },
};
sandbox.window = sandbox;
vm.createContext(sandbox);

for (const f of ['core.js','rng.js','locales/en.js','locales/fa.js','locale.js','data.js','i18n.js','engine.js','sim.js']) {
  const code = fs.readFileSync(path.join(ROOT, 'js', f), 'utf8');
  try { vm.runInContext(code, sandbox, { filename: f }); }
  catch (e) { console.error('LOAD FAIL', f, e.message); process.exit(1); }
}

// The scripts declare `const`/`let` in the sandbox's global lexical scope, which vm does not
// expose as properties. So we ask the sandbox to evaluate small expressions instead.
const run = code => vm.runInContext(code, sandbox);

let fails = 0;
const check = (ok, msg) => { console.log((ok ? 'ok   ' : 'FAIL ') + msg); if (!ok) fails++; };

// 1. USL sanity: 1 server = 1, and beyond the peak more servers make things worse
// uslAt(n) IS the cluster effective capacity in units of one server: Cap(n) = n / (1 + a(n-1) + b*n(n-1)).
// With a=0.05, b=0.004 the prompt's table says 1 -> 1.0, 4 -> 3.3, 8 -> 5.1, 16 -> 5.9 (peak), 32 -> 4.9.
const usl = JSON.parse(run(`JSON.stringify([1,4,8,16,32,64,128,400].map(n => [n, +uslAt(n).toFixed(2)]))`));
const U = Object.fromEntries(usl);
const peakE = Math.max(...usl.map(x => x[1]));
check(U[1] === 1, 'USL: 1 server = 1x effective');
check(U[4] > 3 && U[4] < 4 && U[8] < 8 && U[8] > U[4], `USL: sublinear (4 servers ${U[4]}x, 8 ${U[8]}x)`);
check(U[16] >= peakE - .05 && U[16] > U[32] && U[32] > U[64] && U[64] > U[128] && U[128] > U[400],
  `USL: peaks near 16 and bends down (16 ${U[16]}x, 32 ${U[32]}x, 64 ${U[64]}x, 400 ${U[400]}x)`);

const FRESH = `S = {mode:0,wave:0,t:0,money:90,hp:100,served:0,failed:0,queue:0,latS:[],
  L:Object.fromEntries(Object.keys(U).map(k=>[k,0])),P:[],pop:{},m:{},spawn:0,ex:0,warm:0};`;
const METRICS = ['lat','p50','p95','p99','rps','err','thr','cpu','udb','hit','conn','lb','usl'];

function waveRun({ plan, bot, label, maxWaves }) {
  let steps = 0, bad = 0, lost = false, won = false, waves = 0;
  for (let w = 0; w < maxWaves && !lost && !won; w++) {
    if (run('S.wave') !== w) break;
    if (plan) {
      const skipped = [];
      for (const k of plan[w] || []) {
        const r = run(`(()=>{const k=${JSON.stringify(k)};if(!unlocked(k))return 'locked';if(k=='wk'&&!S.L.q)return 'noq';
          if(k=='hc'&&!S.L.lb)return 'nolb';const p=price(k,S.L[k]);if(p==null)return 'max';
          if(S.money<p)return 'cost '+p+' have '+(S.money|0);S.money-=p;S.L[k]++;if(k=='cache')S.warm=2.5;return 'ok'})()`);
        if (r !== 'ok') skipped.push(k + ':' + r);
      }
      if (skipped.length) console.log(`     wave ${w + 1} skipped: ${skipped.join(', ')}`);
    }
    for (let i = 0; i < 30 * 180 && !lost && !won; i++) {
      if (run('S.wave') !== w) break;
      if (bot && run('!!S.pend')) run(`resolveChoice(S, ${bot.pick ?? 0})`);   // answer boss incidents: 0 best, 1 half, 2 wrong
      if (bot && bot.abil && run('!!S.atk')) run('defend(S, S.atk.k)');   // an attentive player taps the targeted part in time
      if (bot && i % Math.round(bot.period * 30) === 0) run(`BOT(${bot.max}, ${!!bot.abil})`);
      // keep the particle list tiny; sim.spawn is not called here, but queue cleanup is still exercised
      const ev = run('computeStep(S, 1/30, wave)');
      steps++;
      for (const e of ev) {
        if (e.type === 'lose') lost = true;
        if (e.type === 'win') won = true;
        if (e.type === 'wave-start') {
          waves++;
          if (process.env.TRACE) console.log('       -> wave', run('S.wave') + 1, 'money', run('S.money') | 0, 'hp', run('S.hp') | 0, run('JSON.stringify(Object.fromEntries(Object.entries(S.L).filter(e=>e[1])))'));
        }
      }
      const m = JSON.parse(run(`JSON.stringify(S.m)`));
      if (process.env.TRACE && i % 60 === 0 && run('S.wave') >= Number(process.env.TRACE) - 1) { const q = run('S'); console.log('         t=' + q.t.toFixed(0), 'hp', q.hp.toFixed(0), 'rps', m.rps.toFixed(0), 'cpu', m.cpu.toFixed(2), 'udb', m.udb.toFixed(2), 'ur', m.ur.toFixed(2), 'wdb', m.wdb.toFixed(2), 'err', m.err.toFixed(3), 'thr', m.thr.toFixed(2), 'p95', m.p95.toFixed(0), 'conn', m.conn.toFixed(2), 'lb', m.lb.toFixed(2), 'cause', q.cause, 'money', q.money | 0, 'ceil', q.ceil | 0, 'prev', q.ceilPrev | 0); }
      if (METRICS.some(k => typeof m[k] !== 'number' || !Number.isFinite(m[k]))) {
        bad++; if (bad < 4) console.log(`     non-finite metric at step ${steps}:`, JSON.stringify(m));
      }
      if (run('S.P.length') > 0) run('S.P.length = 0');
    }
  }
  console.log(`     ${label}: wave ${run('S.wave') + 1}, hp ${run('S.hp').toFixed(0)}, money ${run('S.money') | 0}, waves ${waves}, steps ${steps}${lost ? ', LOST' : ''}${won ? ', WON' : ''}`);
  return { steps, bad, lost, won, waves };
}


// A "player" that watches the panels: every few seconds it buys what the metrics call for,
// and otherwise buys the next useful part. `max` = purchases per decision.
run(`globalThis.BOT = function (max, abil) {
  const L = S.L, m = S.m || {};
  const buy = k => {
    if (!unlocked(k) || (k == 'wk' && !L.q) || (k == 'hc' && !L.lb)) return false;
    const p = price(k, L[k]); if (p == null || S.money < p) return false;
    S.money -= p; L[k]++; if (k == 'cache') S.warm = 2.5; return true;
  };
  const urgent = [];
  if ((m.cpu || 0) > .75) urgent.push(L.v < 5 ? 'v' : 'h');
  if (L.lb && (m.lb || 0) > .8) urgent.push('lb');
  if ((m.udb || 0) > .7) {
    if ((m.wdb || 0) >= (m.ur || 0)) urgent.push('db'); else urgent.push('cache', 'idx', 'rep', 'db');
    urgent.push('db');
  }
  if ((m.conn || 0) > .85) urgent.push('cp');
  // endless era: once a single region is maxed out, regions are the only way to raise the ceilings
  if (unlocked('rg') && (((m.lb || 0) > .85 && L.lb >= 3) || (m.cpu || 0) > .9 || (m.udb || 0) > .9)) urgent.push('rg');
  if (L.q && S.queue > 60) urgent.push('wk');
  if ((m.us || 0) > .8) urgent.push('si');
  if ((m.uw || 0) > .8) urgent.push('ws');
  if ((m.thr || 0) > .03 && !L.rl) urgent.push('rl');
  const growth = ['lb', 'cache', 'rl', 'db', 'rep', 'cdn', 'q', 'wk', 'idx', 'cp', 'ex', 'shard', 'si', 'ws', 'waf', 'gz', 'cb', 'sb', 'hc', 'rg'];
  let n = 0;
  let saving = false;
  for (const k of urgent) { if (n >= max) break; if (buy(k)) n++; else if (unlocked(k) && price(k, L[k]) != null) { saving = true; break; } }
  // nothing pressing: buy parts the new wave unlocked (one level of each), keep a small cash buffer
  for (const k of growth) { if (saving || n >= max) break; if (!L[k] && S.money > (price(k, 0) || 1e9) + 40 && buy(k)) n++; }
};`);

// 2. no parts bought: must lose, and must not emit non-finite values
run(`rngSeed(${seed});` + FRESH);
const idle = waveRun({ plan: null, label: 'no purchases', maxWaves: 14 });
check(idle.lost && !idle.won, 'unprovisioned cluster loses inside the campaign');
check(idle.bad === 0, 'unprovisioned run has no NaN/Infinity metrics');

// 3. campaigns played by the bot: an attentive player (decides every 2 s) and a lazy one (every 10 s, 1 purchase)
run(`rngSeed(${seed});` + FRESH);
const good = waveRun({ bot: { period: 2, max: 3 }, label: `attentive player, seed ${seed}`, maxWaves: 14 });
check(good.won && !good.lost, `attentive player wins the campaign on seed ${seed}`);
check(good.waves === 13, '13 wave-start events emitted before the final wave ends in a win');
check(good.bad === 0, 'campaign run has no NaN/Infinity metrics');
run(`rngSeed(${seed});` + FRESH);
const lazy = waveRun({ bot: { period: 10, max: 1 }, label: `lazy player, seed ${seed}`, maxWaves: 14 });
check(lazy.won && !lazy.lost, `lazy player (1 purchase / 10 s) also wins the campaign on seed ${seed}`);

// 3b. endless era: generated waves, a boss every 5th wave from 20, incidents, abilities, regions
const WANT = Number(process.env.ENDLESS_WAVES) || 40;
const endlessRun = (label, bot) => { run(`rngSeed(${seed});` + FRESH.replace('mode:0', 'mode:2')); const r = waveRun({ bot, label: `${label}, seed ${seed}`, maxWaves: WANT });
  return { ...r, wave: run('S.wave') + 1, bosses: run('S.bosses || 0'), regions: run('S.L.rg') }; };
const passive = endlessRun('endless, passive (never taps attacks, half answers)', { period: 2, max: 3, pick: 1 });
const active = endlessRun('endless, active (taps attacks + best answers)', { period: 2, max: 3, abil: true, pick: 0 });
const wrong = endlessRun('endless, active but WRONG incident answers', { period: 2, max: 3, abil: true, pick: 2 });
const bosses = JSON.parse(run(`JSON.stringify([19,24,29,34,39].map(n => { const w = wave(n); return w.boss ? w.boss.id : null; }))`));
check(bosses.every(Boolean), 'boss waves land on waves 20, 25, 30, 35, 40: ' + bosses.join(', '));
check(run('wave(21).boss') === undefined && run('wave(22).boss') === undefined, 'normal waves between bosses have no boss');
check(active.bad === 0 && passive.bad === 0 && wrong.bad === 0, 'endless runs have no NaN/Infinity metrics');
check(passive.bosses <= 2, `passive player cannot walk through the bosses (beat ${passive.bosses}, died at wave ${passive.wave})`);
check(active.bosses > passive.bosses, `active player beats more bosses than passive (${active.bosses} vs ${passive.bosses})`);
check(wrong.bosses < active.bosses, `wrong incident answers cost bosses (${wrong.bosses} vs ${active.bosses} with the best answers)`);
check(active.wave >= 25, `active player reaches at least wave 25 in endless (got ${active.wave}, bosses beaten ${active.bosses}, regions ${active.regions})`);

// 4. the final state is sane
const hp = run('S.hp'), money = run('S.money');
check(hp >= 0 && hp <= 100, `final error budget inside [0, 100]: ${hp.toFixed(1)}`);
check(Number.isFinite(money) && money >= 0, `final money finite and >= 0: ${money | 0}`);

console.log(fails ? `\n${fails} check(s) FAILED` : '\nall checks passed');
process.exit(fails ? 1 : 0);
