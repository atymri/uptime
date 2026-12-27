// test/headless.mjs: run the game engine in Node with a tiny DOM stub.
// Usage: node test/headless.mjs [seed]     (exit code 0 = all checks passed)
//
// Checks:
//   1. the USL curve is finite and saturates (more servers are not linear speedup)
//   2. an unprovisioned cluster loses (the SLO error budget can actually drain)
//   3. a sane build order survives all 14 campaign waves on the given seed
//   4. no metric ever turns NaN / Infinity along the way
const seed = Number(process.argv[2]) || 12345;
const noop = () => {};
const fakeEl = () => new Proxy({ style: {}, dataset: {}, classList: { toggle: noop, add: noop, remove: noop },
  getContext: () => new Proxy({}, { get: () => noop }),
  addEventListener: noop, querySelector: () => fakeEl(), querySelectorAll: () => [],
  getBoundingClientRect: () => ({ width: 1000, height: 600 }),
  appendChild: noop, remove: noop, focus: noop, closest: () => null,
  textContent: '', innerHTML: '', value: '', offsetWidth: 240 },
  { get: (t, k) => k in t ? t[k] : noop, set: (t, k, v) => (t[k] = v, true) });
globalThis.document = {
  getElementById: () => fakeEl(), querySelector: () => fakeEl(), querySelectorAll: () => [],
  addEventListener: noop,
  documentElement: { dataset: { theme: 'dark' }, classList: { toggle: noop, contains: () => false }, lang: 'en' },
  body: { appendChild: noop }, createElement: () => fakeEl(),
};
globalThis.window = globalThis;
globalThis.localStorage = { getItem: () => null, setItem: noop, removeItem: noop };
globalThis.matchMedia = () => ({ matches: false, addEventListener: noop });
globalThis.requestAnimationFrame = noop;
globalThis.devicePixelRatio = 1;

const { uslAt } = await import('../js/core.js');
const { rngSeed } = await import('../js/rng.js');
const data = await import('../js/data.js');
const { computeStep } = await import('../js/engine.js');
const { unlocked, wave } = await import('../js/sim.js');
const { U, price, setS } = data;
const S = () => data.S;

let fails = 0;
const check = (ok, msg) => { console.log((ok ? 'ok   ' : 'FAIL ') + msg); if (!ok) fails++; };

// 1. USL sanity: 1 server = 1, and beyond the peak more servers make things worse
const U_ = Object.fromEntries([1,4,8,16,32,64,128,400].map(n => [n, +uslAt(n).toFixed(2)]));
const peakE = Math.max(...Object.values(U_));
check(U_[1] === 1, 'USL: 1 server = 1x effective');
check(U_[4] > 3 && U_[4] < 4 && U_[8] < 8 && U_[8] > U_[4], `USL: sublinear (4 servers ${U_[4]}x, 8 ${U_[8]}x)`);
check(U_[16] >= peakE - .05 && U_[16] > U_[32] && U_[32] > U_[64] && U_[64] > U_[128] && U_[128] > U_[400],
  `USL: peaks near 16 and bends down (16 ${U_[16]}x, 32 ${U_[32]}x, 64 ${U_[64]}x, 400 ${U_[400]}x)`);

const fresh = () => { rngSeed(seed); setS({ mode:0, wave:0, t:0, money:90, hp:100, served:0, failed:0, queue:0, latS:[],
  L:Object.fromEntries(Object.keys(U).map(k=>[k,0])), P:[], pop:{}, m:{}, spawn:0, ex:0, warm:0 }); };
const METRICS = ['lat','p50','p95','p99','rps','err','thr','cpu','udb','hit','conn','lb','usl'];

// A "player" that watches the panels: every few seconds it buys what the metrics call for,
// and otherwise buys the next useful part. `max` = purchases per decision.
function BOT(max) {
  const s = S(), L = s.L, m = s.m || {};
  const buy = k => {
    if (!unlocked(k) || (k == 'wk' && !L.q) || (k == 'hc' && !L.lb)) return false;
    const p = price(k, L[k]); if (p == null || s.money < p) return false;
    s.money -= p; L[k]++; if (k == 'cache') s.warm = 2.5; return true;
  };
  const urgent = [];
  if ((m.cpu || 0) > .75) urgent.push(L.v < 5 ? 'v' : 'h');
  if (L.lb && (m.lb || 0) > .8) urgent.push('lb');
  if ((m.udb || 0) > .7) {
    if ((m.wdb || 0) >= (m.ur || 0)) urgent.push('db'); else urgent.push('cache', 'idx', 'rep', 'db');
    urgent.push('db');
  }
  if ((m.conn || 0) > .85) urgent.push('cp');
  if (L.q && s.queue > 60) urgent.push('wk');
  if ((m.us || 0) > .8) urgent.push('si');
  if ((m.uw || 0) > .8) urgent.push('ws');
  if ((m.thr || 0) > .03 && !L.rl) urgent.push('rl');
  const growth = ['lb', 'cache', 'rl', 'db', 'rep', 'cdn', 'q', 'wk', 'idx', 'cp', 'ex', 'shard', 'si', 'ws', 'waf', 'gz', 'cb', 'sb', 'hc'];
  let n = 0, saving = false;
  for (const k of urgent) { if (n >= max) break; if (buy(k)) n++; else if (unlocked(k) && price(k, L[k]) != null) { saving = true; break; } }
  for (const k of growth) { if (saving || n >= max) break; if (!L[k] && s.money > (price(k, 0) || 1e9) + 40 && buy(k)) n++; }
}

