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

function waveRun({ plan, label, maxWaves }) {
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
    for (let i = 0; i < 30 * 30 && !lost && !won; i++) {
      // keep the particle list tiny; sim.spawn is not called here, but queue cleanup is still exercised
      const ev = run('computeStep(S, 1/30, wave)');
      steps++;
      for (const e of ev) {
        if (e.type === 'lose') lost = true;
        if (e.type === 'win') won = true;
        if (e.type === 'wave-start') waves++;
      }
      const m = JSON.parse(run(`JSON.stringify(S.m)`));
      if (METRICS.some(k => typeof m[k] !== 'number' || !Number.isFinite(m[k]))) {
        bad++; if (bad < 4) console.log(`     non-finite metric at step ${steps}:`, JSON.stringify(m));
      }
      if (run('S.P.length') > 0) run('S.P.length = 0');
    }
  }
  console.log(`     ${label}: wave ${run('S.wave') + 1}, hp ${run('S.hp').toFixed(0)}, money ${run('S.money') | 0}, waves ${waves}, steps ${steps}${lost ? ', LOST' : ''}${won ? ', WON' : ''}`);
  return { steps, bad, lost, won, waves };
}

// 2. no parts bought: must lose, and must not emit non-finite values
run(`rngSeed(${seed});` + FRESH);
const idle = waveRun({ plan: null, label: 'no purchases', maxWaves: 14 });
check(idle.lost && !idle.won, 'unprovisioned cluster loses inside the campaign');
check(idle.bad === 0, 'unprovisioned run has no NaN/Infinity metrics');

// 3. sane build order: one part list per wave (0 = before wave 1)
const PLAN = [
  [],                      // before wave 1
  ['v'],                   // wave 2: bigger server
  ['v','h','lb'],          // wave 3: spikes need a second server + balancer
  ['db'],                  // wave 4: repeated reads
  ['db','db'],             // wave 5: write storm -> bigger primary
  ['h'],                   // wave 6: heavy queries -> more capacity
  ['q','wk','wk','wk'],    // wave 7: jobs need queue + workers
  ['lb','shard'],          // wave 8: concurrency -> shard
  ['cdn'],                 // wave 9: images off the servers
  ['rep','si'],            // wave 10: search + read replica
  ['ws','v'],              // wave 11: live gateway + bigger box
  ['waf','h'],             // wave 12: botnet firewall + server
  ['gz','cp','hc','hc'],   // wave 13: crashes -> standby/lag tools + health checks
  ['sb','rep'],            // wave 14: final wave -> standby DB + replica
];
run(`rngSeed(${seed});` + FRESH);
const good = waveRun({ plan: PLAN, label: `seed ${seed}`, maxWaves: 14 });
check(good.won && !good.lost, `sane build survives the campaign on seed ${seed}`);
check(good.waves === 13, '13 wave-start events emitted before the final wave ends in a win');
check(good.bad === 0, 'campaign run has no NaN/Infinity metrics');

// 4. the final state is sane
const hp = run('S.hp'), money = run('S.money');
check(hp > 0 && hp <= 100, `final error budget inside (0, 100]: ${hp.toFixed(1)}`);
check(Number.isFinite(money) && money >= 0, `final money finite and >= 0: ${money | 0}`);

console.log(fails ? `\n${fails} check(s) FAILED` : '\nall checks passed');
process.exit(fails ? 1 : 0);
