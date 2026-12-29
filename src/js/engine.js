import {CACHE_SIZE,DBCAP,LB_CAP,USL_A,USL_B,tier} from './core.js';
import {rnd,rndInt,rndPick,rndRange} from './rng.js';
import {ATK_GAP,ATK_WIN,BLOCK,BOSS_CEIL,BOSS_K,EV,EX,PH_LEN,U,nsh,cap,dbcap,drain,speed} from './data.js';
import {storyPay} from './levels.js';
// engine.js: pure simulation step. It mutates the given state object S
// (money, hp, queue, metrics...) and returns the events the UI should react to.
// It never touches the DOM, the canvas, or the clock — so it can run headless in Node.
//
// computeStep(S, dt, waveFn) -> [events]
//   events: { type:'wave-start', n } | { type:'crash', what } | { type:'lose' } | { type:'win' }
//           { type:'choice', id, bi } | { type:'boss-clear', id, bonus }
//           { type:'atk', k } | { type:'atk-miss', k }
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

function trafficOf(S, w, L, ev, dt) {
  let rps = w.rps;
  if (S.wave == 1) rps *= .6 + .5 * S.t / 30;
  if (S.wave == 2 && S.t % 10 > 7) rps *= 2;     // short bursts
  // traffic ramps up over the first 5 s of every wave instead of jumping to full load
  if (S.wave > 0) rps *= Math.min(1, .55 + .45 * S.t / 5);

  // ---- boss waves: traffic is measured against the player's own ceiling,
  // so owning everything is not enough. Phases after the warm-up open with an
  // incident question; until it is answered the phase mechanic is held back.
  S.T = (S.T || 0) + dt;
  const on = k => !!(S[k] && S.T < S[k].until), bm = on('stun') ? .7 : on('boost') ? 1.5 : 1; // stun: missed attack, boost: blocked one
  const phLen = w.boss?.phLen || PH_LEN;
  const nPh = w.boss ? w.boss.ph.length : 0, bi = w.boss ? Math.min(nPh - 1, S.t / phLen | 0) : -1,
    ph = bi >= 0 ? w.boss.ph[bi] : null, chKey = (S.story ? 'story' : S.wave) + ':' + bi;
  if (ph && bi > 0 && dt > 0 && S.chKey !== chKey) { S.chKey = chKey; S.pend = { id: w.boss.id, bi, key: chKey }; ev.push({ type: 'choice', id: w.boss.id, bi }); }
  const mit = S.mit && S.mit.key === chKey ? S.mit.r : null;
  const fx = new Set(ph && !S.pend && mit !== 'good' ? ph.fx : []);
  const pk = ph ? ph.k * (mit == 'ok' ? .9 : mit == 'bad' ? 1.2 : 1) : 1;
  if (ph) rps = Math.max(rps, Math.min(S.ceilPrev || 0, w.rps * 3) * BOSS_CEIL * Math.min(1, .55 + .45 * S.t / 5)) * pk * BOSS_K;
  const pd = S.partDown && S.T < S.partDown.until ? S.partDown.k : null;

  const [R, Wr, A, I, J] = w.mix.map(x => x * rps);
  const edge = L.cdn ? I * .9 : 0, img = I - edge;
  const regM = 1 + .8 * (L.rg || 0); // each region adds 80% of a full stack: balancer, cluster, database, cache, workers
  const [Se, Lv, Bt] = (w.ex || (S.wave < 9 ? [0, 0, 0] : EX[Math.min(S.wave, 11) - 9])).slice(0, 3).map(x => x * rps);
  const sc = tier([0, 50, 110, 220], L.si) * regM, wc = tier([0, 60, 140, 300], L.ws) * regM;
  const miss = Math.max(0, Se - sc), lo = Math.max(0, Lv - wc);
  const blk = fx.has('sig') && S.t % 8 >= 3 ? 0 : BLOCK[L.waf]; // boss: new bot signature, firewall blind
  const bp = Bt * (1 - blk) + (fx.has('mimic') ? .15 * rps : 0);
  const all = rps + Se + Lv, core = R + Wr + A + img + J + Se + Lv;
  return { rps, R, Wr, A, I, J, img, Se, Lv, Bt, sc, wc, miss, lo, bp, all, core, regM, fx, bm, pd, bi, nPh, phLen, chKey };
}

