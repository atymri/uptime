import {t} from './locale.js';
import {ICONS} from './icons.js';

/* sound.js: every noise the game makes is synthesized with WebAudio.
   No audio files and no library, so the game stays vanilla and offline.
   The context is created only from a real user gesture (autoplay policy);
   until then every sfx call is a no-op. */

const KEY = 'uptime-sound';
let muted = false;
try { muted = localStorage.getItem(KEY) == 'off'; } catch {}

let ctx = null, master = null, sfxBus = null, musicBus = null, noiseBuf = null;
let crowdGain = null, crowdFilter = null, crowdLevel = 0;
let musicState = () => ({ scene: 'menu', intensity: 0 });
let step = 0, nextNoteAt = 0, timer = 0, lastErrorAt = -10;

const clamp01 = v => Math.max(0, Math.min(1, v || 0));
const midi = n => 440 * Math.pow(2, (n - 69) / 12);
const jitter = (amount = .025) => 1 + (Math.random() * 2 - 1) * amount;

function ensureAudio() {
  if (muted) return false;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  if (!ctx) {
    ctx = new AC();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -24; comp.knee.value = 18; comp.ratio.value = 8;
    comp.attack.value = .004; comp.release.value = .18;
    comp.connect(ctx.destination);

    master = ctx.createGain(); master.gain.value = .9; master.connect(comp);
    sfxBus = ctx.createGain(); sfxBus.gain.value = .9; sfxBus.connect(master);
    musicBus = ctx.createGain(); musicBus.gain.value = .5; musicBus.connect(master);

    // stadium crowd: one looping noise bed through a bandpass, silent
    // until level 3 reports traffic (setCrowd). No files, like everything.
    crowdFilter = ctx.createBiquadFilter(); crowdFilter.type = 'bandpass';
    crowdFilter.frequency.value = 500; crowdFilter.Q.value = .45;
    crowdGain = ctx.createGain(); crowdGain.gain.value = 0;
    crowdFilter.connect(crowdGain); crowdGain.connect(sfxBus);

    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const crowd = ctx.createBufferSource(); crowd.buffer = noiseBuf; crowd.loop = true;
    crowd.connect(crowdFilter); crowd.start();
  }
  if (ctx.state == 'suspended') ctx.resume().catch(() => {});
  startMusic();
  return true;
}

function tone({ f, to, at = 0, dur = .12, type = 'triangle', gain = .05, bus = sfxBus, bend = 0 }) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + at;
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(Math.max(20, f * jitter(bend)), t0);
  if (to) osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + Math.min(.012, dur / 3));
  g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
  osc.connect(g); g.connect(bus);
  osc.start(t0); osc.stop(t0 + dur + .03);
}

function noise({ at = 0, dur = .12, gain = .03, from = 900, to, type = 'bandpass', q = .8, bus = sfxBus }) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + at;
  const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
  const filter = ctx.createBiquadFilter(), g = ctx.createGain();
  filter.type = type; filter.Q.value = q;
  filter.frequency.setValueAtTime(from, t0);
  if (to) filter.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + Math.min(.015, dur / 3));
  g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
  src.connect(filter); filter.connect(g); g.connect(bus);
  src.start(t0, Math.random() * .5); src.stop(t0 + dur + .03);
}

const seq = (notes, { gap = .09, dur = .16, type = 'triangle', gain = .05, at = 0 } = {}) =>
  notes.forEach((n, i) => tone({ f: midi(n), at: at + i * gap, dur, type, gain }));

