import {$} from './core.js';
import {_d,lang,t} from './locale.js';
import {setPaused,theme} from './data.js';
import {reset,sim} from './sim.js';
import {clamp,closeMenu,pic,ready} from './ui.js';
import {storyStart,storyStop} from './story.js';
import {ICONS} from './icons.js';
import {CHAPTERS} from './chapters.js';
import {sfxCard,soundButtonHTML,syncSoundButtons} from './sound.js';
/* menu.js: home screen (story / endless) and the story level deck */
const num=n=>lang=='fa'?_d(''+n):''+n;

/* one face for every mascot: same eyes, the mouth just flips when worried */
function botSVG(kind){
 const sad=kind=='endless',lit=sad?'#ffcf3f':'#55ee84',k='stroke="#0b0f0c" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"';
 const flame=(x,y,s,d)=>`<g transform="translate(${x} ${y}) scale(${s})"><g class="flame" style="animation-delay:${d}s"><path d="M0 0C-20 0-26-18-18-36-14-48-6-54-4-68 4-52 8-50 11-40 14-44 15-49 14-54 26-38 30-12 16-3 12 0 6 0 0 0Z" fill="#ff7448" ${k}/><path d="M1-4C-9-4-12-14-5-26-3-31 0-33 0-39 7-28 14-18 11-10 9-6 6-4 1-4Z" fill="#ffe033"/></g></g>`;
 const drop=(x,y,d)=>`<g transform="translate(${x} ${y})"><path class="drop" style="animation-delay:${d}s" d="M0-14C6-5 9-1 9 4a9 9 0 0 1-18 0C-9-1-6-5 0-14Z" fill="#7fdcff" ${k}/></g>`;
 const slot=y=>`<rect x="56" y="${y}" width="94" height="27" rx="7" fill="#2d333b" ${k}/>${[0,1,2].map(i=>`<rect class="led" style="animation-delay:${i*.3}s" x="${65+i*17}" y="${y+8}" width="11" height="11" rx="3" fill="${i<2?lit:'#fff'}"/>`).join('')}<rect x="120" y="${y+9}" width="21" height="9" rx="2" fill="#59636e"/>`;
 return `<svg class="bot" viewBox="0 0 220 260" aria-hidden="true">
 ${sad?flame(48,248,1,0)+flame(105,252,.75,.2)+flame(176,246,1.15,.4):''}
 <g class="body">
 <rect x="62" y="218" width="26" height="16" rx="4" fill="#3d444d" ${k}/><rect x="120" y="218" width="26" height="16" rx="4" fill="#3d444d" ${k}/>
 <path d="M45 58 78 39H192L159 58Z" fill="#fff" ${k}/><path d="M159 58 192 39V200L159 220Z" fill="#a9b8c6" ${k}/>
 <rect x="45" y="58" width="114" height="162" rx="12" fill="#fff" ${k}/>
 ${[0,1,2,3].map(i=>`<path d="M169 ${82+i*19}l14-8" fill="none" ${k}/>`).join('')}
 <rect x="56" y="70" width="94" height="84" rx="17" fill="#0d1117" ${k}/>
 <g class="eyes" fill="${lit}"><ellipse cx="82" cy="100" rx="9" ry="13"/><ellipse cx="124" cy="100" rx="9" ry="13"/><g fill="#fff"><circle cx="85" cy="95" r="3.5"/><circle cx="127" cy="95" r="3.5"/></g></g>
 <path d="${sad?'M81 141Q103 107 125 141Z':'M81 124Q103 158 125 124Z'}" fill="${lit}" stroke="${lit}" stroke-width="5" stroke-linejoin="round"/>
 ${slot(163)}${slot(195-2)}
 ${kind=='story'?`<g class="cap"><path d="M72 40v18q33 13 66 0V40Z" fill="#3d444d" ${k}/><path d="M105 3 182 29 105 55 28 29Z" fill="#262c34" ${k}/><path d="M165 33q9 12 9 32" fill="none" stroke="#ffcf3f" stroke-width="5"/><circle cx="174" cy="70" r="8" fill="#ffcf3f" ${k}/></g>`:''}
 </g>${sad?drop(30,82,0)+drop(203,112,.7):''}</svg>`}