// server cluster: finite sizes + USL
function clusterOf(S, L, dt, regM = 1, bm = 1) {
  const n = 1 + L.h;
  // shared session store (cache) lowers contention; pooling lowers coherence cost
  const alpha = USL_A * Math.pow(.72, Math.min(3, L.cache));
  const beta  = USL_B * Math.pow(.72, Math.min(3, L.cp));
  const usl = n / (1 + alpha * (n - 1) + beta * n * (n - 1));
  const c = cap(L) * usl / n * regM * bm; // effective capacity of one server (x regions, x boss boost/stun)
  const hot = n == 1 ? 1 : L.lb ? 1 / n : .7;

  // auto-scaler: metric arrives late, the new instance cold-starts, scale-in is slow
  const exTarget = L.ex && (S.m.cpu || 0) > .8 ? Math.min(1, L.ex * .3) : 0;
  S.ex = (S.ex || 0) + (exTarget - (S.ex || 0)) * Math.min(1, dt / (exTarget > (S.ex || 0) ? 4 : 8));
  const exF = S.ex || 0;
  const el = l => c * (1 + exF * Math.min(1, Math.max(0, l / c - .8)));
  return { n, alpha, beta, usl, c, hot, exF, el };
}

// cache: finite memory, concave hit rate, cold start
function cacheOf(S, L, w, rps, dt, regM = 1, fx = new Set(), pd = null) {
  S.warm = Math.max(0, (S.warm || 0) - dt);
  const csize = CACHE_SIZE[Math.min(L.cache, CACHE_SIZE.length - 1)] * regM * (pd == 'cache' ? 0 : 1);
  const working = 2 + rps / 120;
  let hit = csize ? .9 * csize / (csize + working) : 0;
  hit *= Math.max(0, 1 - .45 * w.mix[1]);
  hit *= 1 - Math.min(1, (S.warm || 0) / 2.5);
  if (fx.has('stampede')) hit = 0; // boss: the whole cache is invalidated at once
  return { hit, csize, working };
}

// how much of the offered load gets in: rate limiter + load balancer cap
function admissionOf(L, tr, cl, regM = 1, bm = 1, pd = null) {
  const load = tr.R + tr.Wr + 2 * tr.A + (L.gz ? 1.2 : 2) * tr.img + (L.q ? .2 : 5) * tr.J + tr.Se + 3 * tr.lo + .2 * (tr.Lv - tr.lo) + tr.bp;
  const lbCap = (LB_CAP[Math.min(L.lb, 3)] || 0) * regM * bm; // regions lift the balancer ceiling itself
  const lbLoad = tr.rps - tr.Lv + tr.Se + tr.bp;          // live uses the WS gateway, not the LB
  const lbAdmit = (L.lb ? Math.min(1, lbCap / Math.max(1, lbLoad)) : 1) * (pd == 'lb' && L.lb ? (L.rg ? .5 : 0) : 1); // dead balancer: a region halves the damage
  const rlCap = (cl.c / cl.hot) * (1 + cl.exF * .5);   // capacity the busiest server can absorb
  const admit0 = L.rl ? Math.min(1, .95 * rlCap / Math.max(1, load)) : 1;
  const admit = Math.min(admit0, lbAdmit);
  return { load, lbCap, lbLoad, admit };
}