/* ---- effects: short, quiet, and never identical twice ---- */
function sfxClick() {
  tone({ f: 680, to: 520, dur: .055, type: 'square', gain: .018, bend: .04 });
  noise({ dur: .03, gain: .008, from: 2600, type: 'highpass' });
}
function sfxCard(dir = 1) {
  noise({ dur: .14, gain: .035, from: dir < 0 ? 1700 : 520, to: dir < 0 ? 520 : 1700, q: .65 });
  tone({ f: dir < 0 ? 523 : 392, to: dir < 0 ? 392 : 523, at: .035, dur: .09, gain: .018, bend: .015 });
}
function sfxBuy() {
  tone({ f: 988, dur: .07, type: 'sine', gain: .055, bend: .01 });
  tone({ f: 1319, at: .055, dur: .13, type: 'sine', gain: .05, bend: .01 });
  noise({ dur: .035, gain: .012, from: 3200, type: 'highpass' });
}
function sfxUpgrade() {
  seq([72, 76, 79, 84], { gap: .055, dur: .15, type: 'square', gain: .026 });
  tone({ f: midi(60), dur: .2, type: 'triangle', gain: .025 });
}
function sfxSell() {
  seq([79, 74, 69], { gap: .06, dur: .13, type: 'sine', gain: .045 });
  noise({ at: .12, dur: .06, gain: .012, from: 2400, type: 'highpass' });
}
function sfxRegion() {
  seq([60, 67, 72, 76, 79], { gap: .07, dur: .22, type: 'sine', gain: .045 });
  noise({ dur: .3, gain: .016, from: 600, to: 2400, q: .7 });
  tone({ f: midi(48), dur: .34, type: 'triangle', gain: .035 });
}
function sfxDenied() {
  tone({ f: 220, to: 185, dur: .11, type: 'triangle', gain: .028, bend: .01 });
}
function sfxWave() {
  noise({ dur: .28, gain: .026, from: 420, to: 1500, q: .6 });
  seq([67, 72, 76], { gap: .075, dur: .2, type: 'triangle', gain: .045, at: .03 });
  tone({ f: midi(48), at: .03, dur: .3, type: 'sine', gain: .035 });
}
/* Budget trouble is a nudge, not an alarm clock: soft, and at most one
   every three seconds no matter how many requests are failing. */
function sfxError(force = false) {
  if (!ctx || muted) return;
  const now = ctx.currentTime;
  if (!force && now - lastErrorAt < 3) return;
  lastErrorAt = now;
  tone({ f: 196, to: 147, dur: .2, type: 'triangle', gain: .04, bend: .008 });
  tone({ f: 208, to: 156, dur: .2, type: 'sine', gain: .018 });
}
function sfxCrash() {
  sfxError(true);
  noise({ dur: .32, gain: .045, from: 900, to: 140, type: 'lowpass', q: .7 });
  tone({ f: 330, to: 82, dur: .34, type: 'sawtooth', gain: .026 });
}
function sfxUnlock() {
  seq([76, 79, 83, 88], { gap: .06, dur: .18, type: 'sine', gain: .045 });
  noise({ at: .16, dur: .18, gain: .014, from: 4200, type: 'highpass' });
}
function sfxBoss() { // low alarm sting when the boss aims / arrives
  tone({ f: midi(38), dur: .4, type: 'sawtooth', gain: .04 });
  tone({ f: midi(39), at: .12, dur: .4, type: 'sawtooth', gain: .035 });
  noise({ dur: .25, gain: .02, from: 300, to: 90, type: 'lowpass' });
}
function sfxChoice(r) { // 0 best / 1 half / 2 wrong
  if (r == 0) seq([72, 76, 79, 84], { gap: .06, dur: .18, type: 'sine', gain: .045 });
  else if (r == 1) seq([69, 72], { gap: .09, dur: .16, type: 'triangle', gain: .04 });
  else { tone({ f: 220, to: 110, dur: .35, type: 'sawtooth', gain: .035 }); noise({ dur: .2, gain: .025, from: 700, to: 150, type: 'lowpass' }); }
}
function sfxDefend() {
  seq([79, 84, 88], { gap: .05, dur: .14, type: 'square', gain: .028 });
  noise({ dur: .12, gain: .02, from: 1800, to: 3600, q: .8 });
}
function sfxAtkMiss() {
  tone({ f: 330, to: 98, dur: .3, type: 'sawtooth', gain: .04 });
  noise({ dur: .22, gain: .035, from: 900, to: 160, type: 'lowpass' });
}
function sfxBossClear() {
  seq([60, 64, 67, 72, 76, 79, 84], { gap: .09, dur: .26, type: 'square', gain: .032 });
  [48, 55, 60].forEach((n, i) => tone({ f: midi(n), at: i * .18, dur: .4, type: 'triangle', gain: .04 }));
}
/* referee whistle: a shrill square with a fast trill, n peeps */
function sfxWhistle(n = 1) {
  for (let i = 0; i < n; i++) {
    const at = i * .28;
    tone({ f: 2350, at, dur: .2, type: 'square', gain: .016 });
    tone({ f: 2350, at: at + .05, dur: .15, type: 'square', gain: .012 });
    noise({ at, dur: .2, gain: .012, from: 2350, q: 6 });
  }
}
/* crowd roar swell on top of the bed: attack, goal, VAR hush */
function sfxCrowd(level = .5) {
  noise({ dur: 1.6, gain: .02 + level * .05, from: 420, to: 700 + level * 500, q: .5 });
  noise({ at: .15, dur: 1.2, gain: level * .03, from: 1100, to: 1600, q: .6 });
}
/* continuous crowd bed follows the traffic level 3 reports (0..1) */
function setCrowd(v) {
  crowdLevel = clamp01(v);
  if (!ctx || !crowdGain) return;
  const g = muted ? 0 : crowdLevel * .055;
  crowdGain.gain.setTargetAtTime(g, ctx.currentTime, .4);
  crowdFilter.frequency.setTargetAtTime(420 + crowdLevel * 650, ctx.currentTime, .4);
}
function sfxWin() {
  seq([72, 76, 79, 84, 79, 84, 88], { gap: .11, dur: .28, type: 'square', gain: .03 });
  [48, 55, 60, 64].forEach((n, i) => tone({ f: midi(n), at: i * .22, dur: .34, type: 'triangle', gain: .035 }));
}
function sfxLose() {
  seq([69, 65, 62, 57], { gap: .16, dur: .34, type: 'triangle', gain: .045 });
  tone({ f: midi(45), at: .48, dur: .55, type: 'sine', gain: .045 });
  noise({ at: .45, dur: .4, gain: .018, from: 500, to: 120, type: 'lowpass' });
}