const city=()=>`<div class="city">${[[2,46],[17,72],[36,55],[55,66],[72,48],[87,60]].map(([x,h])=>`<i style="left:${x}%;height:${h}%"></i>`).join('')}</div><div class="clouds"></div>`;
let home=null,deck=null,chapters=null,focusMode=null,deckAt=0,homeBusy=false;
function layer(id){let e=$(id);if(!e){e=document.createElement('div');e.id=id;e.className='nofix';document.body.appendChild(e)}return e}

/* menus are their own screens: while one is open the game scene under it
   is hidden outright, so no frame of a transition can flash it through */
function setGameInert(v){document.querySelector('.game').inert=v;document.body.classList.toggle('menu-open',v)}
function openHome(){closeDeck();closeChapters();setGameInert(true);if(typeof storyStop=='function')storyStop();setPaused(true);$('over').style.display='none';
 focusMode=null;homeBusy=false;home=layer('home');home.hidden=false;renderHome()}
function renderHome(){
 const half=(m,title,text)=>`<section class="half ${m}" data-pick="${m}">${city()}<div class="rays"></div></section>`;
 const info=(m,title,text)=>`<div class="info ${m}" data-pick="${m}">${botSVG(m)}<h2>${title}</h2><p>${text}</p><button class="play" data-go="${m}">${t('ui.play')}</button></div>`;
 home.className='nofix';
 home.innerHTML=half('endless')+half('story')+'<div class="seam"></div>'
 +info('endless',t('ui.endless'),t('ui.endlessDesc'))
 +info('story',t('ui.storyMode'),t('ui.storyDesc'))
 +`<div class="logo2"><svg viewBox="0 0 64 56"><g fill="#fff" stroke="#0b0f0c" stroke-width="4"><rect x="3" y="4" width="40" height="14" rx="4"/><rect x="3" y="21" width="40" height="14" rx="4"/><rect x="3" y="38" width="40" height="14" rx="4"/><path d="M46 14 62 32H53V52H40V32H31Z" fill="#55ee84"/></g></svg><b>Uptime</b></div><div class="home-actions"><button class="langbtn" data-lang>${ICONS.globe} ${t('ui.lang')}</button><button class="soundbtn" data-sound>${soundButtonHTML()}</button></div>`;
 syncSoundButtons();setFocus(focusMode)}
function setFocus(m){focusMode=m;home.dataset.focus=m||'';for(const b of home.querySelectorAll('.play'))b.tabIndex=0;placeRays()}
// rays are centred exactly on the mascot: x follows the seam (--cut), y the bot's
// layout centre scaled about the info column's centre, matching the focus scale
function placeRays(){if(!home||home.hidden)return;const W=home.clientWidth,H=home.clientHeight,cut=focusMode=='story'?20:focusMode=='endless'?80:50;
 for(const m of['endless','story']){const h2=home.querySelector('.info.'+m+' h2'),rays=home.querySelector('.half.'+m+' .rays');if(!h2||!rays)continue;
  const scale=!focusMode?1:focusMode==m?1.05:.45;
  // SVG has no offsetTop: bot centre = title top - gap - half the bot height
  const cy=H/2+(h2.offsetTop-.014*H-Math.min(.38*H,.27*W)/2-H/2)*scale;
  if(!rays.dataset.placed){rays.style.transition='none';rays.dataset.placed=1;requestAnimationFrame(()=>rays.style.transition='')}
  rays.style.left=((m=='story'?cut/2+50:cut/2)/100*W)+'px';
  rays.style.top=cy+'px'}}
function startMode(m){if(homeBusy)return;homeBusy=true;home.classList.add('leaving',m);
 setTimeout(()=>{if(m=='story'){openChapters();home.hidden=true}else{home.hidden=true;setGameInert(false);reset(2);sim(.001);ready()}homeBusy=false},520)}


