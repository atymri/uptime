
















// engine.js: pure simulation step. It mutates the given state object S
// (money, hp, queue, metrics...) and returns the events the UI should react to.
// It never touches the DOM, the canvas, or the clock — so it can run headless in Node.
//
// computeStep(S, dt, waveFn, priceOf) -> [events]
//   events: { type:'wave-start', n } | { type:'crash', what }
//           { type:'lose' } | { type:'win' }
function computeStep(S, dt, waveFn, unlockedList){
  const ev = [];
  const w = waveFn(S.wave), L = S.L;
  let rps = w.rps;
  if (S.wave == 1) rps *= .6 + .5 * S.t / 30;
  if (S.wave == 2 && S.t % 10 > 7) rps *= 2.6;

  const [R, Wr, A, I, J] = w.mix.map(x => x * rps);
  const edge = L.cdn ? I * .9 : 0, img = I - edge;
  const [Se, Lv, Bt] = (S.wave < 9 ? [0, 0, 0] : EX[Math.min(S.wave, 11) - 9]).map(x => x * rps);
  const sc = tier([0, 50, 110, 220], L.si), wc = tier([0, 60, 140, 300], L.ws);
  const miss = Math.max(0, Se - sc), lo = Math.max(0, Lv - wc);
  const bp = Bt * (1 - BLOCK[L.waf]);
  const all = rps + Se + Lv, core = R + Wr + A + img + J + Se + Lv;

  const n = 1 + L.h, c = cap(), hot = n == 1 ? 1 : L.lb ? 1 / n : .7;
  const load = R + Wr + 2 * A + (L.gz ? 1.2 : 2) * img + (L.q ? .2 : 5) * J + Se + 3 * lo + .2 * (Lv - lo) + bp;
  const admit = L.rl ? Math.min(1, .95 * c / (hot * load)) : 1;

  // scripted failures (waves 12/13), then age them out
  for (const [at, what] of EV[S.wave % 14] || [])
    if (S.t < at && S.t + dt >= at) {
      if (what == 'db') S.dbDown = { age: 0 }; else S.down = { i: rndInt(n), age: 0 };
      ev.push({ type: 'crash', what });
    }
  if (S.down && (S.down.age += dt) > 8) S.down = null;
  if (S.dbDown && (S.dbDown.age += dt) > [8, 4, 1.5][L.sb]) S.dbDown = null;

  const dx = S.down && S.down.i < n ? S.down.i : -1;
  const cut = dx >= 0 && n > 1 && L.lb > 0 && L.hc > 0 && S.down.age >= [0, 3, 1][L.hc];
  let shares = [...Array(n)].map((_, i) => i ? (1 - hot) / (n - 1) : hot);
  if (cut) shares = shares.map((v, i) => i == dx ? 0 : v / (1 - shares[dx]));
  const loads = shares.map(s => s * load * admit);

  const el = l => c * (1 + .2 * L.ex * Math.min(1, Math.max(0, l / c - .8)));
  const done = loads.reduce((s, l, i) => i == dx ? s : s + Math.min(l, el(l) / (1 + .5 * Math.max(0, l / el(l) - 1))), 0);
  const aok = done / (load * admit), f = admit * aok;
  const alive = loads.reduce((t, l, i) => i == dx ? t : t + l, 0);

  const hit = cachehit(L.cache) * Math.max(0, 1 - 1.2 * w.mix[1]);
  let jobs = 0, over = 0;
  if (L.q) {
    jobs = Math.min(S.dbDown ? 0 : drain(), S.queue / dt + f * J);
    S.queue = Math.max(0, S.queue + (f * J - jobs) * dt);
    if (S.queue > 300) { over = (S.queue - 300) / dt; S.queue = 300; }
  }
  const dbR = w.q * f * (R * (1 - hit) + .5 * A + 3 * miss + bp);
  const dbW = w.q * (2 * f * Wr + (L.q ? jobs : 2 * f * J));
  const udb = (dbW + dbR / (1 + L.rep)) / (dbcap() * nsh() * (1 + .15 * L.cp));
  const dok = Math.min(1, 1 / udb);
  const touch = f * (R * (1 - hit) + Wr + A + (L.q ? 0 : J) + miss);
  const bk = S.dbDown ? f * (Wr + A + (L.q ? 0 : J) + (L.rep ? 0 : R * (1 - hit) + miss)) : touch * (1 - dok);
  const sh = L.cb ? bk * .7 : 0;
  const failed = core * admit * (1 - aok) + bk - sh + over, thr = core * (1 - admit) + sh;
  const ok = Math.max(0, all - failed - thr), bad = (failed + .3 * thr) / all;

  const up = Object.keys(U).reduce((s, k) => s + L[k] * U[k][3], 0);
  const ua = hot * load * admit / c;
  S.money = Math.max(0, S.money + (ok * .1 - up) * dt);
  S.served += ok * dt;
  S.hp = Math.min(100, S.hp + dt * (bad < .03 ? 1.5 : -bad * 11));

  const lat = (20 / (1 - Math.min(ua, .95)) + touch / core * 15 * w.q / (1 - Math.min(udb, .95)) + (L.q ? 0 : J / rps * 400) + Math.min(L.shard, 3) * 8) * (1 - I / rps)
    + I / rps * (L.cdn ? 4 + Math.abs((S.pos?.cdn?.[0] ?? 200) - (S.pos?.users?.[0] ?? 55)) / 25 : 90);
  S.m = {
    rps: all + Bt, lat, err: failed / all, thr: thr / all,
    us: sc ? Se / sc : 0, uw: wc ? Lv / wc : 0, xs: [Se / rps, Lv / rps, Bt / rps],
    cpu: Math.min(1, ua), mem: Math.min(1, .2 + rps * lat / (n * 40000) + S.queue / 600),
    udb, hit, up, loads, c, aok: alive ? done / alive : 0, cut: cut ? dx : null, dok, admit,
    mix: w.mix, stale: Math.min(.6, L.cache * .02 + L.rep * w.mix[1] * .12)
  };

  S.t += dt;
  if (S.hp <= 0) { ev.push({ type: 'lose' }); return ev; }
  if (S.t >= 30) {
    if (S.wave == 13 && S.mode < 2) { ev.push({ type: 'win' }); return ev; }
    S.wave++; S.t = 0; S.money += 30;
    ev.push({ type: 'wave-start', n: S.wave });
  }
  return ev;
}
