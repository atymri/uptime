import {CACHE_SIZE,DBCAP,LB_CAP,USL_A,USL_B,tier} from './core.js';
import {rndInt} from './rng.js';
import {BLOCK,EV,EX,U,nsh,cap,dbcap,drain} from './data.js';
import {LEVEL1} from './levels.js';
// engine.js: pure simulation step. It mutates the given state object S
// (money, hp, queue, metrics...) and returns the events the UI should react to.
// It never touches the DOM, the canvas, or the clock — so it can run headless in Node.
//
// computeStep(S, dt, waveFn) -> [events]
//   events: { type:'wave-start', n } | { type:'crash', what }
//           { type:'lose' } | { type:'win' }
//
// Scaling physics (see PROMPT.txt §1):
//   • servers come from a finite size catalog (Nano … Metal)
//   • horizontal scaling follows the Universal Scalability Law, so 4 servers ≠ 4×
//   • the database has a finite connection limit and a single write primary
//   • shards inherit a hot key, replicas lag, the cache is finite, the LB has a cap
//   • the auto-scaler needs a few seconds before new capacity helps
//   • latency is sampled lognormally, so p50 / p95 / p99 come for free
//
// computeStep is a pipeline of named stages, each returning the values the
// next stage needs: traffic -> cluster -> cache -> admission -> failures ->
// servers -> queue -> database -> latency -> economy/budget/blame -> metrics.

function trafficOf(S, w, L) {
  let rps = w.rps;
  if (S.wave == 1) rps *= .6 + .5 * S.t / 30;
  if (S.wave == 2 && S.t % 10 > 7) rps *= 2;     // short bursts
  // traffic ramps up over the first 5 s of every wave instead of jumping to full load
  if (S.wave > 0) rps *= Math.min(1, .55 + .45 * S.t / 5);

  const [R, Wr, A, I, J] = w.mix.map(x => x * rps);
  const edge = L.cdn ? I * .9 : 0, img = I - edge;
  const regM = 1 + .8 * (L.rg || 0); // each region adds 80% of a full stack: balancer, cluster, database, cache, workers
  const [Se, Lv, Bt] = (w.ex || (S.wave < 9 ? [0, 0, 0] : EX[Math.min(S.wave, 11) - 9])).slice(0, 3).map(x => x * rps);
  const sc = tier([0, 50, 110, 220], L.si) * regM, wc = tier([0, 60, 140, 300], L.ws) * regM;
  const miss = Math.max(0, Se - sc), lo = Math.max(0, Lv - wc);
  const bp = Bt * (1 - BLOCK[L.waf]);
  const all = rps + Se + Lv, core = R + Wr + A + img + J + Se + Lv;
  return { rps, R, Wr, A, I, J, img, Se, Lv, Bt, sc, wc, miss, lo, bp, all, core, regM };
}

// server cluster: finite sizes + USL
function clusterOf(S, L, dt, regM = 1) {
  const n = 1 + L.h;
  // shared session store (cache) lowers contention; pooling lowers coherence cost
  const alpha = USL_A * Math.pow(.72, Math.min(3, L.cache));
  const beta  = USL_B * Math.pow(.72, Math.min(3, L.cp));
  const usl = n / (1 + alpha * (n - 1) + beta * n * (n - 1));
  const c = cap() * usl / n * regM;   // effective capacity of one server (x regions)
  const hot = n == 1 ? 1 : L.lb ? 1 / n : .7;

  // auto-scaler: metric arrives late, the new instance cold-starts, scale-in is slow
  const exTarget = L.ex && (S.m.cpu || 0) > .8 ? Math.min(1, L.ex * .2) : 0;
  S.ex = (S.ex || 0) + (exTarget - (S.ex || 0)) * Math.min(1, dt / (exTarget > (S.ex || 0) ? 4 : 8));
  const exF = S.ex || 0;
  const el = l => c * (1 + exF * Math.min(1, Math.max(0, l / c - .8)));
  return { n, alpha, beta, usl, c, hot, exF, el };
}

// cache: finite memory, concave hit rate, cold start
function cacheOf(S, L, w, rps, dt, regM = 1) {
  S.warm = Math.max(0, (S.warm || 0) - dt);
  const csize = CACHE_SIZE[Math.min(L.cache, CACHE_SIZE.length - 1)] * regM;
  const working = 2 + rps / 120;
  let hit = csize ? .9 * csize / (csize + working) : 0;
  hit *= Math.max(0, 1 - .45 * w.mix[1]);
  hit *= 1 - Math.min(1, (S.warm || 0) / 2.5);
  return { hit, csize, working };
}