// scripted failures (waves 12/13), then age them out
function failuresOf(S, L, w, dt, n, ev, tr) {
  if (w.boss && !S.pend && dt > 0) { // phase mechanics that fire once, after the incident is answered
    if (S.phKey !== tr.chKey) {
      S.phKey = tr.chKey;
      if (tr.fx.has('dbdown')) { S.dbDown = { age: 0 }; ev.push({ type: 'crash', what: 'db' }); }
      let hit1 = false;
      if (tr.fx.has('partkill')) {
        const cand = [L.lb && 'lb', L.cache && 'cache'].filter(Boolean);
        if (cand.length) { const k = rndPick(cand); S.partDown = { k, until: S.T + 10 }; ev.push({ type: 'crash', what: k }); hit1 = true; }
      }
      if (tr.fx.has('srvkill') || (tr.fx.has('partkill') && !hit1)) { S.down = { i: rndInt(n), age: 0 }; ev.push({ type: 'crash', what: 'a' }); }
    }
  }
  // chaos monkey (fx 'flap'): for the whole boss, random servers keep
  // disconnecting one or a few at a time and reconnecting a few seconds
  // later. A down server serves nothing (serversOf); a balancer with health
  // checks reroutes its share onto the survivors, everyone else eats the
  // dead share as errors. A good incident answer stops the monkey for that
  // phase (fx is empty then), so the list clears and servers reconnect.
  if (dt > 0 && tr.fx.has('flap')) {
    const flap = S.flap || (S.flap = { list: [], next: S.T + 1.5, shoutAt: 0 });
    flap.list = flap.list.filter(d => d.until > S.T && d.i < n);
    if (S.T >= flap.next) {
      flap.next = S.T + rndRange(2, 4);
      const alive = [...Array(n).keys()].filter(i => !flap.list.some(d => d.i === i));
      const maxDown = Math.max(1, Math.ceil(n / 3));
      let want = 1 + (rnd() < .35 ? 1 : 0) + (rnd() < .15 ? 1 : 0);
      want = Math.min(want, maxDown - flap.list.length, alive.length - 1);
      for (let j = 0; j < want; j++) {
        const i = alive.splice(rndInt(alive.length), 1)[0];
        flap.list.push({ i, since: S.T, until: S.T + rndRange(2.5, 5.5) });
      }
      if (want > 0 && S.T >= flap.shoutAt) { ev.push({ type: 'crash', what: 'a' }); flap.shoutAt = S.T + 8; }
    }
  } else if (dt > 0 && S.flap?.list.length) S.flap.list = [];
  for (const [at, what] of w.ev || (S.wave < 14 ? EV[S.wave] : []) || [])
    if (S.t < at && S.t + dt >= at) {
      if (what == 'db') S.dbDown = { age: 0 }; else S.down = { i: rndInt(n), age: 0 };
      ev.push({ type: 'crash', what });
    }
  if (S.down && (S.down.age += dt) > 8) S.down = null;
  if (S.dbDown && (S.dbDown.age += dt) > [8, 4, 1.5][L.sb]) S.dbDown = null;
}

// per-server shares of the admitted load, and how much of it completes.
// Down servers (a scripted crash, or the chaos monkey's flapping list) serve
// nothing: their share only survives if a balancer with health checks (or
// the story balancer, after a second) reroutes it onto the survivors, who
// then carry the extra load. Without that, the dead share is lost work.
function serversOf(S, L, cl, load, admit) {
  const down = new Map(); // index -> seconds down
  if (S.down && S.down.i < cl.n) down.set(S.down.i, S.down.age);
  for (const d of S.flap?.list || []) if (d.i < cl.n) down.set(d.i, Math.max(0, (S.T || 0) - d.since));
  const dx = down.size ? Math.min(...down.keys()) : -1;
  let shares = [...Array(cl.n)].map((_, i) => i ? (1 - cl.hot) / (cl.n - 1) : cl.hot);
  let cut = false;
  for (const [i, age] of down) {
    const rerouted = cl.n > 1 && L.lb > 0 && (L.hc > 0 && age >= [0, 3, 1][L.hc] || S.story && age >= 1);
    if (!rerouted || !shares[i]) continue;
    cut = true;
    const rest = shares.reduce((s, v, j) => down.has(j) ? s : s + v, 0), moved = shares[i];
    shares[i] = 0;
    if (rest > 0) shares = shares.map((v, j) => down.has(j) ? v : v + moved * v / rest);
  }
  const loads = shares.map(s => s * load * admit);

  const done = loads.reduce((s, l, i) => down.has(i) ? s : s + Math.min(l, cl.el(l) / (1 + .5 * Math.max(0, l / cl.el(l) - 1))), 0);
  const aok = load * admit ? done / (load * admit) : 1, f = admit * aok;
  const alive = loads.reduce((t, l, i) => down.has(i) ? t : t + l, 0);
  return { dx, down: [...down.keys()], cut, loads, done, aok, f, alive };
}