function waveRun({ plan, bot, label, maxWaves }) {
  let steps = 0, bad = 0, lost = false, won = false, waves = 0;
  for (let w = 0; w < maxWaves && !lost && !won; w++) {
    if (S().wave !== w) break;
    if (plan) {
      const skipped = [];
      for (const k of plan[w] || []) {
        const s = S();
        const r = (() => { if (!unlocked(k)) return 'locked'; if (k=='wk'&&!s.L.q) return 'noq';
          if (k=='hc'&&!s.L.lb) return 'nolb'; const p = price(k, s.L[k]); if (p==null) return 'max';
          if (s.money < p) return 'cost '+p+' have '+(s.money|0); s.money -= p; s.L[k]++; if (k=='cache') s.warm = 2.5; return 'ok'; })();
        if (r !== 'ok') skipped.push(k + ':' + r);
      }
      if (skipped.length) console.log(`     wave ${w + 1} skipped: ${skipped.join(', ')}`);
    }
    for (let i = 0; i < 30 * 30 && !lost && !won; i++) {
      if (bot && i % Math.round(bot.period * 30) === 0) BOT(bot.max);
      const ev = computeStep(S(), 1/30, wave);
      steps++;
      for (const e of ev) {
        if (e.type === 'lose') lost = true;
        if (e.type === 'win') won = true;
        if (e.type === 'wave-start') {
          waves++;
          if (process.env.TRACE) console.log('       -> wave', S().wave + 1, 'money', S().money | 0, 'hp', S().hp | 0,
            JSON.stringify(Object.fromEntries(Object.entries(S().L).filter(x => x[1]))));
        }
      }
      const m = S().m;
      if (METRICS.some(k => typeof m[k] !== 'number' || !Number.isFinite(m[k]))) {
        bad++; if (bad < 4) console.log(`     non-finite metric at step ${steps}:`, JSON.stringify(m));
      }
      if (S().P.length > 0) S().P.length = 0;
    }
  }
  console.log(`     ${label}: wave ${S().wave + 1}, hp ${S().hp.toFixed(0)}, money ${S().money | 0}, waves ${waves}, steps ${steps}${lost ? ', LOST' : ''}${won ? ', WON' : ''}`);
  return { steps, bad, lost, won, waves };
}

// 2. no parts bought: must lose, and must not emit non-finite values
fresh();
const idle = waveRun({ plan: null, label: 'no purchases', maxWaves: 14 });
check(idle.lost && !idle.won, 'unprovisioned cluster loses inside the campaign');
check(idle.bad === 0, 'unprovisioned run has no NaN/Infinity metrics');

// 3. campaigns played by the bot
fresh();
const good = waveRun({ bot: { period: 2, max: 3 }, label: `attentive player, seed ${seed}`, maxWaves: 14 });
check(good.won && !good.lost, `attentive player wins the campaign on seed ${seed}`);
check(good.waves === 13, '13 wave-start events emitted before the final wave ends in a win');
check(good.bad === 0, 'campaign run has no NaN/Infinity metrics');
fresh();
const lazy = waveRun({ bot: { period: 10, max: 1 }, label: `lazy player, seed ${seed}`, maxWaves: 14 });
check(lazy.won && !lazy.lost, `lazy player (1 purchase / 10 s) also wins the campaign on seed ${seed}`);

// 4. the final state is sane
check(S().hp > 0 && S().hp <= 100, `final error budget inside (0, 100]: ${S().hp.toFixed(1)}`);
check(Number.isFinite(S().money) && S().money >= 0, `final money finite and >= 0: ${S().money | 0}`);

console.log(fails ? `\n${fails} check(s) FAILED` : '\nall checks passed');
process.exit(fails ? 1 : 0);
