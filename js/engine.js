// engine.js: pure simulation step. It mutates the given state object S
// (money, hp, queue, metrics...) and returns the events the UI should react to.
// It never touches the DOM, the canvas, or the clock — so it can run headless in Node.
//
// computeStep(S, dt, waveFn) -> [events]
//   events: { type:'wave-start', n } | { type:'crash', what: 'a' | 'db' | 'wipe' } | { type:'boss-clear', id, bonus }
//           { type:'lose' } | { type:'win' }
//
// Scaling physics (see PROMPT.txt §1):
//   • servers come from a finite size catalog (Nano … Metal)
//   • horizontal scaling follows the Universal Scalability Law, so 4 servers ≠ 4×
//   • the database has a finite connection limit and a single write primary
//   • shards inherit a hot key, replicas lag, the cache is finite, the LB has a cap
//   • the auto-scaler needs a few seconds before new capacity helps
//   • latency is sampled lognormally, so p50 / p95 / p99 come for free
//   • regions (wave 15+) multiply every finite ceiling, but cost money, latency, lag and write traffic
//   • the wave function may return shape(t), ex, ev (scripted failures) and boss, used by endless waves
function computeStep(S, dt, waveFn){
  const ev = [];
  const w = waveFn(S.wave), L = S.L;
  let rps = w.rps;
  if (S.wave == 1) rps *= .6 + .5 * S.t / 30;
  if (S.wave == 2 && S.t % 10 > 7) rps *= 2;     // short bursts
  // traffic ramps up over the first 5 s of every wave instead of jumping to full load
  if (S.wave > 0) rps *= Math.min(1, .55 + .45 * S.t / 5);
  // ---- boss waves & abilities: traffic is measured against the player's own ceiling, so owning everything is not enough
  S.T = (S.T || 0) + dt;
  const on = k => !!(S[k] && S.T < S[k].until), bm = on('stun') ? .7 : on('boost') ? 1.5 : 1;   // stun: a missed boss attack, boost: a blocked one
  const nPh = w.boss ? w.boss.ph.length : 0, bi = w.boss ? Math.min(nPh - 1, S.t / PH_LEN | 0) : -1, ph = bi >= 0 ? w.boss.ph[bi] : null, chKey = S.wave + ':' + bi;
  // phases 2 and 3 open with an INCIDENT: the game pauses and the player picks one of three answers (see resolveChoice).
  // Until they answer, the phase's mechanic is held back; afterwards the answer decides how bad it is.
  if (ph && bi > 0 && S.chKey !== chKey) { S.chKey = chKey; S.pend = { id: w.boss.id, bi, key: chKey }; ev.push({ type: 'choice', id: w.boss.id, bi }); }
  const mit = S.mit && S.mit.key === chKey ? S.mit.r : null;
  const fx = new Set(ph && !S.pend && mit !== 'good' ? ph.fx : []);
  const pk = ph ? ph.k * (mit == 'ok' ? .9 : mit == 'bad' ? 1.2 : 1) : 1;
  if (ph) rps = Math.max(rps, Math.min(S.ceilPrev || 0, w.rps * 3) * BOSS_CEIL * Math.min(1, .55 + .45 * S.t / 5)) * pk * BOSS_K;
  const pd = S.partDown && S.T < S.partDown.until ? S.partDown.k : null;
  const rgN = L.rg || 0, regM = 1 + .8 * rgN;   // each region adds 80% of a full stack: balancer, cluster, database, cache, workers

  const [R, Wr, A, I, J] = w.mix.map(x => x * rps);
  const edge = L.cdn ? I * .9 : 0, img = I - edge;
  const [Se, Lv, Bt] = (w.ex || (S.wave < 9 ? [0, 0, 0] : EX[Math.min(S.wave, 11) - 9])).slice(0, 3).map(x => x * rps);
  const sc = tier([0, 50, 110, 220], L.si) * regM, wc = tier([0, 60, 140, 300], L.ws) * regM;
  const miss = Math.max(0, Se - sc), lo = Math.max(0, Lv - wc);
  const blk = fx.has('sig') && S.t % 8 >= 3 ? 0 : BLOCK[L.waf];   // boss: new bot signature, firewall blind
  const bp = Bt * (1 - blk) + (fx.has('mimic') ? .15 * rps : 0);
  const all = rps + Se + Lv, core = R + Wr + A + img + J + Se + Lv;

  // ---- server cluster: finite sizes + USL ---------------------------------
  const n = 1 + L.h;
  // shared session store (cache) lowers contention; pooling lowers coherence cost
  const alpha = USL_A * Math.pow(.72, Math.min(3, L.cache));
  const beta  = USL_B * Math.pow(.72, Math.min(3, L.cp));
  const usl = n / (1 + alpha * (n - 1) + beta * n * (n - 1));
  const c = cap() * usl / n * regM * bm;   // effective capacity of one server (x regions)
  const total = c * n;                // effective cluster capacity = cap · USL
  const hot = n == 1 ? 1 : L.lb ? 1 / n : .7;

  // auto-scaler: metric arrives late, the new instance cold-starts, scale-in is slow
  const exTarget = L.ex && (S.m.cpu || 0) > .8 ? Math.min(1, L.ex * .2) : 0;
  S.ex = (S.ex || 0) + (exTarget - (S.ex || 0)) * Math.min(1, dt / (exTarget > (S.ex || 0) ? 4 : 8));
  const exF = S.ex || 0;
  const el = l => c * (1 + exF * Math.min(1, Math.max(0, l / c - .8)));

  // ---- cache: finite memory, concave hit rate, cold start ------------------
  S.warm = Math.max(0, (S.warm || 0) - dt);
  const csize = CACHE_SIZE[Math.min(L.cache, CACHE_SIZE.length - 1)] * regM * (pd == 'cache' ? 0 : 1);
  const working = 2 + rps / 120;
  let hit = csize ? .9 * csize / (csize + working) : 0;
  hit *= Math.max(0, 1 - .45 * w.mix[1]);
  hit *= 1 - Math.min(1, (S.warm || 0) / 2.5);
  if (fx.has('stampede')) hit = 0;   // boss: the whole cache is invalidated at once

  const load = R + Wr + 2 * A + (L.gz ? 1.2 : 2) * img + (L.q ? .2 : 5) * J + Se + 3 * lo + .2 * (Lv - lo) + bp;

  // ---- load balancer: a part with its own finite rps capacity -------------
  const lbCap = (LB_CAP[Math.min(L.lb, 3)] || 0) * regM * bm;
  const lbLoad = rps - Lv + Se + bp;          // live uses the WS gateway, not the LB
  const lbAdmit = (L.lb ? Math.min(1, lbCap / Math.max(1, lbLoad)) : 1) * (pd == 'lb' && L.lb ? (L.rg ? .5 : 0) : 1);   // a dead balancer: a second region halves the damage
  const rlCap = (c / hot) * (1 + exF * .5);   // capacity the busiest server can absorb
  const admit0 = L.rl ? Math.min(1, .95 * rlCap / Math.max(1, load)) : 1;
  const admit = Math.min(admit0, lbAdmit);

  // scripted failures (waves 12/13), then age them out
  for (const [at, what] of w.ev || EV[S.wave] || [])
    if (S.t < at && S.t + dt >= at) {
      if (what == 'db') S.dbDown = { age: 0 }; else if (what == 'wipe') S.warm = 2.5; else S.down = { i: rndInt(n), age: 0 };
      ev.push({ type: 'crash', what });
    }
  if (w.boss && !S.pend) {   // phase mechanics that fire once, when the phase starts (after the player answered the incident)
    const key = S.wave + ':' + bi;
    if (S.phKey !== key) {
      S.phKey = key;
      if (fx.has('dbdown')) { S.dbDown = { age: 0 }; ev.push({ type: 'crash', what: 'db' }); }
      let hit1 = false;
      if (fx.has('partkill')) {
        const cand = [L.lb && 'lb', L.cache && 'cache'].filter(Boolean);
        if (cand.length) { const k = rndPick(cand); S.partDown = { k, until: S.T + 10 }; ev.push({ type: 'crash', what: k }); hit1 = true; }
      }
      if (fx.has('srvkill') || (fx.has('partkill') && !hit1)) { S.down = { i: rndInt(n), age: 0 }; ev.push({ type: 'crash', what: 'a' }); }
    }
  }
  if (S.down && (S.down.age += dt) > 8) S.down = null;
  if (S.dbDown && (S.dbDown.age += dt) > [8, 4, 1.5][L.sb]) S.dbDown = null;

  const dx = S.down && S.down.i < n ? S.down.i : -1;
  const cut = dx >= 0 && n > 1 && L.lb > 0 && L.hc > 0 && S.down.age >= [0, 3, 1][L.hc];
  let shares = [...Array(n)].map((_, i) => i ? (1 - hot) / (n - 1) : hot);
  if (cut) shares = shares.map((v, i) => i == dx ? 0 : v / (1 - shares[dx]));
  const loads = shares.map(s => s * load * admit);

  const done = loads.reduce((s, l, i) => i == dx ? s : s + Math.min(l, el(l) / (1 + .5 * Math.max(0, l / el(l) - 1))), 0);
  const aok = load * admit ? done / (load * admit) : 1, f = admit * aok;
  const alive = loads.reduce((t, l, i) => i == dx ? t : t + l, 0);

  let jobs = 0, over = 0;
  if (L.q) {
    jobs = Math.min(S.dbDown ? 0 : drain() * regM, S.queue / dt + f * J);
    S.queue = Math.max(0, S.queue + (f * J - jobs) * dt);
    if (S.queue > 300) { over = (S.queue - 300) / dt; S.queue = 300; }
  }

  // ---- database: max_connections, one write primary, shard skew, lag ------
  const maxConn = (60 + 40 * Math.min(L.db, DBCAP.length - 1)) * regM;
  const perConn = 20 / (1 + .8 * L.cp);       // PgBouncer keeps fewer connections per server
  const conns = n * perConn * (fx.has('api') && !L.cb ? 2 : 1);   // boss: partner API timeouts pile up connections
  const connFactor = Math.min(1, maxConn / Math.max(1, conns));
  const shards = nsh();
  const skew = L.shard ? 1 - .35 * (1 - 1 / shards) * (L.cache ? .35 : 1) : 1;
  const shardEff = shards * skew;

  // index: heavy queries stop being full scans and reads get cheaper, but every write also updates it
  const qr = L.idx ? 1 + (w.q - 1) * .45 : w.q, ixR = L.idx ? .8 : 1, ixW = L.idx ? 1.15 : 1;
  const dbR = qr * ixR * f * (R * (1 - hit) + .5 * A + 3 * miss + bp);
  const dbW = w.q * ixW * (2 * f * Wr + (L.q ? jobs : 2 * f * J)) * (1 + .12 * rgN);   // cross-region replication amplifies writes
  const dbReadCap = dbcap() * shardEff * (1 + .8 * L.rep) * (1 + .15 * L.cp) * connFactor * regM * bm * (fx.has('hotkey') ? .7 : 1);
  const dbWriteCap = dbcap() * shardEff * .6 * (1 + .15 * L.cp) * connFactor * regM * bm * (fx.has('rowlock') ? .5 : 1);
  const ur = dbR / Math.max(1, dbReadCap), uwr = dbW / Math.max(1, dbWriteCap);
  const udb = Math.max(ur, uwr);
  const dok = Math.min(1, 1 / udb);
  const touch = f * (R * (1 - hit) + Wr + A + (L.q ? 0 : J) + miss);
  const bk = S.dbDown ? f * (Wr + A + (L.q ? 0 : J) + (L.rep ? 0 : R * (1 - hit) + miss)) : touch * (1 - dok);
  const sh = L.cb ? bk * .7 : 0;
  const failed = Math.max(0, core * admit * (1 - aok) + bk - sh + over), thr = core * (1 - admit) + sh;
  const ok = Math.max(0, all - failed - thr), bad = (failed + .3 * thr) / all;

  // replicas lag more when writes are heavy; that lag shows up as stale reads
  const lag = (L.rep ? Math.min(2.5, L.rep * (.15 + .55 * Math.min(1, dbW / Math.max(1, dbWriteCap)))) : 0) + .2 * rgN;   // regions lag behind each other
  const stale = Math.min(.6, L.cache * .015 + lag * .25 + (L.rep ? w.mix[1] * .1 : 0));

  const up = Object.keys(U).reduce((s, k) => s + L[k] * U[k][3], 0) * (1 + .25 * rgN);   // every region runs its own copy
  const ua = hot * load * admit / Math.max(1, c);
  const lat = (20 / (1 - .9 * Math.min(ua, .95)) + touch / Math.max(1, core) * 15 * qr / (1 - .9 * Math.min(udb, .95)) + (L.q ? 0 : J / rps * 400) + Math.min(L.shard, 3) * 8
    + rgN * 9 + Math.max(0, conns / maxConn - 1) * 30 + (L.lb ? Math.max(0, lbLoad / lbCap - 1) * 40 : 0) + lag * 8) * (1 - I / rps)
    + I / rps * (L.cdn ? 4 + Math.abs((S.pos?.cdn?.[0] ?? 200) - (S.pos?.users?.[0] ?? 55)) / 25 : 90);

  // latency is lognormal with mean `lat`; p50/p95/p99 are its exact quantiles. (They used to be random
  // samples, so p95 could jump over 300 ms by chance while every panel looked green.)
  const sig = .6, med = Math.max(1, lat) * Math.exp(-sig * sig / 2);
  const p50 = med, p95 = med * Math.exp(1.645 * sig), p99 = med * Math.exp(2.326 * sig);

  // stale reads (lagging replicas / cache) annoy users, so they pay less
  S.money = Math.max(0, S.money + (ok * .13 * (1 - .5 * stale) - up) * dt);
  S.served += ok * dt;
  S.failed = (S.failed || 0) + Math.max(0, all - ok) * dt;

  // SLO 99%: bad errors (and a slow p95 tail) spend the error budget, i.e. the old HP bar
  const allowed = .01, slow = p95 > 350 ? Math.min(1, (p95 - 350) / 350) : 0;
  const pressure = Math.max(0, bad - allowed) + slow * .03;
  // budget refills while errors are low, drains smoothly (at most 3.5 HP/s) when they are not
  S.hp = Math.max(0, Math.min(100, S.hp + dt * Math.max(-3.5, Math.min(2, 2 - pressure * 30))));

  // remember what has been eating the budget lately, so the game-over screen blames the real cause
  const bl = S.blame || (S.blame = { db: 0, app: 0, thr: 0, queue: 0, slow: 0, conn: 0 }), dec = Math.exp(-dt / 5);
  const part = { app: core * admit * (1 - aok) / all, thr: .3 * thr / all, queue: over / all, slow: slow * .03,
    [conns / maxConn > 1.15 ? 'conn' : 'db']: (bk - sh) / all };
  let top = 'app', topV = -1;
  for (const k in bl) { const v = Number.isFinite(part[k]) ? Math.max(0, part[k]) : 0; bl[k] = bl[k] * dec + v * dt; if (bl[k] > topV) { topV = bl[k]; top = k; } }
  S.cause = top;

  // the player's current ceiling (rps they can sustain). Bosses are scaled from the last value seen in a normal wave.
  const use = Math.max(.05, hot * load / Math.max(1, c), udb, L.lb ? lbLoad / Math.max(1, lbCap) : 0), ceilNow = Math.min(1e6, rps / use);
  S.ceil = S.ceil ? S.ceil + (ceilNow - S.ceil) * Math.min(1, dt / 4) : ceilNow;
  if (!w.boss && S.wave >= 12) S.ceilPrev = S.ceil;

  const served = S.served, failedAll = S.failed || 0;
  const uptime = served + failedAll > 0 ? served / (served + failedAll) : 1;
  S.m = {
    rps: all + Bt, lat, p50, p95, p99, uptime, err: failed / all, thr: thr / all,
    us: sc ? Se / sc : 0, uw: wc ? Lv / wc : 0, xs: [Se / rps, Lv / rps, Bt / rps],
    cpu: Math.min(1, ua), mem: Math.min(1, .2 + rps * lat / (n * 40000) + S.queue / 600 + (L.idx ? .05 : 0)),
    udb, ur, wdb: uwr, hit, up, loads, c, aok: alive ? done / alive : 0, cut: cut ? dx : null, dok, admit,
    mix: w.mix, stale, conn: conns / maxConn, conns, maxConn, lb: lbCap ? lbLoad / lbCap : 0, lbCap, lbLoad,
    rg: rgN, regM, boss: w.boss ? { id: w.boss.id, ph: bi, n: nPh } : null, ceil: S.ceil,
    lag, ex: exF, usl, alpha, beta, shards, shardEff, skew, cacheSize: csize, workingSet: working, warm: S.warm,
    slo: allowed, budget: S.hp, nines: uptime > 0 ? Math.floor(-Math.log10(Math.max(1e-9, 1 - uptime))) : 0
  };

  // ---- boss attacks: the boss aims at one of your parts. Tap it on the map before the ring runs out (see defend()).
  // Timers run in real seconds (dt / speed), so x4 speed doesn't make them unfair. A miss stuns capacity and costs error budget.
  if (w.boss && bi >= 1 && !S.pend) {
    const rdt = dt / Math.max(1, typeof speed == 'number' ? speed : 1);
    if (S.atk) {
      if ((S.atk.left -= rdt) <= 0) {
        ev.push({ type: 'atk-miss', k: S.atk.k }); S.atk = null; S.atkIn = rndRange(ATK_GAP[0], ATK_GAP[1]);
        S.stun = { until: S.T + 6 * (rdt ? dt / rdt : 1) }; S.hp = Math.max(0, S.hp - 3); S.missed = (S.missed || 0) + 1;
      }
    } else if ((S.atkIn = (S.atkIn ?? 3) - rdt) <= 0) {
      const cand = ['db', 'a' + rndInt(n), L.lb && 'lb', L.cache && 'cache', L.waf && 'waf', L.rl && 'rl'].filter(k => k && k !== S.atkLast);
      const k = rndPick(cand); S.atkLast = k; S.atk = { k, left: ATK_WIN, win: ATK_WIN };
      ev.push({ type: 'atk', k });
    }
  } else if (S.atk && !S.pend) S.atk = null;

  S.t += dt;
  if (S.hp <= 0) { ev.push({ type: 'lose' }); return ev; }
  if (S.t >= (w.boss ? nPh * PH_LEN : 30)) {
    if (S.wave == 13 && S.mode < 2) { ev.push({ type: 'win' }); return ev; }
    if (w.boss) {   // survived a boss: pay out and refill part of the error budget
      S.money += w.boss.reward; S.hp = Math.min(100, S.hp + 20); S.bosses = (S.bosses || 0) + 1; S.atk = null; S.atkIn = null;
      ev.push({ type: 'boss-clear', id: w.boss.id, bonus: w.boss.reward });
    }
    S.wave++; S.t = 0; S.money += 45; S.warm = Math.max(S.warm, .6);
    ev.push({ type: 'wave-start', n: S.wave });
  }
  return ev;
}