function queueOf(S, L, dt, f, J, regM = 1) {
  let jobs = 0, over = 0;
  if (L.q) {
    // dt=0 is a metrics refresh (paused buy/sell/upgrade): report the drain
    // rate the workers would sustain, without moving the queue itself
    jobs = Math.min(S.dbDown ? 0 : drain(L) * regM, dt ? S.queue / dt + f * J : drain(L) * regM);
    S.queue = Math.max(0, S.queue + (f * J - jobs) * dt);
    if (S.queue > 300) { over = dt ? (S.queue - 300) / dt : 0; S.queue = Math.min(S.queue, 300); }
  }
  return { jobs, over };
}

// database: max_connections, one write primary, shard skew, replica lag
function databaseOf(S, L, w, tr, hit, f, jobs, over, admit, aok, regM = 1, bm = 1, fx = new Set()) {
  const maxConn = (60 + 40 * Math.min(L.db, DBCAP.length - 1)) * regM;
  const perConn = 20 / (1 + .8 * L.cp);       // PgBouncer keeps fewer connections per server
  const conns = (1 + L.h) * perConn * (fx.has('api') && !L.cb ? 2 : 1); // boss: partner API timeouts pile up connections
  const connFactor = Math.min(1, maxConn / Math.max(1, conns));
  const shards = nsh(L);
  const skew = L.shard ? 1 - .35 * (1 - 1 / shards) * (L.cache ? .35 : 1) : 1;
  const shardEff = shards * skew;

  // index: heavy queries stop being full scans and reads get cheaper, but every write also updates it
  const qr = L.idx ? 1 + (w.q - 1) * .45 : w.q, ixR = L.idx ? .8 : 1, ixW = L.idx ? 1.15 : 1;
  const dbR = qr * ixR * f * (tr.R * (1 - hit) + .5 * tr.A + 3 * tr.miss + tr.bp);
  const dbW = w.q * ixW * (2 * f * tr.Wr + (L.q ? jobs : 2 * f * tr.J)) * (1 + .12 * (L.rg || 0)); // cross-region replication amplifies writes
  const dbReadCap = dbcap(L) * shardEff * (1 + .8 * L.rep) * (1 + .15 * L.cp) * connFactor * regM * bm * (fx.has('hotkey') ? .7 : 1);
  const dbWriteCap = dbcap(L) * shardEff * .6 * (1 + .15 * L.cp) * connFactor * regM * bm * (fx.has('rowlock') ? .5 : 1);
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
  // upkeep per part level; the auto-scaler only bills for the capacity it
  // has actually spun up, so scaling in during a quiet hour really saves
  // money (manual servers bill whether they are busy or not)
  const exFrac = L.ex ? Math.min(1, (S.ex || 0) / Math.min(1, L.ex * .3)) : 0;
  const up = Object.keys(U).reduce((s, k) => s + L[k] * U[k].upkeep * (k == 'ex' ? exFrac : 1), 0) * (1 + .25 * (L.rg || 0)); // every region runs its own copy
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
  S.money = Math.max(0, S.money + (db.ok * .13 * (S.story ? storyPay(S.level) : 1) * (1 - .5 * db.stale) - la.up) * dt);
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
    aok: sv.alive ? sv.done / sv.alive : 0, cut: sv.cut ? sv.dx : null, down: sv.down, dok: db.dok, admit: ad.admit,
    mix: w.mix, stale: db.stale, conn: db.conns / db.maxConn, conns: db.conns, maxConn: db.maxConn,
    lb: ad.lbCap ? ad.lbLoad / ad.lbCap : 0, lbCap: ad.lbCap, lbLoad: ad.lbLoad, rg: L.rg || 0, regM: tr.regM,
    boss: w.boss ? { id: w.boss.id, ph: tr.bi, n: tr.nPh } : null, ceil: S.ceil || 0,
    lag: db.lag, ex: cl.exF, usl: cl.usl, alpha: cl.alpha, beta: cl.beta,
    shards: db.shards, shardEff: db.shardEff, skew: db.skew, cacheSize: ca.csize, workingSet: ca.working, warm: S.warm,
    slo: allowed, budget: S.hp, nines: uptime > 0 ? Math.floor(-Math.log10(Math.max(1e-9, 1 - uptime))) : 0
  };
}

