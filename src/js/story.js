import {$,cv} from './core.js';
import {pairText,t} from './locale.js';
import {paused,setPaused} from './data.js';
import {nodes,reset,sim} from './sim.js';
import {crashBanner,setShout,view} from './draw.js';
import {panel,ready,setPause,startOverAsk} from './ui.js';
import {botSVG,closeChapters,closeDeck,home,layer,openChapters,openHome,setGameInert} from './menu.js';
import {storyHint,storyLevelDef,storyReact,storyResult,storySetup} from './levels.js';
import {sfxClick,sfxCrash,sfxLose,sfxUnlock,sfxWin} from './sound.js';
/* story.js: level dialogue, mascot and spotlight, for any defined level. */
let curLevel=0;
let storyOn=false,talk=null,talkRaf=0,storyWatch=0,entered=false;
const nodeRect=k=>{const q=nodes()[k];if(!q)return null;const r=cv.getBoundingClientRect(),s=view.s;return{left:r.left+view.x+(q[0]-58)*s,top:r.top+view.y+(q[1]-48)*s,width:116*s,height:122*s}};
const elRect=s=>{const e=document.querySelector(s);if(!e)return null;const r=e.getBoundingClientRect();return r.width?r:null};

// [persian, english, target, wait-until, cleanup]
// info: a lone explanation, so its button says "got it"; later lines of a talk always do
function say(lines,done,info){talk={lines,i:0,done,info,was:paused};const e=storyLayer();e.hidden=false;e.classList.toggle('enter',!entered);entered=true;renderTalk();cancelAnimationFrame(talkRaf);follow()}
function storyLayer(){let e=$('story');if(!e){e=layer('story');e.innerHTML='<div class="spot"></div><div class="dlg" role="dialog" aria-live="polite"><div class="who"></div><p></p><div class="foot"><button class="go" data-next></button></div></div><div class="guide"></div>'}return e}
function renderTalk(){const e=storyLayer(),[fa,en,at,wait]=talk.lines[talk.i];
 if(!wait&&talk.i<talk.lines.length)setPaused(true);
 if(wait&&at&&at()===null)setPaused(true);
 const box=e.querySelector('.dlg');
 // measured before follow() can move the box to the top
 e.classList.remove('up');talk.bottom=parseFloat(getComputedStyle(box).bottom);
 e.querySelector('.who').textContent=t('story.bit');e.querySelector('p').innerHTML=pairText([fa,en]);
 const go=e.querySelector('.go'),end=talk.i==talk.lines.length-1;
 go.textContent=talk.info||talk.i>0?t('story.gotIt'):end?t('ui.play'):t('story.next');e.querySelector('.foot').hidden=!!wait;
 e.querySelector('.guide').innerHTML=botSVG('guide');e.classList.toggle('act',!!wait)}
function next(){if(!talk)return;talk.lines[talk.i][4]?.();if(++talk.i<talk.lines.length)return renderTalk();const d=talk.done;hideTalk();if(d)d()}
function hideTalk(){talk=null;cancelAnimationFrame(talkRaf);const e=$('story');if(e)e.hidden=true}
function follow(){if(!talk)return;const e=$('story'),[,,at,wait]=talk.lines[talk.i],r=at&&at(),sp=e.querySelector('.spot'),p=6;
 if(r)Object.assign(sp.style,{left:r.left-p+'px',top:r.top-p+'px',width:r.width+2*p+'px',height:r.height+2*p+'px'});
 else Object.assign(sp.style,{left:'50%',top:'50%',width:'0px',height:'0px'});
 sp.classList.toggle('none',!r);
 // the box moves to the top only if it would cover what it is pointing at
 const box=e.querySelector('.dlg'),end=innerHeight-talk.bottom,bl=box.offsetLeft,br=bl+box.offsetWidth;
 e.classList.toggle('up',!!r&&r.top-p<end&&r.top+r.height+p>end-box.offsetHeight&&r.left<br&&r.left+r.width>bl);
 // next to a tall panel there is no room above or below, so the box steps aside
 const tall=!!r&&r.height>innerHeight*.35;e.classList.toggle('aside',tall);
 if(tall){e.classList.remove('up');e.style.setProperty('--aw',Math.min(780,r.left-24-e.querySelector('.guide').offsetWidth)+'px')}
 talkRaf=requestAnimationFrame(follow);if(wait&&wait())next()}

function storyStart(level=0){curLevel=level;closeDeck();closeChapters();setGameInert(false);storyOn=true;entered=false;reset(0);storySetup(level);sim(.001);ready();say(storyLevelDef(level).intro,storyResume)}
function storyStop(){storyOn=false;hideTalk()}
function storyResume(){setPaused(false);setPause()}
// after a new problem the game waits, so the player can think and shop
function storyHold(){setPaused(true);setPause();$('start').style.display='block';$('start').textContent=t('story.continue')}
function storyEvent(e){
 if(e.type=='crash'){sfxCrash();return crashBanner(setShout(t('story.serverCrashed')))}
 if(e.type=='talk'){if(e.beat.open?.length)sfxUnlock();panel();return say(typeof e.beat.say=='function'?e.beat.say():e.beat.say,storyHold)}
 if(e.type=='react')return say([storyReact(e.beat.id)],storyResume,true);
 if(e.type=='hint')return say([storyHint()],storyHold,true);
 storyEnd(true)}
function storyEnd(win){setPaused(true);setPause();(win?sfxWin:sfxLose)();say(win?storyResult().lines:[['سایت از کار افتاد. اشکالی نداره، دوباره امتحان کنیم.','The site went down. That’s fine, let’s try again.']],()=>{storyStop();if(win){openHome();home.hidden=true;openChapters()}else storyStart(curLevel)})}


// while the mascot talks, only the highlighted control can be used
const inSpot=e=>{const r=talk.lines[talk.i][2]?.();return r&&e.clientX>=r.left-8&&e.clientX<=r.left+r.width+8&&e.clientY>=r.top-8&&e.clientY<=r.top+r.height+8};



export {curLevel,elRect,entered,follow,hideTalk,inSpot,next,nodeRect,renderTalk,say,storyEnd,storyEvent,storyHold,storyLayer,storyOn,storyResume,storyStart,storyStop,storyWatch,talk,talkRaf};

// side effects (listeners, DOM inserts) run once from main, in original script order
export function initStory(){
$('rst').onclick=()=>storyOn?storyStart(curLevel):startOverAsk();
for(const type of['pointerdown','click'])window.addEventListener(type,e=>{if(!talk)return;const wait=talk.lines[talk.i][3];
 if(wait&&inSpot(e))return;e.stopPropagation();e.preventDefault();// only the dialogue's own button moves on
 if(type=='click'&&!wait&&e.target.closest?.('[data-next]')){sfxClick();next()}},true);
window.addEventListener('keydown',e=>{if(!talk)return;e.stopPropagation();
 // Enter/Space still work, but only on the focused button
 if(e.key!='Tab'&&!e.target.closest?.('[data-next]'))e.preventDefault()},true);
}
