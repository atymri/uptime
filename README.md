<p align="center">
  <img src="assets/logo.svg" alt="Uptime" width="430">
</p>

<p align="center">
  <a href="https://atymri.github.io/uptime/"><img src="assets/play-button.svg" alt="▶ Play Uptime" width="260"></a>
</p>

<p align="center">
  <strong>A tower-defense game about keeping a website online.</strong><br>
  The sale starts, the story goes viral, the final kicks off — and everyone shows up at once.
  Buy servers, caches and load balancers before your error budget runs out.
</p>

<p align="center">
  runs in the browser, phone or desktop · playable in English or Persian
</p>

<p align="center">
  <img src="assets/home.png" alt="Home screen: Endless and Story modes" width="49%">
  <img src="assets/gameplay.png" alt="Gameplay: wave 4, load balancer, three servers, cache and database holding at 100% uptime" width="49%">
</p>
<p align="center">
  <img src="assets/levels.png" alt="Story level deck" width="49%">
  <img src="assets/mobile.png" alt="Mobile landscape gameplay" width="49%">
</p>

<p align="center">
  <img src="assets/gameplay.gif" alt="Gameplay: wave 22 at 1,219 requests/second — nine servers, cache, replicas and shards holding at 100% uptime" width="880">
</p>

## How to play

Visitors send requests — pages, data, sign-ins, images, jobs. You start with one small
server and one database, and traffic grows every wave.

- **Buy parts** from the dock (click, or drag them onto the map). New parts unlock as waves pass.
- **Keep everything under 100%.** A saturated server answers 504, a crushed database
  answers 500, a full queue answers 507 — and every error spends your error budget.
  Spend it all and the site goes down.
- **Watch the tail, not just the average.** The stats bar shows response time, p95, p99,
  errors, uptime and CPU. A slow p99 drains the budget too.
- Pause any time to think, run at 2×/4× when things are calm, right-click a part to
  remove it for a partial refund. Your first server and database always stay.

## Modes

**Story** — eight chapters and 34 levels, following the structure of
*System Design Interview* volumes 1–2. Chapter 1, “System Design Basics”, has seven
levels, each one a bad day at work. Only its first three levels are playable now; the
other four, including the finale boss fight, and chapters 2–8 are locked,
coming soon.

| # | Level | The problem |
|---|-------|-------------|
| 1 | Sale's on, site's gone | Sale night, and everyone shows up at once. |
| 2 | We went viral. Send help | A tiny café's video is suddenly everywhere. |
| 3 | Goal! And we're offline | Derby, 87th minute, level. A goal sends everyone to your site in three seconds. |
| 4 | Results are out, so is the server | Exam results day. |
| 5 | Who deployed on Friday? | A weekend of one breakage after another. |
| 6 | Bots with nothing to do | An army of bots hits your site. |
| 7 | Breathe, database, breathe | The data no longer fits in one database. |

**Endless** — fourteen waves of growing traffic (20 to 420 requests/second), then
generated waves keep coming and keep growing. From wave 15 you can buy extra
**regions**: each one raises every capacity ceiling, at the price of more upkeep,
latency and write traffic. Every fifth wave from 20 is a **boss fight** — a viral
post, a DDoS, a flash sale, a chaos monkey flapping your servers up and down for
60 seconds — with incident questions to answer under pressure. How long can you last?

## The parts

Twenty-two parts unlock over the waves, grouped the way they'd sit in a real system:

- **Compute** — bigger server, extra server, auto-scaler, load balancer,
  WebSocket gateway, health check
- **Data** — bigger database, cache, read replica, connection pool, shard,
  search index, standby database, database index
- **Traffic** — CDN, rate limiter, circuit breaker, compression, firewall, region
- **Async** — message queue, queue worker

Each one does what it does in real life, including the annoying parts: more servers
help less than you'd hope, a cache only helps if reads repeat, and one hot shard
can ruin your whole evening.

## Run it locally

No build step and no runtime dependencies — but the game uses ES modules, so it
needs a local server instead of `file://`:

```sh
git clone https://github.com/atymri/uptime.git
cd uptime
python3 -m http.server 8000
# open http://localhost:8000
```

Any static server works (`npx serve`, etc.).

## Tests

```sh
npm test                  # unit tests (node:test)
node tests/headless.mjs    # plays whole games headlessly: idle loses, bots win
npm run lint              # ESLint (dev-only)
```

## How it's built

Vanilla HTML, CSS and JavaScript. Canvas for the map, native ES modules, zero
runtime dependencies, no bundler. The comic look — thick ink outlines, flat colours,
graph paper — is hand-drawn in code; the mascot is one SVG face whose mouth flips
when things go wrong.

```
index.html      page shell
src/
  css/          tokens, stage, dock, menu, overlays, responsive
  js/
    data.js     waves, parts catalog, themes
    engine.js   the simulation math (queues, latency, USL curve)
    sim.js      game state and the tick loop
    draw.js     canvas art for every part
    ui.js       dock, panels, popups, buying and selling
    menu.js     home screen, chapter decks and the story level deck
    chapters.js eight-chapter story structure and future level catalog
    story.js    level dialogue and spotlight
    locales/    fa.js / en.js — every string, both languages
tests/          unit tests + headless full-game checks
assets/         logo, fonts and screenshots for this README
```

The game is fully bilingual: Persian (RTL, Vazirmatn/Lalezar) and English, switchable
from every screen, with light and dark themes. Sound is synthesized live with
WebAudio — effects plus a chiptune loop that speeds up as traffic rises — so there
are no audio files either.

