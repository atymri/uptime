import {onLangChanged,setOnLangChanged,t} from './locale.js';
import {paused,setPaused} from './data.js';
import {setPause} from './ui.js';
/* first-run tour: pauses the game and spotlights the 7 key stats one by one */
const TOUR_KEY = 'uptime-tour-seen', TOUR_N = 7;
let tourI = -1, tourDone = null, tourRaf = 0;
function tourSeen() { try { return localStorage.getItem(TOUR_KEY) == '1'; } catch { return false; } }

function startTour(done, force) {
  if (!force && tourSeen()) { if (done) done(); return; }
  tourDone = done || null; tourI = 0;
  let o = document.getElementById('tour');
  if (!o) { o = document.createElement('div'); o.id = 'tour'; document.body.appendChild(o); }
  o.hidden = false; tourRender(); tourLoop();
}

function tourRender() {
  const o = document.getElementById('tour');
  if (!o || tourI < 0) return;
  const last = tourI == TOUR_N - 1, n = tourI + 1;
  o.innerHTML = `<div class="tspot"></div><div class="tcard" role="dialog" aria-live="polite">
    <span class="tn">${t('ui.tourOf', n, TOUR_N)}</span>
    <h3>${t('tour.' + n + '.t')}</h3><p>${t('tour.' + n + '.d')}</p>
    <div class="tb"><button data-skip>${t('ui.tourSkip')}</button><button class="go" data-next>${last ? t('ui.tourGo') : t('ui.tourNext')}</button></div>
    <i class="tail"></i></div>`;
  tourPlace();
}

function tourPlace() {
  const o = document.getElementById('tour');
  if (!o || o.hidden || tourI < 0) return;
  const el = document.getElementById('stats').children[tourI], spot = o.querySelector('.tspot'), card = o.querySelector('.tcard'), tail = o.querySelector('.tail');
  if (!el || !spot || !card) return;
  const r = el.getBoundingClientRect(), pad = 4;
  spot.style.cssText = `left:${r.left - pad}px;top:${r.top - pad}px;width:${r.width + pad * 2}px;height:${r.height + pad * 2}px`;
  const w = card.offsetWidth, cx = r.left + r.width / 2;
  const left = Math.max(10, Math.min(innerWidth - w - 10, cx - w / 2));
  card.style.left = left + 'px';
  card.style.bottom = (innerHeight - r.top + 20) + 'px';
  tail.style.left = Math.max(16, Math.min(w - 32, cx - left - 8)) + 'px';
}

function tourLoop() { cancelAnimationFrame(tourRaf); const f = () => { if (tourI < 0) return; tourPlace(); tourRaf = requestAnimationFrame(f); }; f(); }

function tourEnd() {
  const o = document.getElementById('tour'); if (o) { o.hidden = true; o.innerHTML = ''; }
  tourI = -1; cancelAnimationFrame(tourRaf);
  try { localStorage.setItem(TOUR_KEY, '1'); } catch {}
  const d = tourDone; tourDone = null; if (d) d();
}




// replay from the settings menu


// re-render the card when the language changes


export {TOUR_KEY,TOUR_N,startTour,tourDone,tourEnd,tourI,tourLoop,tourPlace,tourRaf,tourRender,tourSeen};

// side effects (listeners, DOM inserts) run once from main, in original script order
export function initTour(){
document.addEventListener('click', e => {
  if (tourI < 0) return;
  if (e.target.closest('[data-next]')) { if (tourI >= TOUR_N - 1) tourEnd(); else { tourI++; tourRender(); } }
  else if (e.target.closest('[data-skip]')) tourEnd();
});
document.addEventListener('keydown', e => {
  if (tourI < 0) return;
  if (e.key == 'Escape') tourEnd();
  else if (e.key == 'Enter' || e.key == 'ArrowRight' || e.key == 'ArrowLeft') { e.preventDefault(); if (tourI >= TOUR_N - 1) tourEnd(); else { tourI++; tourRender(); } }
});
document.getElementById('tourbtn').onclick = () => {
  if (tourI >= 0) return;
  const was = paused; setPaused(true); setPause();
  startTour(() => { setPaused(was); setPause(); }, true);
};
{ const prev = onLangChanged; setOnLangChanged(() => { if (prev) prev(); tourRender(); }); }
}