/* ---- chapter decks ---- */
const CHAPTER_ART={
 scale:'<circle cx="24" cy="42" r="13" fill="#fff"/><path d="M37 42h25l18-22M62 42h18M62 42l18 22"/><rect x="80" y="8" width="34" height="26" rx="5" fill="#fff"/><rect x="80" y="50" width="34" height="26" rx="5" fill="#fff"/><path d="M114 21h15M114 63h15"/><ellipse cx="143" cy="42" rx="13" ry="24" fill="#fff"/><path d="M130 42h26"/>',
 hash:'<circle cx="80" cy="42" r="29" stroke-dasharray="7 6"/><circle cx="80" cy="13" r="10" fill="#fff"/><circle cx="106" cy="57" r="10" fill="#fff"/><circle cx="54" cy="57" r="10" fill="#fff"/><path d="M80 42 96 24" stroke="#ff5c52"/><circle cx="80" cy="42" r="6" fill="#ffe934"/>',
 fanout:'<circle cx="34" cy="42" r="15" fill="#fff"/><path d="M49 42h28l30-25M77 42h30M77 42l30 25"/><circle cx="121" cy="15" r="11" fill="#fff"/><circle cx="121" cy="42" r="11" fill="#fff"/><circle cx="121" cy="69" r="11" fill="#fff"/>',
 video:'<rect x="18" y="14" width="62" height="52" rx="8" fill="#fff"/><path d="M43 27l24 13-24 13Z" fill="#ff5c52"/><path d="M88 22h22M88 42h34M88 62h22"/><rect x="116" y="14" width="24" height="16" fill="#fff"/><rect x="116" y="54" width="24" height="16" fill="#fff"/>',
 map:'<path d="M28 8v68M62 8v68M96 8v68M130 8v68M14 25h132M14 50h132" stroke-width="4"/><path d="M80 10c-17 0-27 11-27 24 0 18 27 40 27 40s27-22 27-40c0-13-10-24-27-24Z" fill="#ff5c52" stroke-linejoin="round"/><circle cx="80" cy="35" r="9" fill="#fff"/>',
 queue:'<rect x="16" y="24" width="25" height="38" rx="5" fill="#fff"/><rect x="49" y="24" width="25" height="38" rx="5" fill="#fff"/><rect x="82" y="24" width="25" height="38" rx="5" fill="#fff"/><path d="M41 43h8M74 43h8M107 43h14"/><path d="M121 62V25l13 18 13-28" stroke="#ff5c52"/>',
 storage:'<rect x="18" y="12" width="58" height="58" rx="7" fill="#fff"/><path d="M18 31h58M37 12v58M57 12v58"/><path d="M91 58V28M91 28h24l-7 10 7 10H91" fill="#ffe934"/><rect x="124" y="52" width="22" height="18" fill="#fff"/>',
 exchange:'<path d="M34 10v64M126 10v64M34 24h92M34 42h92M34 60h92"/><path d="M48 24l22-8M48 42l30-8M48 60l18-8" stroke="#1a7f37"/><path d="M112 16l-22 8M112 34l-30 8M112 52l-18 8" stroke="#ff5c52"/><circle cx="80" cy="42" r="7" fill="#ffe934"/>'};
const chapterArt=k=>`<svg viewBox="0 0 160 84" aria-hidden="true"><g fill="none" stroke="#0b0f0c" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">${CHAPTER_ART[k]}</g></svg>`;
function openChapters(){closeDeck();chapters=layer('chapters');chapters.hidden=false;setGameInert(true);renderChapters()}
function closeChapters(){if(chapters)chapters.hidden=true}
function renderChapters(){
 const card=(c,i)=>`<article class="chapter-deck${c.open?'':' locked'}"><div class="chapter-card">
  <div class="chapter-badge"><span>${t('ui.chapter')} ${num(i+1)}</span></div>
  <div class="chapter-art">${chapterArt(c.art)}</div>
  <h2>${t('chapter.'+(i+1)+'.title')}</h2>
  <button class="chapter-open" data-chapter="${i}" ${c.open?'':'disabled'}>${c.open?t('ui.openChapter'):ICONS.lock+t('ui.soon')}</button>
 </div></article>`;
 chapters.className='nofix';
 chapters.innerHTML=city()+`<main class="chapters-main"><div class="chapters-top">
  <button class="lang" data-lang>${ICONS.globe} ${t('ui.lang')}</button><h1>${t('ui.chapters')}</h1><p class="chapters-credit">${t('ui.bookCredit')} · <a href="https://github.com/ksuhas/system-design-notes" target="_blank" rel="noopener noreferrer">${t('ui.bookRepo')}</a></p><button class="back">${t('ui.back')}</button></div>
  <section class="chapters-board" aria-label="${t('ui.chapters')}">${[1,2].map(v=>`<div class="chapter-volume"><b>${t('ui.volume')} ${num(v)}</b></div><div class="chapters-grid">${CHAPTERS.map((c,i)=>c.volume==v?card(c,i):'').join('')}</div>`).join('')}</section>
  <div class="chapters-dots">${CHAPTERS.map((c,i)=>`<i class="${i?'':'on'}" aria-hidden="true"></i>`).join('')}<button data-chapters-next aria-label="${t('ui.next')}">›</button></div></main>`;
}