// how much of the offered load gets in: rate limiter + load balancer cap
function admissionOf(L, tr, cl, regM = 1) {
  const load = tr.R + tr.Wr + 2 * tr.A + (L.gz ? 1.2 : 2) * tr.img + (L.q ? .2 : 5) * tr.J + tr.Se + 3 * tr.lo + .2 * (tr.Lv - tr.lo) + tr.bp;
  const lbCap = (LB_CAP[Math.min(L.lb, 3)] || 0) * regM; // regions lift the balancer ceiling itself
  const lbLoad = tr.rps - tr.Lv + tr.Se + tr.bp;          // live uses the WS gateway, not the LB
  const lbAdmit = L.lb ? Math.min(1, lbCap / Math.max(1, lbLoad)) : 1;
  const rlCap = (cl.c / cl.hot) * (1 + cl.exF * .5);   // capacity the busiest server can absorb
  const admit0 = L.rl ? Math.min(1, .95 * rlCap / Math.max(1, load)) : 1;
  const admit = Math.min(admit0, lbAdmit);
  return { load, lbCap, lbLoad, admit };
}

// scripted failures (waves 12/13), then age them out
function failuresOf(S, L, w, dt, n, ev) {
  for (const [at, what] of w.ev || (S.wave < 14 ? EV[S.wave] : []) || [])
    if (S.t < at && S.t + dt >= at) {
      if (what == 'db') S.dbDown = { age: 0 }; else S.down = { i: rndInt(n), age: 0 };
      ev.push({ type: 'crash', what });
    }
  if (S.down && (S.down.age += dt) > 8) S.down = null;
  if (S.dbDown && (S.dbDown.age += dt) > [8, 4, 1.5][L.sb]) S.dbDown = null;
}

// per-server shares of the admitted load, and how much of it completes
function serversOf(S, L, cl, load, admit) {
  const dx = S.down && S.down.i < cl.n ? S.down.i : -1;
  // in a story the balancer drops a dead server by itself, after a second
  const cut = dx >= 0 && cl.n > 1 && L.lb > 0 && (L.hc > 0 && S.down.age >= [0, 3, 1][L.hc] || S.story && S.down.age >= 1);
  let shares = [...Array(cl.n)].map((_, i) => i ? (1 - cl.hot) / (cl.n - 1) : cl.hot);
  if (cut) shares = shares.map((v, i) => i == dx ? 0 : v / (1 - shares[dx]));
  const loads = shares.map(s => s * load * admit);

  const done = loads.reduce((s, l, i) => i == dx ? s : s + Math.min(l, cl.el(l) / (1 + .5 * Math.max(0, l / cl.el(l) - 1))), 0);
  const aok = load * admit ? done / (load * admit) : 1, f = admit * aok;
  const alive = loads.reduce((t, l, i) => i == dx ? t : t + l, 0);
  return { dx, cut, loads, done, aok, f, alive };
}

function queueOf(S, L, dt, f, J, regM = 1) {
  let jobs = 0, over = 0;
  if (L.q) {
    // dt=0 is a metrics refresh (paused buy/sell/upgrade): report the drain
    // rate the workers would sustain, without moving the queue itself
    jobs = Math.min(S.dbDown ? 0 : drain() * regM, dt ? S.queue / dt + f * J : drain() * regM);
    S.queue = Math.max(0, S.queue + (f * J - jobs) * dt);
    if (S.queue > 300) { over = dt ? (S.queue - 300) / dt : 0; S.queue = Math.min(S.queue, 300); }
  }
  return { jobs, over };
}