function computeStep(S, dt, waveFn){
  const ev = [];
  const w = waveFn(S.wave), L = S.L;
  const tr = trafficOf(S, w, L, ev, dt);
  const cl = clusterOf(S, L, dt, tr.regM, tr.bm);
  const ca = cacheOf(S, L, w, tr.rps, dt, tr.regM, tr.fx, tr.pd);
  const ad = admissionOf(L, tr, cl, tr.regM, tr.bm, tr.pd);
  failuresOf(S, L, w, dt, cl.n, ev, tr);
  const sv = serversOf(S, L, cl, ad.load, ad.admit);
  const qu = queueOf(S, L, dt, sv.f, tr.J, tr.regM);
  const db = databaseOf(S, L, w, tr, ca.hit, sv.f, qu.jobs, qu.over, ad.admit, sv.aok, tr.regM, tr.bm, tr.fx);
  const la = latencyOf(S, L, tr, cl, db, ad.load, ad.admit, ad.lbCap, ad.lbLoad);
  const ec = economyOf(S, dt, tr, db, la);
  blameOf(S, dt, tr, db, ad.admit, sv.aok, qu.over, ec.slow);
  // the player's current ceiling (rps they can sustain); bosses scale from the
  // last value seen in a normal wave, so buying everything is never enough
  const use = Math.max(.05, cl.hot * ad.load / Math.max(1, cl.c), db.udb, L.lb ? ad.lbLoad / Math.max(1, ad.lbCap) : 0),
    ceilNow = Math.min(1e6, tr.rps / use);
  S.ceil = S.ceil ? S.ceil + (ceilNow - S.ceil) * Math.min(1, dt / 4) : ceilNow;
  if (!w.boss && S.wave >= 12) S.ceilPrev = S.ceil;

  S.m = metricsOf(S, L, w, tr, cl, ca, ad, sv, db, la, ec.allowed);
  // sustainable rps at the current mix, crediting a ramped auto-scaler:
  // the busiest server against its effective capacity, the database, the
  // balancer. This is the number the forecast gauge compares against the
  // predicted peak, so buying/selling moves it immediately (dt=0 refresh).
  const busy = cl.hot * ad.load, useCap = Math.max(.05, busy / Math.max(1, cl.el(busy)), db.udb, L.lb ? ad.lbLoad / Math.max(1, ad.lbCap) : 0);
  S.m.capRps = Math.min(1e6, tr.rps / useCap);

  // boss attacks: the boss aims at one part; tap it before the ring runs out
  // (defend()). Timers run in real seconds (dt / speed), so x4 speed stays fair.
  if (w.boss && tr.bi >= 1 && !S.pend && dt > 0) {
    const rdt = dt / Math.max(1, speed || 1);
    if (S.atk) {
      if ((S.atk.left -= rdt) <= 0) {
        ev.push({ type: 'atk-miss', k: S.atk.k }); S.atk = null; S.atkIn = rndRange(ATK_GAP[0], ATK_GAP[1]);
        S.stun = { until: S.T + 6 * Math.max(1, speed || 1) }; S.hp = Math.max(0, S.hp - 3); S.missed++;
      }
    } else if ((S.atkIn = (S.atkIn ?? 3) - rdt) <= 0) {
      const cand = ['db', 'a' + rndInt(cl.n), L.lb && 'lb', L.cache && 'cache', L.waf && 'waf', L.rl && 'rl'].filter(k => k && k !== S.atkLast);
      const k = rndPick(cand); S.atkLast = k; S.atk = { k, left: ATK_WIN, win: ATK_WIN };
      ev.push({ type: 'atk', k });
    }
  } else if (S.atk && !S.pend && dt > 0) S.atk = null;

  S.t += dt;
  // dt=0 only refreshes S.m for the paused display: it must never end the
  // game or advance the wave, however close either was
  if (dt > 0 && S.hp <= 0) { ev.push({ type: 'lose' }); return ev; }
  if (dt > 0 && S.t >= (w.boss ? tr.nPh * tr.phLen : 30) && !S.story) { // story levels run on their own clock (levels.js)
    if (S.wave == 13 && S.mode < 2) { ev.push({ type: 'win' }); return ev; }
    if (w.boss) { // survived a boss: pay out and refill part of the error budget
      S.money += w.boss.reward; S.hp = Math.min(100, S.hp + 20); S.bosses++; S.atk = null; S.atkIn = null;
      ev.push({ type: 'boss-clear', id: w.boss.id, bonus: w.boss.reward });
    }
    S.wave++; S.t = 0; S.money += 45; S.warm = Math.max(S.warm, .6);
    ev.push({ type: 'wave-start', n: S.wave });
  }
  if (dt > 0 && S.story && w.boss && S.t >= tr.nPh * tr.phLen && !S.bossDone) {
    S.bossDone = true; S.money += w.boss.reward; S.hp = Math.min(100, S.hp + 20); S.bosses++; S.atk = null;
    ev.push({ type: 'boss-clear', id: w.boss.id, bonus: w.boss.reward });
  }
  return ev;
}