/* ---- story deck ---- */
const LEVELS=[
 ['users'],
 ['ex'],
 ['lb'],
 ['idx'],
 ['cb'],
 ['rl'],
 ['shard']];
const OPEN=[0,1]; // levels 1-2 are open; levels 3-7, including the finale, are coming soon
function openDeck(at=0){deck=layer('deck');deck.hidden=false;setGameInert(true);deckAt=clamp(at,0,LEVELS.length-1);renderDeck(true)}
function closeDeck(){if(deck)deck.hidden=true}
const themeLabel=()=>(theme=='dark'?ICONS.sun:ICONS.moon)+t(theme=='dark'?'ui.light':'ui.dark');
function renderDeck(deal){deck.innerHTML=city()+`<button class="back">${t('ui.back')}</button><button class="thm">${themeLabel()}</button><button class="lang" data-lang>${ICONS.globe} ${t('ui.lang')}</button><button class="sound" data-sound>${soundButtonHTML()}</button><h2>${t('ui.levels')}</h2><div class="pile">${LEVELS.map(([k],i)=>`<article class="qcard c${i%4}${OPEN.includes(i)?'':' locked'}${deal?' deal':''}" data-i="${i}" style="--i:${i}">
 <header><span>${t('ui.level')} ${num(i+1)}</span></header><div class="pic"><canvas width="160" height="160" data-k="${k}"></canvas></div><h3>${t('level.'+(i+1)+'.title')}</h3><p>${t('level.'+(i+1)+'.desc')}</p>
 <button data-level="${i}" ${OPEN.includes(i)?'':'disabled'}>${OPEN.includes(i)?t('ui.startShort'):ICONS.lock+t('ui.soon')}</button></article>`).join('')}</div>
 <nav><button data-step="-1" aria-label="previous">‹</button><div class="dots">${LEVELS.map(()=>'<i></i>').join('')}</div><button data-step="1" aria-label="next">›</button></nav>`;
 for(const e of deck.querySelectorAll('[data-k]'))pic(e,e.dataset.k);syncSoundButtons();place()}
function place(){const mid=Math.round(deckAt);deck.querySelectorAll('.qcard').forEach((e,i)=>{const d=i-deckAt,a=Math.abs(d);e.style.zIndex=50-Math.round(a*5);
  e.style.transform=`rotate(${d*4.3}deg) scale(${1-a*.015})`; // wide-radius fan: pivot far below the pile, each card steps ~64% of a card width so neighbours stay readable, levels always left-to-right
  e.style.opacity=clamp((3.2-a)*1.2,0,1);e.style.pointerEvents=a>2.8?'none':'';e.inert=a>2.8;
  e.classList.toggle('top',i==mid)});
 deck.querySelectorAll('.dots i').forEach((e,i)=>e.classList.toggle('on',i==mid));
 const [a,b]=deck.querySelectorAll('[data-step]');a.disabled=mid==0;b.disabled=mid==LEVELS.length-1}
const step=d=>{const to=clamp(Math.round(deckAt)+d,0,LEVELS.length-1);if(to!=Math.round(deckAt))sfxCard(d);deckAt=to;place()};

// drag anywhere on the deck (mouse or finger): the fan follows, then snaps to the nearest card
let swipe=null,swiped=false,wheelSum=0,wheelAt=0;
const dragging=on=>deck.querySelectorAll('.qcard').forEach(e=>e.classList.toggle('drag',on));


const swipeEnd=e=>{if(!swipe||e.pointerId!=swipe.id)return;const from=swipe.at;swipe=null;if(!swiped)return;
 let to=Math.round(deckAt);if(to==Math.round(from)&&Math.abs(deckAt-from)>.2)to+=Math.sign(deckAt-from); // a short flick still moves one card
 dragging(false);to=clamp(to,0,LEVELS.length-1);if(to!=Math.round(from))sfxCard(Math.sign(to-from));deckAt=to;place()};