// database: max_connections, one write primary, shard skew, replica lag
function databaseOf(S, L, w, tr, hit, f, jobs, over, admit, aok, regM = 1) {
  const maxConn = (60 + 40 * Math.min(L.db, DBCAP.length - 1)) * regM;
  const perConn = 20 / (1 + .8 * L.cp);       // PgBouncer keeps fewer connections per server
  const conns = (1 + L.h) * perConn;
  const connFactor = Math.min(1, maxConn / Math.max(1, conns));
  const shards = nsh();
  const skew = L.shard ? 1 - .35 * (1 - 1 / shards) * (L.cache ? .35 : 1) : 1;
  const shardEff = shards * skew;

  // index: heavy queries stop being full scans and reads get cheaper, but every write also updates it
  const qr = L.idx ? 1 + (w.q - 1) * .45 : w.q, ixR = L.idx ? .8 : 1, ixW = L.idx ? 1.15 : 1;
  const dbR = qr * ixR * f * (tr.R * (1 - hit) + .5 * tr.A + 3 * tr.miss + tr.bp);
  const dbW = w.q * ixW * (2 * f * tr.Wr + (L.q ? jobs : 2 * f * tr.J)) * (1 + .12 * (L.rg || 0)); // cross-region replication amplifies writes
  const dbReadCap = dbcap() * shardEff * (1 + .8 * L.rep) * (1 + .15 * L.cp) * connFactor * regM;
  const dbWriteCap = dbcap() * shardEff * .6 * (1 + .15 * L.cp) * connFactor * regM;
  const ur = dbR / Math.max(1, dbReadCap), uwr = dbW / Math.max(1, dbWriteCap);
  const udb = Math.max(ur, uwr);
  const dok = Math.min(1, 1 / udb);
  const touch = f * (tr.R * (1 - hit) + tr.Wr + tr.A + (L.q ? 0 : tr.J) + tr.miss);
  const bk = S.dbDown ? f * (tr.Wr + tr.A + (L.q ? 0 : tr.J) + (L.rep ? 0 : tr.R * (1 - hit) + tr.miss)) : touch * (1 - dok);
  const sh = L.cb ? bk * .7 : 0;
  const failed = Math.max(0, tr.core * admit * (1 - aok) + bk - sh + over), thr = tr.core * (1 - admit) + sh;
  const ok = Math.max(0, tr.all - failed - thr), bad = (failed + .3 * thr) / tr.all;

  // replicas lag more when writes are heavy; that lag shows up as stale reads
  const lag = (L.rep ? Math.min(2.5, L.rep * (.15 + .55 * Math.min(1, dbW / Math.max(1, dbWriteCap)))) : 0) + .2 * (L.rg || 0); // regions lag behind each other
  const stale = Math.min(.6, L.cache * .015 + lag * .25 + (L.rep ? w.mix[1] * .1 : 0));
  return { maxConn, conns, shards, skew, shardEff, qr, ur, uwr, udb, dok, touch, bk, sh, failed, thr, ok, bad, lag, stale };
}

function latencyOf(S, L, tr, cl, db, load, admit, lbCap, lbLoad) {
  const up = Object.keys(U).reduce((s, k) => s + L[k] * U[k].upkeep, 0) * (1 + .25 * (L.rg || 0)); // every region runs its own copy
  const ua = cl.hot * load * admit / Math.max(1, cl.c);
  const lat = (20 / (1 - .9 * Math.min(ua, .95)) + db.touch / Math.max(1, tr.core) * 15 * db.qr / (1 - .9 * Math.min(db.udb, .95)) + (L.q ? 0 : tr.J / tr.rps * 400) + Math.min(L.shard, 3) * 8
    + (L.rg || 0) * 9 + Math.max(0, db.conns / db.maxConn - 1) * 30 + (L.lb ? Math.max(0, lbLoad / lbCap - 1) * 40 : 0) + db.lag * 8) * (1 - tr.I / tr.rps)
    + tr.I / tr.rps * (L.cdn ? 4 + Math.abs((S.pos?.cdn?.[0] ?? 200) - (S.pos?.users?.[0] ?? 55)) / 25 : 90);

  // latency is lognormal with mean `lat`; p50/p95/p99 are its exact quantiles. (They used to be random
  // samples, so p95 could jump over 300 ms by chance while every panel looked green.)
  const sig = .6, med = Math.max(1, lat) * Math.exp(-sig * sig / 2);
  const p50 = med, p95 = med * Math.exp(1.645 * sig), p99 = med * Math.exp(2.326 * sig);
  return { up, ua, lat, p50, p95, p99 };
}

// money, served/failed counters, and the SLO error budget (the HP bar)
function economyOf(S, dt, tr, db, la) {
  // stale reads (lagging replicas / cache) annoy users, so they pay less
  S.money = Math.max(0, S.money + (db.ok * .13 * (S.story ? LEVEL1.pay : 1) * (1 - .5 * db.stale) - la.up) * dt);
  S.served += db.ok * dt;
  S.failed = (S.failed || 0) + Math.max(0, tr.all - db.ok) * dt;

  // SLO 99%: bad errors (and a slow p95 tail) spend the error budget
  const allowed = .01, slow = la.p95 > 350 ? Math.min(1, (la.p95 - 350) / 350) : 0;
  const pressure = Math.max(0, db.bad - allowed) + slow * .03;
  // budget refills while errors are low, drains smoothly (at most 3.5 HP/s) when they are not
  S.hp = Math.max(0, Math.min(100, S.hp + dt * Math.max(-3.5, Math.min(2, 2 - pressure * 30))));
  return { allowed, slow };
}