// Boss attack defence: tapping the targeted part stops the attack, repairs a
// little error budget and gives a short capacity boost.
function defend(S, k) {
  if (!S.atk || S.atk.k !== k) return false;
  S.atk = null; S.atkIn = rndRange(ATK_GAP[0], ATK_GAP[1]);
  S.boost = { until: (S.T || 0) + 8 * Math.max(1, speed || 1) }; S.hp = Math.min(100, S.hp + 1.5); S.blocked++;
  return true;
}

// The player's answer to a boss incident. r: 0 = best, 1 = half a fix, 2 = wrong.
//   best  -> the phase mechanic is cancelled and +8 error budget
//   half  -> mechanic still happens, traffic -10%
//   wrong -> mechanic happens, traffic +20%, -20 error budget, -10% coins
function resolveChoice(S, r) {
  if (!S.pend) return false;
  const R = ['good', 'ok', 'bad'][r];
  S.mit = { key: S.pend.key, r: R }; S.phKey = null; S.pend = null;
  if (R == 'bad') { S.hp = Math.max(1, S.hp - 20); S.money = Math.round(S.money * .9); }
  if (R == 'good') S.hp = Math.min(100, S.hp + 8);
  return true;
}
// Capacity of the player's current build against a forecast peak, measured
// by running the real engine on a clone at that rps and mix (mix sums to 10,
// like the level data). The auto-scaler is counted fully ramped and the
// cache warm, so the gauge answers "if the peak came now and stayed, could
// this build hold it?" — the same physics the wave itself will use.
function forecastCap(S, rps, mix) {
  const c = { ...S, L: { ...S.L }, m: {}, P: [], blame: { ...S.blame }, queue: 0,
    ex: Math.min(1, S.L.ex * .3), warm: 0, down: null, dbDown: null, flap: null,
    pend: null, atk: null, partDown: null, stun: null, boost: null };
  computeStep(c, 0, () => ({ name: '', tip: '', q: 1, rps, mix: mix.map(x => x / 10) }));
  return c.m.capRps || 0;
}
export {computeStep, defend, forecastCap, resolveChoice};