// the click that ends a drag must not press anything






function homeLabel(){$('homebtn').innerHTML=ICONS.home+' '+t('ui.home')}

function menuLang(){if(home&&!home.hidden)renderHome();if(chapters&&!chapters.hidden)renderChapters();if(deck&&!deck.hidden)renderDeck()}

export {LEVELS,OPEN,botSVG,chapters,city,closeChapters,closeDeck,deck,deckAt,dragging,focusMode,home,homeBusy,homeLabel,layer,menuLang,num,openChapters,openDeck,openHome,place,renderDeck,renderHome,setFocus,setGameInert,startMode,step,swipe,swipeEnd,swiped,themeLabel,wheelAt,wheelSum};

// side effects (listeners, DOM inserts) run once from main, in original script order
export function initMenu(){
window.addEventListener('resize',placeRays);
document.addEventListener('pointerdown',e=>{swiped=false;if(!deck||deck.hidden||e.button||!e.target.closest('#deck')||e.target.closest('nav,.back,.thm,.lang,.sound'))return;
 const c=deck.querySelector('.qcard');swipe={x:e.clientX,at:deckAt,unit:c.offsetWidth*.64,id:e.pointerId}});
document.addEventListener('pointermove',e=>{if(!swipe||e.pointerId!=swipe.id)return;const dx=e.clientX-swipe.x;
 if(!swiped){if(Math.abs(dx)<8)return;swiped=true;dragging(true)}
 deckAt=clamp(swipe.at-dx/swipe.unit,-.3,LEVELS.length-.7);place()});
document.addEventListener('pointerup',swipeEnd);
document.addEventListener('pointercancel',swipeEnd);
window.addEventListener('click',e=>{if(swiped&&e.target.closest&&e.target.closest('#deck')){swiped=false;e.stopPropagation();e.preventDefault()}},true);
document.addEventListener('wheel',e=>{if(!deck||deck.hidden||e.ctrlKey||!e.target.closest('#deck'))return;e.preventDefault();
 const d=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY,now=performance.now();if(now-wheelAt>250)wheelSum=0;
 wheelSum+=d*(e.deltaMode?40:1);if(Math.abs(wheelSum)>=50){step(Math.sign(wheelSum));wheelSum=0}wheelAt=now},{passive:false});
document.addEventListener('click',e=>{const q=s=>e.target.closest&&e.target.closest(s);
 if(q('#home')){if(q('[data-lang],[data-sound]'))return;const go=q('.play'),p=q('[data-pick]');
  if(go)return startMode(go.dataset.go);
  if(p){const m=p.dataset.pick;return focusMode==m?startMode(m):setFocus(m)}}
 else if(q('#chapters')){if(q('.back'))return openHome();if(q('[data-chapters-next]')){const b=chapters.querySelector('.chapters-board'),d=b.querySelector('.chapter-deck');b.scrollBy({left:d.offsetWidth+20,behavior:'smooth'});return}const c=q('[data-chapter]');if(c&&!c.disabled){closeChapters();openDeck()}}
 else if(q('#deck')){if(q('.back'))return openChapters();if(q('.thm')){$('theme').click();return}const s=q('[data-step]'),l=q('[data-level]'),c=q('.qcard:not(.top)');if(c){const to=+c.dataset.i;if(to!=Math.round(deckAt))sfxCard(Math.sign(to-deckAt));deckAt=to;place()}else if(s)step(+s.dataset.step);else if(l)storyStart(+l.dataset.level)}});
document.addEventListener('keydown',e=>{
 if(home&&!home.hidden){if(e.key=='ArrowLeft')setFocus('endless');else if(e.key=='ArrowRight')setFocus('story');else if(e.key=='Escape')setFocus(null);else if(e.key=='Enter'&&focusMode){e.preventDefault();startMode(focusMode)}}
 else if(chapters&&!chapters.hidden){if(e.key=='Escape')openHome()}
 else if(deck&&!deck.hidden){if(e.key=='ArrowLeft')step(-1);else if(e.key=='ArrowRight')step(1);else if(e.key=='Escape')openChapters()}});
$('homebtn').onclick=()=>{closeMenu();openHome()};
}
