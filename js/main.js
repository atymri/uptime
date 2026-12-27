import {$} from './core.js';
import {lang,setLang,toggleLang} from './locale.js';
import {S,clock,last,paused,setClock,setLast,speed} from './data.js';
import {reset,sim,spawn} from './sim.js';
import {draw} from './draw.js';
import {act,hud,mascot,pic,ready,rot,initUi} from './ui.js';
import {openHome,initMenu} from './menu.js';
import './rng.js';
import './engine.js';
import {initTour} from './tour.js';
import './levels.js';
import {initStory} from './story.js';
import {initFavicon} from './favicon.js';
/* bootstrap: frame loop + init */
function frame(now){const dt=Math.min(.05,(now-last)/1000||0);setLast(now);setClock(clock+(dt));
 const hold=rot.matches;for(let i=0;i<speed&&!paused&&!hold;i++)sim(dt);
 if(!paused&&!hold){S.spawn+=dt*speed*Math.min(4,1+S.m.rps/80);while(S.spawn>1){S.spawn--;if(S.P.length<22)spawn()}}
 draw(dt);act();if((frame.n=(frame.n||0)+1)%12==0)hud();requestAnimationFrame(frame)}

initFavicon();initUi();initTour();initMenu();initStory();
document.addEventListener('click',e=>{if(e.target.closest('[data-lang]'))toggleLang()});
reset(0);sim(.001);ready();

openHome();
mascot($('rotate').querySelector('.mascot'),0);for(const e of $('rotate').querySelectorAll('[data-k]'))pic(e,e.dataset.k);
setLang(lang);
requestAnimationFrame(frame);

export {frame};