/* ---- music: a small chiptune loop (Am - F - C - G) on eighth notes.
   Menu: slow and sparse. Game: tempo, hats, arpeggio and brightness all
   follow the traffic intensity main.js reports. ---- */
const CHORDS = [
  { bass: 45, arp: [57, 60, 64, 69] },
  { bass: 41, arp: [53, 57, 60, 65] },
  { bass: 48, arp: [55, 60, 64, 67] },
  { bass: 43, arp: [55, 59, 62, 67] },
];
const MELODY = [69, 0, 72, 76, 74, 72, 69, 0, 65, 0, 69, 72, 69, 65, 64, 0,
  67, 0, 72, 76, 79, 76, 74, 72, 74, 0, 71, 74, 79, 0, 76, 0];

function scheduleStep(at, scene, intensity) {
  const bar = Math.floor(step / 8) % 4, pos = step % 8, chord = CHORDS[bar];
  const delay = Math.max(0, at - ctx.currentTime);
  const busy = scene == 'game' ? intensity : 0;

  if (pos % (scene == 'menu' ? 4 : 2) == 0)
    tone({ f: midi(chord.bass), at: delay, dur: .34, type: 'triangle', gain: .052, bus: musicBus });
  if (scene == 'game' && busy > .35 && pos % 2 == 1)
    tone({ f: midi(chord.bass + 12), at: delay, dur: .16, type: 'square', gain: .012, bus: musicBus });

  const note = MELODY[step % MELODY.length];
  if (note && (scene == 'game' || pos % 2 == 0))
    tone({ f: midi(note), at: delay, dur: scene == 'menu' ? .3 : .2, type: 'square', gain: scene == 'menu' ? .016 : .02 + busy * .008, bus: musicBus });

  if (scene == 'game' && busy > .5)
    tone({ f: midi(chord.arp[pos % 4] + 12), at: delay, dur: .13, type: 'sine', gain: .012 + busy * .01, bus: musicBus });
  if (scene == 'game' && busy > .25 && pos % 2 == 1)
    noise({ at: delay, dur: .035, gain: .006 + busy * .008, from: 6500, type: 'highpass', bus: musicBus });
  if (scene == 'game' && busy > .72 && pos % 4 == 2)
    noise({ at: delay, dur: .09, gain: .012, from: 1800, type: 'bandpass', q: .7, bus: musicBus });
}

