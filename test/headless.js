
















// test/headless.js: run the game engine in Node with a tiny DOM stub, no browser, no npm.
// Usage: node test/headless.js [seed]
const fs = require('fs');
const vm = require('vm');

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
  isNaN, parseFloat, parseInt, setTimeout: noop, clearTimeout: noop,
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
  const code = fs.readFileSync('js/' + f, 'utf8');
  try { vm.runInContext(code, sandbox, { filename: f }); }
  catch (e) { console.error('LOAD FAIL', f, e.message); process.exit(1); }
}

// The scripts declare `const`/`let` in the sandbox's global lexical scope, which vm does not
// expose as properties. So we ask the sandbox to evaluate small expressions instead.
const run = code => vm.runInContext(code, sandbox);

run(`rngSeed(${seed}); S = {mode:0,wave:0,t:0,money:90,hp:100,served:0,queue:0,L:Object.fromEntries(Object.keys(U).map(k=>[k,0])),P:[],pop:{},m:{},spawn:0};
 S.L.v=1; S.L.db=1;`);

let waves = 0, steps = 0, bad = 0;
const dt = 1 / 30;
while (waves < 20 && steps < 30 * 30 * 20) {
  const ev = run('computeStep(S, ' + dt + ', wave)');
  steps++;
  if (ev.some(e => e.type === 'lose')) { console.log('LOST at wave', run('S.wave'), 't', run('S.t.toFixed(1)')); break; }
  for (const e of ev) if (e.type === 'wave-start') waves++;
  const m = run('S.m');
  if (!m || [m.lat, m.err, m.cpu, m.udb, m.rps].some(v => typeof v === 'number' && Number.isNaN(v))) {
    bad++; if (bad < 5) console.log('NaN at step', steps, m);
  }
  // auto-buy the obvious things so it does not just die on wave 1
  run(`(()=>{const buy=k=>{const p=price(k,S.L[k]);if(p!=null&&S.money>=p){S.money-=p;S.L[k]++}};
    if(S.money>60){buy('v');buy('db');if(S.wave>=2)buy('h');if(S.wave>=3)buy('cache');if(S.wave>=4&&!S.L.lb)buy('lb')}})()`);
}
console.log('done: wave', run('S.wave'), 'hp', run('S.hp|0'), 'money', run('S.money|0'), 'served', run('S.served|0'), 'steps', steps, 'nanCount', bad);
console.log('last metrics:', JSON.stringify(run('({lat:+S.m.lat.toFixed(1),err:+S.m.err.toFixed(3),cpu:+S.m.cpu.toFixed(2),udb:+S.m.udb.toFixed(2),hit:+S.m.hit.toFixed(2)})')));