// remember what has been eating the budget lately, so the game-over screen blames the real cause
function blameOf(S, dt, tr, db, admit, aok, over, slow) {
  const bl = S.blame || (S.blame = { db: 0, app: 0, thr: 0, queue: 0, slow: 0, conn: 0 }), dec = Math.exp(-dt / 5);
  const part = { app: tr.core * admit * (1 - aok) / tr.all, thr: .3 * db.thr / tr.all, queue: over / tr.all, slow: slow * .03,
    [db.conns / db.maxConn > 1.15 ? 'conn' : 'db']: (db.bk - db.sh) / tr.all };
  let top = 'app', topV = -1;
  for (const k in bl) { const v = Number.isFinite(part[k]) ? Math.max(0, part[k]) : 0; bl[k] = bl[k] * dec + v * dt; if (bl[k] > topV) { topV = bl[k]; top = k; } }
  S.cause = top;
}

function metricsOf(S, L, w, tr, cl, ca, ad, sv, db, la, allowed) {
  const served = S.served, failedAll = S.failed || 0;
  const uptime = served + failedAll > 0 ? served / (served + failedAll) : 1;
  return {
    rps: tr.all + tr.Bt, lat: la.lat, p50: la.p50, p95: la.p95, p99: la.p99, uptime, err: db.failed / tr.all, thr: db.thr / tr.all,
    us: tr.sc ? tr.Se / tr.sc : 0, uw: tr.wc ? tr.Lv / tr.wc : 0, xs: [tr.Se / tr.rps, tr.Lv / tr.rps, tr.Bt / tr.rps],
    cpu: Math.min(1, la.ua), mem: Math.min(1, .2 + tr.rps * la.lat / (cl.n * 40000) + S.queue / 600 + (L.idx ? .05 : 0)),
    udb: db.udb, ur: db.ur, wdb: db.uwr, hit: ca.hit, up: la.up, loads: sv.loads, c: cl.c,
    aok: sv.alive ? sv.done / sv.alive : 0, cut: sv.cut ? sv.dx : null, dok: db.dok, admit: ad.admit,
    mix: w.mix, stale: db.stale, conn: db.conns / db.maxConn, conns: db.conns, maxConn: db.maxConn,
    lb: ad.lbCap ? ad.lbLoad / ad.lbCap : 0, lbCap: ad.lbCap, lbLoad: ad.lbLoad, rg: L.rg || 0, regM: tr.regM,
    lag: db.lag, ex: cl.exF, usl: cl.usl, alpha: cl.alpha, beta: cl.beta,
    shards: db.shards, shardEff: db.shardEff, skew: db.skew, cacheSize: ca.csize, workingSet: ca.working, warm: S.warm,
    slo: allowed, budget: S.hp, nines: uptime > 0 ? Math.floor(-Math.log10(Math.max(1e-9, 1 - uptime))) : 0
  };
}

function computeStep(S, dt, waveFn){
  const ev = [];
  const w = waveFn(S.wave), L = S.L;
  const tr = trafficOf(S, w, L);
  const cl = clusterOf(S, L, dt, tr.regM);
  const ca = cacheOf(S, L, w, tr.rps, dt, tr.regM);
  const ad = admissionOf(L, tr, cl, tr.regM);
  failuresOf(S, L, w, dt, cl.n, ev);
  const sv = serversOf(S, L, cl, ad.load, ad.admit);
  const qu = queueOf(S, L, dt, sv.f, tr.J, tr.regM);
  const db = databaseOf(S, L, w, tr, ca.hit, sv.f, qu.jobs, qu.over, ad.admit, sv.aok, tr.regM);
  const la = latencyOf(S, L, tr, cl, db, ad.load, ad.admit, ad.lbCap, ad.lbLoad);
  const ec = economyOf(S, dt, tr, db, la);
  blameOf(S, dt, tr, db, ad.admit, sv.aok, qu.over, ec.slow);
  S.m = metricsOf(S, L, w, tr, cl, ca, ad, sv, db, la, ec.allowed);

  S.t += dt;
  // dt=0 only refreshes S.m for the paused display: it must never end the
  // game or advance the wave, however close either was
  if (dt > 0 && S.hp <= 0) { ev.push({ type: 'lose' }); return ev; }
  if (dt > 0 && S.t >= 30 && !S.story) { // story levels run on their own clock (levels.js)
    if (S.wave == 13 && S.mode < 2) { ev.push({ type: 'win' }); return ev; }
    S.wave++; S.t = 0; S.money += 45; S.warm = Math.max(S.warm, .6);
    ev.push({ type: 'wave-start', n: S.wave });
  }
  return ev;
}

export {computeStep};