function musicTick() {
  if (!ctx || muted) return;
  const { scene = 'menu', intensity = 0 } = musicState() || {};
  const busy = scene == 'game' ? clamp01(intensity) : 0;
  const bpm = scene == 'menu' ? 92 : 104 + busy * 40;
  const stepDur = 60 / bpm / 2;
  if (nextNoteAt < ctx.currentTime - .25) nextNoteAt = ctx.currentTime + .05;
  while (nextNoteAt < ctx.currentTime + .28) {
    scheduleStep(nextNoteAt, scene, busy);
    nextNoteAt += stepDur;
    step = (step + 1) % 64;
  }
  const target = scene == 'menu' ? .34 : .42 + busy * .22;
  musicBus.gain.setTargetAtTime(target, ctx.currentTime, .25);
}

function startMusic() {
  if (!ctx || muted || timer) return;
  nextNoteAt = Math.max(nextNoteAt, ctx.currentTime + .06);
  musicTick();
  timer = setInterval(musicTick, 100);
}
function stopMusic() {
  if (timer) clearInterval(timer);
  timer = 0;
}

/* ---- mute button, rendered next to every language button ---- */
const soundLabel = () => t(muted ? 'ui.soundOff' : 'ui.soundOn');
const soundButtonHTML = () => `${muted ? ICONS.soundOff : ICONS.soundOn}<span>${soundLabel()}</span>`;

function syncSoundButtons() {
  document.querySelectorAll('[data-sound]').forEach(b => {
    b.innerHTML = soundButtonHTML();
    b.setAttribute('aria-pressed', String(!muted));
    b.title = t(muted ? 'ui.soundTurnOn' : 'ui.soundTurnOff');
    b.setAttribute('aria-label', b.title);
  });
}

function setMuted(v) {
  muted = !!v;
  try { localStorage.setItem(KEY, muted ? 'off' : 'on'); } catch {}
  syncSoundButtons();
  if (muted) {
    stopMusic();
    if (master && ctx) master.gain.setTargetAtTime(0, ctx.currentTime, .03);
    setCrowd(0);
  } else if (ensureAudio()) {
    master.gain.setTargetAtTime(.9, ctx.currentTime, .03);
    sfxClick();
  }
}

/* Buttons with their own sound (buy, sell, wave start, cards...) are
   excluded here so nothing ever plays twice. */
const OWN_SOUND = '[data-sound],[data-buy],[data-rm],[data-step],[data-ch],.qcard,#start,#fs,#deck .thm,#act button';
function initSound(getMusicState) {
  if (getMusicState) musicState = getMusicState;
  syncSoundButtons();
  const unlock = () => { if (!muted) ensureAudio(); };
  document.addEventListener('pointerdown', unlock);
  document.addEventListener('keydown', unlock);
  document.addEventListener('click', e => {
    const soundBtn = e.target.closest?.('[data-sound]');
    if (soundBtn) { setMuted(!muted); return; }
    if (muted || !ctx) return;
    const b = e.target.closest?.('button');
    if (b && !b.disabled && !b.closest(OWN_SOUND)) sfxClick();
    else if (!b && e.target.closest?.('#home .info,#home .half')) sfxClick();
  });
}

export {
  initSound, setMuted, soundButtonHTML, syncSoundButtons,
  sfxAtkMiss, sfxBoss, sfxBossClear, sfxBuy, sfxCard, sfxChoice, sfxClick, sfxCrash, sfxDefend, sfxDenied, sfxError, sfxLose, sfxRegion,
  sfxSell, sfxUnlock, sfxUpgrade, sfxWave, sfxWhistle, sfxCrowd, setCrowd, sfxWin,
};