// Boss attack defence: tapping the part the boss is aiming at stops the attack, repairs a little error budget
// and gives a short capacity boost. Returns false when that part is not the one being targeted.
function defend(S, k) {
  if (!S.atk || S.atk.k !== k) return false;
  S.atk = null; S.atkIn = rndRange(ATK_GAP[0], ATK_GAP[1]);
  S.boost = { until: (S.T || 0) + 8 * Math.max(1, typeof speed == 'number' ? speed : 1) }; S.hp = Math.min(100, S.hp + 1.5); S.blocked = (S.blocked || 0) + 1;
  return true;
}

// The player's answer to a boss incident. r: 0 = best, 1 = half a fix, 2 = wrong.
//   best  -> the phase mechanic is cancelled and +8 error budget
//   half  -> mechanic still happens, traffic -10%
//   wrong -> mechanic happens, traffic +20%, and an immediate hit: -20 error budget, -10% coins
function resolveChoice(S, r) {
  if (!S.pend) return false;
  const R = ['good', 'ok', 'bad'][r];
  S.mit = { key: S.pend.key, r: R }; S.phKey = null; S.pend = null;
  if (R == 'bad') { S.hp = Math.max(1, S.hp - 20); S.money = Math.round(S.money * .9); }
  if (R == 'good') S.hp = Math.min(100, S.hp + 8);
  return true;
}
