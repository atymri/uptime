import {$,LB_CAP,USL_A,USL_B,cv,fmt,g,uslAt} from './core.js';
import {_d,lang,setOnLangChanged,t,tLang} from './locale.js';
import {BLOCK,CATS,COL,GROUP,INFO,S,T,THEMES,TYPE,U,infoName,infoText,kind,partDesc,partName,paused,refund,sel,selK,setCanvasTheme,setPaused,setSel,setSelK,setSpeed,setTheme,speed,theme,upg,price,appN,nsh,cap} from './data.js';
import {B,nodes,pendingBoss,refreshMetrics,reset,setHov,setPendingBoss,setPick,sim,unlocked,wave,can} from './sim.js';
import {art,bossBanner,c,defPop,drag,flash,group,icon,setC,setDrag,setView,view,waveBanner} from './draw.js';
import {startTour,tourI,tourSeen} from './tour.js';
import {homeLabel,menuLang,themeLabel} from './menu.js';
import {matchInfo,storyLevelDef,storyWave} from './levels.js';
import {defend,forecastCap,resolveChoice} from './engine.js';
import {ICONS} from './icons.js';
import {storyOn} from './story.js';
import {setCrowd,sfxBoss,sfxBossClear,sfxBuy,sfxChoice,sfxDefend,sfxDenied,sfxLose,sfxRegion,sfxSell,sfxUnlock,sfxUpgrade,sfxWave,sfxWin,syncSoundButtons} from './sound.js';
/* UI: panels, HUD, buy/remove, drag & drop, menus, resizable sidebar */
function setLog(h){$('log').innerHTML=h+`<button class="logx" aria-label="${t('ui.close')}">✕</button>`}
// no corner popup on buy or wave start (just clutter); the log only carries
// direct feedback the player asked for: remove refund, can't-remove, arranged
function clearLog(){$('log').innerHTML=''}

// cards already shown in the dock: only a card not in here (first entry, or a
// part that just unlocked) gets the spawn animation; panel() rebuilds the dock
// on every click/buy, so without this the entrance replayed each time
const seenCards=new Set();
function panel(){const card=(k,i)=>{const cost=price(k,S.L[k]),sizeLock=S.mode==1&&k=='v',lock=!unlocked(k)||sizeLock,max=!lock&&cost==null,badge=k=='v'?t('size.'+Math.min(S.L.v,5)):S.L[k]?'lvl'+nd(S.L[k]):'',fresh=!seenCards.has(k);seenCards.add(k);return`<button class="card${lock?' lock':''}${max?' max':''}${fresh?' in':''}" style="--i:${i}" data-buy="${k}" title="${partDesc(k)}">${badge?`<span class="lv">${badge}</span>`:''}<canvas width="80" height="80"></canvas><span>${partName(k)}</span><b>${sizeLock?ICONS.lock+t('ui.locked'):lock?ICONS.lock+t('ui.lockedWave',U[k].unlock):max?'MAX':ICONS.coin+nd(fmt(cost))}</b></button>`};
 $('dock').innerHTML=CATS.map(c=>({...c,parts:c.parts.filter(unlocked)})).filter(c=>c.parts.length).map(({name:n,color:col,parts:ks})=>`<div class="cat" style="flex:${ks.length} 0 auto;--c:${col}"><span>${t(n)}</span><div>${ks.map((k,i)=>card(k,i)).join('')}</div></div>`).join('');
 for(const b of $('dock').querySelectorAll('[data-buy]'))icon(b.querySelector('canvas'),b.dataset.buy);
 $('side').style.display=sel?'block':'none';if(sel)$('side').innerHTML=`<strong>${infoName(selK)}</strong><p class="what">${infoText(selK)}</p><p id="live"></p>${sel=='app'?uslChart():''}`+(GROUP[sel]||[]).map(k=>S.L[k]?`<button data-rm="${k}">${ICONS.trash} ${t('ui.remove',partName(k),fmt(refund(k)))}</button>`:'').join('')+(sel=='users'||sel[0]=='x'?'':`<p class="tip">${sel=='app'||sel=='db'?t('ui.whyFirst'):''}${t('ui.whyRightClick')}</p>`);hud()}
// USL curve for the server panel: effective capacity (× one server) vs servers bought
function uslChart(){const a=USL_A*Math.pow(.72,Math.min(3,S.L.cache)),b=USL_B*Math.pow(.72,Math.min(3,S.L.cp)),n=1+S.L.h;
 let peak=1,pv=0;for(let i=1;i<=400;i++){const v=uslAt(i,a,b);if(v>pv+1e-9){pv=v;peak=i}}
 // show the peak and the current point; long horizontal runs get a wider axis
 const maxN=Math.max(24,n+1,Math.min(120,peak+4));
 const X=i=>12+(i-1)/(maxN-1)*196,Y=v=>70-Math.min(1,v/Math.max(1,pv))*52,eff=uslAt(n,a,b),cx=X(Math.min(n,maxN));
 const pts=[...Array(maxN)].map((_,i)=>{const k=i+1;return`${X(k).toFixed(1)},${Y(uslAt(k,a,b)).toFixed(1)}`}).join(' ');
 return `<svg class="usl" viewBox="0 0 220 88" role="img" aria-label="${t('live.uslChart')}"><line x1="12" y1="70" x2="208" y2="70" stroke="${T.grid}"/><polyline points="${pts}" fill="none" stroke="${T.ok}" stroke-width="2.5" stroke-linejoin="round"/><circle cx="${cx.toFixed(1)}" cy="${Y(eff).toFixed(1)}" r="4" fill="${T.warn}" stroke="${T.halo}" stroke-width="1.5"/><circle cx="${X(Math.min(peak,maxN)).toFixed(1)}" cy="${Y(pv).toFixed(1)}" r="3" fill="${T.bad}"/><text x="12" y="84" fill="${T.fg}" font-size="9">1</text><text x="208" y="84" fill="${T.fg}" font-size="9" text-anchor="end">${maxN}</text><text x="${X(Math.min(peak,maxN)).toFixed(1)}" y="${(Y(pv)-6).toFixed(1)}" fill="${T.bad}" font-size="9" text-anchor="middle">${peak}</text></svg><p class="tip">${t('live.uslLine',n,eff.toFixed(1),peak)}</p>`}
function remove(k,node){if(!S.L[k])return;am=null;let gain=refund(k);if(k=='lb')while(S.L.hc){gain+=refund('hc');S.L.hc--}if(k=='q'){while(S.L.wk){gain+=refund('wk');S.L.wk--}S.queue=0}
 const pre={h:'a',rep:'r'}[k];if(pre&&node){const n=S.L[k]+(k=='h'),p=[...Array(n)].map((_,i)=>S.pos?.[pre+i]);p.splice(+node.slice(1),1);p.push(undefined);p.forEach((v,i)=>S.pos={...S.pos,[pre+i]:v})}
 S.L[k]--;S.money+=gain;S.spent-=gain;const key={h:'a'+(S.L.h+1),rep:'r'+S.L.rep}[k]||k;delete S.pop[key];delete S.pos?.[key];setLog(t('log.removed',partName(k),gain));refreshMetrics();sfxSell();panel();if(S.auto)arrange()}
function sell(n){const k=upg(n);if(S.L[k])return remove(k,n);
 const why={users:t('ui.whyUsers'),app:t('ui.whyApp'),db:t('ui.whyDb'),wk:t('ui.whyWk')}[kind(n)]||'';
 sfxDenied();setLog(t('ui.cannotRemove',infoName(kind(n)))+' '+why)}

// tidy layout: drop manual positions and go back to the columns
function arrange(){S.pos={};cam={z:1,x:0,y:0}}
const pc=x=>Math.round(x*100)+'%',sev=(v,w,b)=>v>b?2:v>w?1:0;
const nd=x=>lang=='fa'?_d(''+x):''+x;
const bossNow=()=>{try{return (S.story?storyWave():wave()).boss||null}catch{return null}};
function bossBar(){const el=$('bossbar'),b=bossNow();
 if(!b||!S.m?.boss){el.hidden=true;return}
 el.hidden=false;
 const ph=S.m.boss.ph,pips=b.ph.map((_,i)=>`<i class="${i<ph?'done':i==ph?'on':''}"></i>`).join('');
 el.innerHTML=`<span class="bb-name">${b.name}</span><span class="bb-pips">${pips}</span><span class="bb-track"><span class="bb-fill" style="display:block;width:${Math.min(100,S.t/b.len*100)}%"></span></span>`;
 el.setAttribute('aria-label',t('boss.phase',ph+1,b.ph.length))}
function hudChips(){
 const b=bossNow(),dur=b?b.len:S.story?storyLevelDef().duration:30;
 const waves=storyOn?storyLevelDef().waves:S.mode<2?14:0,left=`<b>${nd(Math.max(0,dur-S.t)|0)}s</b>`;
 $('hud').innerHTML=`${storyOn&&waves<2?`<span class="chip">${ICONS.timer}${left}</span>`:`<span class="chip wv"><span class="wl">${t('ui.wave')} <span class="wnum"><em>${nd(S.wave+1)}</em>${waves?`<small>/${nd(waves)}</small>`:''}</span></span><span class="wt">${left}</span></span>`}<span class="chip">${ICONS.coin}<b>${nd(fmt(S.money))}</b></span><span class="chip">${t('ui.served')} <b>${nd(fmt(S.served))}</b></span><span class="chip" title="${t('ui.budgetTip')}">${ICONS.shield}<span class="hp"><i style="width:${S.hp}%"></i></span> <b>${nd(Math.ceil(S.hp))}</b></span>`;
}
function statsBar(m){
 $('stats').innerHTML=[[t('live.requests'),fmt(m.rps),0,null],[t('live.response'),(m.p50|0)+' ms',sev(m.p95,200,300),m.p95/450],[t('live.p95'),(m.p95|0)+' ms',sev(m.p95,200,300),m.p95/450],[t('live.p99'),(m.p99|0)+' ms',sev(m.p99,300,450),m.p99/600],[t('live.errors'),pc(m.err),sev(m.err,.01,.03),m.err/.1],[t('live.uptime'),(m.uptime*100).toFixed(2)+'%',sev(1-m.uptime,.001,.01),(1-m.uptime)/.03],[t('live.cpu'),pc(m.cpu),sev(m.cpu,.7,.9),m.cpu],[t('live.database'),pc(m.udb),sev(m.udb,.7,.9),m.udb],[t('live.connections'),(m.conns|0)+'/'+m.maxConn,sev(m.conn,.8,1),m.conn],[t('live.balancer'),S.L.lb?pc(m.lb):t('live.none'),sev(m.lb,.8,1),S.L.lb?m.lb:null],[t('live.cacheHit'),S.L.cache?pc(m.hit)+' / '+pc(1-m.hit):t('live.none'),0,S.L.cache?m.hit:null],[t('live.queue'),fmt(S.queue),sev(S.queue,120,200),S.queue/300],[t('live.stale'),pc(m.stale),sev(m.stale,.05,.1),m.stale/.3],[t('live.cost'),m.up.toFixed(1)+'/s',0,null]].filter((_,i)=>[1,1,1,1,1,1,1,m.udb>.6||S.L.cache||S.L.rep||S.L.shard,m.conn>.7,S.L.lb,S.L.cache,S.L.q,S.L.rep,0][i]).map(([a,b,x,f])=>`<div class="${x?'s'+x:''}${f==null?' nf':''}" style="--f:${Math.min(1,f||0)*100}%">${a}<b>${b}</b></div>`).join('');
}
function livePanel(m){
 const l=$('live');if(l)l.innerHTML={users:m.mix.map((x,i)=>`<span style="color:${COL[i]}">■</span> ${t(TYPE[i])} ${pc(x)}`).join('<br>'),
  app:t('live.appLine',t('size.'+Math.min(S.L.v,5)),cap(),t(appN()==1?'live.oneServer':'live.servers',appN()),(m.usl||1).toFixed(1),pc(m.cpu)),
  db:t('live.dbLine',pc(m.ur),pc(m.wdb),(m.conns|0),m.maxConn),
  q:t('live.waiting',S.queue|0),cache:t('live.cacheLine',pc(m.hit),(m.workingSet||0).toFixed(1),m.warm>0?t('live.cold'):t('live.warm')),
  rl:t('live.rejecting',pc(m.thr)),lb:t('live.lbLine',pc(m.lb),Math.round(m.lbCap||LB_CAP[S.L.lb]||0)),cdn:t('live.cdnDrag'),cb:t('live.dbAt',pc(m.udb)),
  ex:t('live.exLine',Math.round((m.ex||0)*100),Math.min(100,S.L.ex*30)),cp:t('live.cpLine',20,(20/(1+.8*S.L.cp)).toFixed(1)),
  gz:t('live.imagesLess'),si:t('live.used',pc(m.us)),ws:t('live.used',pc(m.uw)),waf:t('live.blocking',pc(BLOCK[S.L.waf])),
  rep:t('live.repLine',(m.lag||0).toFixed(1),pc(m.stale)),shard:t('live.shardLine',m.shards||1,(m.shardEff||1).toFixed(1)),
  idx:t('live.idxLine'),rg:t('live.rgLine',S.L.rg,(m.regM||1).toFixed(1)),sb:S.dbDown?t('status.takingOver'):t('status.inSync'),hc:t('status.checking'),
  xapi:t('live.xapiLine',pc(m.xs[0])),xmob:t('live.xmobLine',pc(m.xs[1])),xbot:t('live.xbotLine',pc(m.xs[2]),pc(BLOCK[S.L.waf]||0))}[sel]||'';
}
/* forecast gauge: predicted peak vs the build's real sustainable capacity
   (engine forecastCap at the surge's mix). Red = under, green = right-sized
   (92-130% of forecast), yellow = over-bought and paying upkeep for it.
   It moves with every buy/sell while shopping against the estimate. */
function forecastBar(){const el=$('forecast');if(!el)return;const f=S.story&&S.est?.forecast;
 if(!f){el.hidden=true;return}
 const cap=forecastCap(S,f,S.est.mix),ratio=cap/f,state=ratio<.92?'under':ratio>1.3?'over':'right';
 el.hidden=false;el.className=state;
 el.innerHTML=`<span class="fc-t">${t('story.forecast')} <b>${nd(f)}</b></span><span class="fc-track"><i style="width:${Math.min(100,ratio/1.5*100)}%"></i><em></em></span><span class="fc-c">${t('story.capacity')} <b>${nd(Math.round(cap))}</b></span><span class="fc-n">${t('story.fc.'+state)}</span>`;
 el.setAttribute('aria-label',t('story.forecast')+' '+f+', '+t('story.capacity')+' '+Math.round(cap))}
/* match bar (level 3): clock, score, phase, the live countdown before
   the first goal, and the share of people who saw the goals live.
   The crowd bed follows the traffic while the match is on. */
function matchBar(){const el=$('matchbar');if(!el)return;const mi=S.story?matchInfo():null;
 if(!mi){el.hidden=true;setCrowd(0);return}
 el.hidden=false;el.className=mi.countdown?'countdown':'';
 const seen=mi.seen==null?'':`<span class="mb-seen">${t('match.seen')} <b>${nd(Math.round(mi.seen*100))}${lang=='fa'?'٪':'%'}</b><span class="mb-track"><i style="width:${Math.round(mi.seen*100)}%"></i></span></span>`;
 const cd=mi.countdown?`<span class="mb-cd">${t('match.countdown')} <b>${nd(mi.countdown)}</b></span>`:'';
 el.innerHTML=`<span class="mb-clock" dir="ltr">${mi.clock}</span><span class="mb-score" dir="ltr">${nd(mi.score)}–${nd(0)}</span><span class="mb-phase">${t('match.phase.'+mi.phase)}</span>${cd}${seen}`;
 el.setAttribute('aria-label',mi.clock+', '+mi.score+'-0, '+t('match.phase.'+mi.phase));
 setCrowd(paused?.12:Math.min(1,(S.m.rps||0)/320))}
function hud(){const m=S.m;if(!m.c)return;
 hudChips();bossBar();forecastBar();matchBar();statsBar(m);livePanel(m);
 for(const b of $('dock').querySelectorAll('[data-buy]'))b.disabled=!can(b.dataset.buy)}
function buy(k,p,upgrade){if(!can(k))return;S.money-=price(k,S.L[k]);S.spent+=price(k,S.L[k]);const n=++S.L[k],key={v:'a0',h:'a'+n,rep:'r'+(n-1),shard:'s'+(nsh()-1)}[k]||k;delete S.pop[key];if(k=='cache')S.warm=2.5;clearLog();refreshMetrics();if(k=='rg')sfxRegion();else if(upgrade||k=='v'||k=='db')sfxUpgrade();else sfxBuy();panel();if(S.auto)arrange();if(!matchMedia('(prefers-reduced-motion:reduce)').matches){document.querySelectorAll('#hud .chip')[1]?.animate([{scale:1.18,rotate:'-2deg'},{scale:1,rotate:'0deg'}],{duration:320,easing:'cubic-bezier(.3,1.7,.5,1)'})}}
const pt=e=>{const r=cv.getBoundingClientRect();return[(e.clientX-r.left-view.x)/view.s,(e.clientY-r.top-view.y)/view.s]},clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),gh=$('ghost'),bin=$('trash'),drop=()=>{setDrag(null);gh.style.display=bin.style.display='none'};


let cam={z:1,x:0,y:0};var am=null;const ptr=new Map();

function zoom(k,mx,my){const z=clamp(cam.z*k,.4,12);k=z/cam.z;cam.z=z;cam.x+=(mx-view.x-view.cx*view.s)*(1-k);cam.y+=(my-view.y-view.cy*view.s)*(1-k);setView({...view,s:view.s*k,x:mx-(mx-view.x)*k,y:my-(my-view.y)*k})}
const local=e=>{const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};


const hitAt=p=>Object.entries(nodes()).find(([,q])=>Math.hypot(q[0]-p[0],q[1]-p[1])<45);let ptype='mouse';





function ready(){am=null;cam={z:1,x:0,y:0};setPaused(true);setSel(null);S.P=[];$('start').style.display='block';$('start').textContent=t('ui.start');setPause();seenCards.clear();panel()}



let overRedraw=null;
let overDismiss=null;function show(h,cls='',redraw=null){overDismiss=null;overRedraw=redraw;setPaused(true);$('start').style.display='none';$('over').classList.remove('incident-bg');$('over').style.display='grid';const b=(m,k)=>`<button${S.mode==m?' class="go"':''} data-m="${m}">${t(k)}</button>`;$('over').innerHTML=`<div class="${cls}">${h}<div class="mbtns">${b(0,'ui.modeCampaign')}${b(1,'ui.modeChallenge')}${b(2,'ui.modeEndless')}</div></div>`;for(const el of $('over').querySelectorAll('button[data-m]'))el.style.setProperty('--tilt',(Math.random()*3.4-1.7).toFixed(2)+'deg')}
const mascot=(el,u)=>{setC(el.getContext('2d'));c.clearRect(0,0,160,160);c.save();c.translate(80,90);c.scale(1.7,1.7);art('a0',u);c.restore();setC(g)};
function end(win){const fresh=!$('over').querySelector('.end'),m=S.m,why=S.cause||'app',E=win?[200,'end.keptIt','end.keptItBubble','']:
// blame the thing that really ate the error budget (S.cause, tracked by the engine), not just the last frame
why=='db'?(S.dbDown?[500,'end.http500','end.dbCrashed','end.dbCrashedHint']:[500,'end.http500','end.dbDrowning','end.dbDrowningHint']):
why=='conn'?[500,'end.http500','end.tooManyConnections','end.tooManyConnectionsHint']:
why=='queue'?[507,'end.http507','end.queueBurst','end.queueBurstHint']:
why=='thr'?(m.lb>1?[429,'end.http429','end.lbOverloaded','end.lbOverloadedHint']:[429,'end.http429','end.tooManyAtOnce','end.tooManyAtOnceHint']):
why=='slow'?[408,'end.http408','end.slowTail','end.slowTailHint']:
S.down?[502,'end.http502','end.serverDied','end.serverDiedHint']:
m.cpu>=.95?(S.L.lb?[502,'end.http502','end.serversGaveUp','end.serversGaveUpHint']:[504,'end.http504','end.waited','end.waitedHint']):
[503,'end.http503','end.fellOver','end.fellOverHint'];
 show(`<span class="bubble">${t(E[2])}</span><canvas class="mascot" width="160" height="160"></canvas><div class="e503">${E[0]}</div><h2>${t(E[1])}</h2><div><span class="stk">${t('end.requestsServed',fmt(S.served))}</span><span class="stk">${t('end.waveN',S.wave+1)}</span>${S.bosses?`<span class="stk">${t('end.bosses',S.bosses)}</span>`:''}</div>${E[3]?`<p class="hint">${t(E[3])}</p>`:''}`,'end'+(win?' win':''),()=>end(win));mascot($('over').querySelector('.mascot'),win?0:2);if(fresh)(win?sfxWin:sfxLose)()}
const pic=(el,k)=>{setC(el.getContext('2d'));c.clearRect(0,0,160,160);c.save();c.translate(80,92);c.scale(2,2);art(k);c.restore();setC(g)};
// every new wave brings new parts: pause and show what they are
let newsPage=0,newsDir=0;
function news(){const ks=Object.keys(U).filter(k=>U[k].unlock===S.wave+1&&!(S.mode==1&&k=='v'));if(!ks.length||!S.wave)return false;newsPage=0;newsDir=0;sfxUnlock();newsDraw();return true}
// one new part per page, with arrows + dots; arrows mirror in Persian (RTL)
function newsDraw(){const ks=Object.keys(U).filter(k=>U[k].unlock===S.wave+1&&!(S.mode==1&&k=='v'));if(!ks.length)return;
 overRedraw=newsDraw;setPaused(true);setPause();$('over').style.display='grid';
 const rtl=tLang()=='fa',n=ks.length,pg=Math.max(0,Math.min(n-1,newsPage)),k=ks[pg],info=(INFO[kind(k)]||[])[1],last=pg==n-1;newsPage=pg;
 const back='◀',fwd='▶';
 const foot=n<2?`<button class="go" data-ok="1">${t('ui.letsGo')}</button>`:
  `<button class="arr" data-np="-1" aria-label="${t('ui.prev')}"${pg?'':' disabled'}>${back}</button><span class="dots">${ks.map((_,i)=>`<i${i==pg?' class="on"':''}></i>`).join('')}</span>${last?`<button class="go" data-ok="1">${t('ui.letsGo')}</button>`:`<button class="arr go" data-np="1" aria-label="${t('ui.next')}">${fwd}</button>`}`;
 $('over').innerHTML=`<div class="news"><div class="nh"><span class="burst"><i>${t('ui.new')}</i></span><h2 class="nt">${n>1?t('ui.partsUnlocked'):t('ui.partUnlocked')}</h2></div><div class="nps"${newsDir?` data-dir="${newsDir}"`:''}><div class="np"><canvas width="160" height="160" data-k="${k}"></canvas><div><strong>${partName(k)}</strong><p>${info?infoText(kind(k)):partDesc(k)}</p>${info?`<p class="tip">${partDesc(k)}</p>`:''}</div></div></div><div class="nf">${foot}</div></div>`;
 for(const e of $('over').querySelectorAll('[data-k]'))pic(e,e.dataset.k)}
const newsGo=d=>{newsPage+=d;newsDir=d;newsDraw()};
// ---- boss waves: comic intro, incident questions, clear banner ----
function bossIntro(){const b=bossNow();if(!b)return;overRedraw=bossIntro;setPaused(true);setPause();$('start').style.display='none';$('over').style.display='grid';sfxBoss();
 $('over').innerHTML=`<div class="news boss"><div class="nh"><span class="burst"><i>!</i></span><h2 class="nt">${b.name}</h2></div><div class="nps"><div class="np"><canvas width="160" height="160" data-k="boss"></canvas><div><strong>${t('boss.'+b.id+'.epithet')}${b.lap?' · '+t('boss.lap',b.lap+1):''}</strong><p>${b.tip}</p><p class="tip">${b.prep}</p><p class="tip">${t('boss.qs',b.qs)}</p><p class="tip">${t('boss.reward',fmt(b.reward))}</p></div></div></div><div class="nf"><button class="go" data-ok="1">${t('boss.go')}</button></div></div>`;
 for(const e of $('over').querySelectorAll('[data-k]'))pic(e,e.dataset.k);bossBar();bossBanner(b.name)}
// incident stickers, no frame: a tilted yellow caption with the boss name
// and question, the server mascot stuck on the scene, and three sticker
// answers at different angles (icon + short title; the full answer and its
// consequence stay in aria-label). Icons follow the action, never the rank.
// The mascot has simple eyes, no pupils: XX while panicking, plain ovals
// when happy.
function mascotSticker(mood){const face=mood=='happy'?'#55ee84':mood=='meh'?'#ffcf3f':'#ff5c52';
 const eyes=mood=='panic'?`<path d="M72 88l20 20M92 88L72 108" stroke="${face}" stroke-width="9" fill="none"/><path d="M114 88l20 20M134 88l-20 20" stroke="${face}" stroke-width="9" fill="none"/>`
  :`<ellipse cx="82" cy="100" rx="8" ry="12"/><ellipse cx="124" cy="100" rx="8" ry="12"/>`;
 const mouth=mood=='happy'?`<path d="M81 124Q103 160 125 124Z" fill="${face}"/>`
  :mood=='meh'?`<rect x="84" y="132" width="38" height="8" rx="4" fill="${face}"/>`
  :`<g><rect x="78" y="126" width="50" height="20" rx="6" fill="#fff" stroke="#0b0f0c" stroke-width="4"/><path d="M90 126v20M103 126v20M116 126v20M78 136h50" stroke="#0b0f0c" stroke-width="3"/></g>`;
 const sweat=mood=='happy'?'':`<g fill="#7fdcff" stroke="#0b0f0c" stroke-width="4"><path d="M28 66c8 12 12 18 12 25a12 12 0 1 1-24 0c0-7 4-13 12-25Z"/><path d="M196 92c7 11 11 16 11 22a11 11 0 1 1-22 0c0-6 4-11 11-22Z"/>${mood=='panic'?'<path d="M180 40c6 9 9 13 9 18a9 9 0 1 1-18 0c0-5 3-9 9-18Z"/>':''}</g>`;
 const flames=mood!='panic'?'':`<g stroke="#0b0f0c" stroke-width="5" stroke-linejoin="round"><path d="M40 252c-16-2-20-20-12-34 5-10 4-18 6-28 7 13 10 14 13 23 3-4 4-8 3-13 10 13 12 34-1 45-4 4-9 8-9 7Z" fill="#ff7448"/><path d="M176 254c-14-2-18-18-11-31 4-9 4-16 6-25 6 12 9 13 11 21 3-3 4-7 3-12 9 12 11 31-1 41-3 4-8 7-8 6Z" fill="#ff7448"/></g>`;
 const slot=y=>`<rect x="56" y="${y}" width="94" height="27" rx="7" fill="#2d333b"/><rect x="65" y="${y+8}" width="11" height="11" rx="3" fill="${face}"/><rect x="82" y="${y+8}" width="11" height="11" rx="3" fill="${face}"/><rect x="99" y="${y+8}" width="11" height="11" rx="3" fill="#fff"/><rect x="120" y="${y+9}" width="21" height="9" rx="2" fill="#59636e"/>`;
 return `<svg viewBox="0 0 220 260" aria-hidden="true"><g stroke="#0b0f0c" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">${flames}<rect x="62" y="218" width="26" height="16" rx="4" fill="#3d444d"/><rect x="120" y="218" width="26" height="16" rx="4" fill="#3d444d"/><path d="M45 58 78 39H192L159 58Z" fill="#fff"/><path d="M159 58 192 39V200L159 220Z" fill="#a9b8c6"/><rect x="45" y="58" width="114" height="162" rx="12" fill="#fff"/><path d="M169 82l14-8M169 101l14-8M169 120l14-8M169 139l14-8" fill="none"/><rect x="56" y="70" width="94" height="84" rx="17" fill="#0d1117"/><g fill="${face}">${eyes}</g>${mouth}${slot(163)}${slot(193)}</g>${sweat}</svg>`}
const CHOICE_ICONS={viral:[['cache','server','stop'],['cache','server','restart'],['copy','move','split']],
 ddos:[['shield','scale','ban'],['gauge','rules','power'],['challenge','pin','gauge']],
 sale:[['queue','server','stop'],['queue','replica','server'],['promote','switch','timer'],['key','button','trash']],
 chaos:[['health','timer','restart'],['route','timer','deploy'],['gauge','server','restart']],
 slash:[['dashboard','scale','stop'],['breaker','timer','retry'],['degrade','server','retry'],['backoff','timer','queue']],
 db7:[['cache','server','restart'],['queue','replica','server'],['copy','move','split'],['promote','switch','timer']]};
function choiceCard(p,r=-1){const q=p.bi,b=bossNow(),k=r<0?'':['good','ok','bad'][r],base='boss.'+p.id+'.q'+q,question=t(base);
 if(!p.ord)p.ord=[0,1,2].sort(()=>Math.random()-.5);
 const opts=p.ord.map(i=>{const picked=r===i,best=r>=0&&i===0,title=t(base+'.'+i+'.h');
  return `<button data-ch="${i}" class="opt${title.length>26?' long':''}${picked?' selected':''}${best?' correct':''}"${r>=0?' disabled':''} aria-pressed="${picked}" aria-label="${t(base+'.'+i)} — ${t(base+'.'+i+'.d')}" title="${t(base+'.'+i)}"><span class="oic">${ICONS[CHOICE_ICONS[p.id][q-1][i]]}</span><strong>${title}</strong></button>`}).join('');
 const result=r<0?'':`<div class="verdict"><p>${t(base+'.'+r+'.d')}</p><button class="go" data-ok="1">${t('boss.go')}</button></div><span class="stamp stamp-${k}" aria-hidden="true">${t('choice.stamp.'+k)}!</span>`;
 const mood=r<0||k=='bad'?'panic':k=='ok'?'meh':'happy';
 return `<div class="boss choice incident${k?' result '+k:''}"><span class="pop pop1" dir="ltr" aria-hidden="true">POP!</span><span class="pop pop2" dir="ltr" aria-hidden="true">POP!</span><div class="caption${question.length>105?' long':''}"><div class="boss-name">${b?b.name:t('choice.title')}</div><p class="incident-q">${question}</p></div><div class="mascot-sticker" aria-hidden="true">${mascotSticker(mood)}</div><div class="opts">${opts}</div>${result}</div>`}
function choiceOverlay(){const p=S.pend;if(!p)return;overRedraw=choiceOverlay;setPaused(true);setPause();$('start').style.display='none';const over=$('over');over.style.display='grid';over.classList.add('incident-bg');
 over.innerHTML=choiceCard(p);over.querySelector('[data-ch]')?.focus({preventScroll:true})}
function choiceResult(r,p){overRedraw=null;sfxChoice(r);const over=$('over');over.classList.add('incident-bg');
 over.innerHTML=choiceCard(p,r);over.querySelector('[data-ok]')?.focus({preventScroll:true})}
let bossNote='';
function bossClear(bonus){bossNote=t('boss.cleared');sfxBossClear();setLog('<strong>'+bossNote+'</strong> '+t('boss.reward',fmt(bonus)));bossFlash()}
function bossFlash(tries=0){const o=$('over');if(o&&o.style.display=='grid'&&tries<240)return void setTimeout(()=>bossFlash(tries+1),250);
 if(bossNote){flash(`<span class="wb-t"><span dir="auto">${bossNote}</span></span>`);bossNote=''}}
function defendTap(k){if(defend(S,k)){defPop(k,1);sfxDefend();hud()}}





// same condition as the CSS rule that shows the rotate screen
const rot=matchMedia('(orientation:portrait) and (pointer:coarse) and (max-width:700px)');

const paint=th=>{setTheme(th);setCanvasTheme(THEMES[th]);document.documentElement.dataset.theme=th;$('theme').innerHTML=`${th=='dark'?ICONS.sun:ICONS.moon}<span class="lbl"> ${t(th=='dark'?'ui.light':'ui.dark')}</span>`};

// without a saved choice, follow the system theme even when it changes mid-game



function welcome(){show(`<div class="hh"><canvas class="mascot" width="160" height="160"></canvas><div class="hb"><div class="logo">Uptime</div><span class="bubble">${t('ui.welcome.title')}</span></div></div>
<div class="strip">${[['users','ui.w.1'],['cache','ui.w.2'],['db','ui.w.3']].map(([k,s],i)=>`<div class="pn"><i>${i+1}</i><canvas width="160" height="160" data-k="${k}"></canvas><p>${t(s)}</p></div>`).join('')}</div>
<div class="oops"><span>${ICONS.shield}</span><strong>${t('ui.w.budget')}</strong></div>
<p class="tip pick">${t('ui.w.pick')}</p>`,'hello',welcome);
 mascot($('over').querySelector('.mascot'),0);for(const e of $('over').querySelectorAll('[data-k]'))pic(e,e.dataset.k)}

/* ---- header overflow menu: one grouped menu for game + settings actions ---- */
const closeMenu=()=>{$('set').hidden=true;$('gear').setAttribute('aria-expanded','false')};




function act(){const el=$('act'),q=am&&nodes()[am],k=q&&upg(am),u=q&&(am[0]=='a'?'v':k);
 if(!q||!U[u]){el.hidden=true;return}
 const lv=S.L[u],cost=price(u,lv),[b,x]=el.children,
 txt=t('ui.upgrade',lv,cost==null?t('ui.max'):t('ui.coins',fmt(cost))),t2=t('ui.removeShort');
 el.hidden=false;if(b.textContent!=txt)b.textContent=txt;if(x.textContent!=t2)x.textContent=t2;b.disabled=!can(u);x.disabled=!S.L[k];
 const half=el.offsetWidth/2+4,W=cv.clientWidth,H=cv.clientHeight,nx=view.x+q[0]*view.s;
 const above=Math.max(4,view.y+(q[1]-46)*view.s-el.offsetHeight),below=Math.min(H-el.offsetHeight-4,view.y+(q[1]+52)*view.s);
 // keep the upgrade popup off the info panel and the wave log: try above/below
 // the node, shifted clear of either box, nearest clean spot wins
 const stage=cv.parentNode.getBoundingClientRect(),boxes=['side','log'].map(id=>$(id)).filter(e=>e.offsetParent&&e.textContent.trim()).map(e=>{const r=e.getBoundingClientRect();return{x:r.left-stage.left,y:r.top-stage.top,w:r.width,h:r.height}});
 const hit=(cx,y)=>boxes.some(b=>cx-half<b.x+b.w+6&&cx+half>b.x-6&&y<b.y+b.h+6&&y+el.offsetHeight>b.y-6);
 const cands=[];
 for(const y of[above,below])for(const cx of[nx,...boxes.flatMap(b=>[b.x-half-8,b.x+b.w+half+8])]){
  const c=clamp(cx,half,W-half);if(!hit(c,y))cands.push([Math.abs(c-nx)+Math.abs(y-above),c,y])}
 cands.sort((a,b)=>a[0]-b[0]);
 const[,cx,top]=cands[0]||[0,clamp(nx,half,W-half),above];
 el.style.left=cx+'px';el.style.top=top+'px'}


/* ---- desktop: drag the handle between the parts dock and the map to resize it ---- */


/* ---- desktop: small corner button to collapse / expand the parts sidebar ---- */


/* ---- media controls: chunky filled play / pause / restart icons ---- */
const MICON={
 play:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" stroke-width="2.5" stroke-linejoin="round"/></svg>',
 pause:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="4.5" width="5" height="15" rx="2" stroke-width="2"/><rect x="14" y="4.5" width="5" height="15" rx="2" stroke-width="2"/></svg>',
 replay:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5V2L6.5 6.5 12 11V8c3.3 0 6 2.7 6 6s-2.7 6-6 6-6-2.7-6-6H4c0 4.4 3.6 8 8 8s8-3.6 8-8-3.6-8-8-8z" stroke-width="1.5" stroke-linejoin="round"/></svg>'};
function setPause(){const b=$('pause');b.innerHTML=paused?MICON.play:MICON.pause;
 const tip=t(paused?'ui.resume':'ui.pause');b.title=tip;b.setAttribute('aria-label',tip)}

const rstTip=()=>{const tip=t('ui.restart');$('rst').title=tip;$('rst').setAttribute('aria-label',tip)};
let askPrev=null;
const closeAsk=()=>{if(!askPrev)return;const p=askPrev;askPrev=null;overDismiss=null;overRedraw=null;$('over').style.display='none';$('over').innerHTML='';
 if(p.redraw){p.redraw()}else{setPaused(p.paused);$('start').style.display=p.start;setPause()}};
const startOverAsk=()=>{if(!askPrev)askPrev={paused,start:$('start').style.display,redraw:$('over').style.display!='none'&&overRedraw!==startOverAsk?overRedraw:null};
 show('<h2>'+t('ui.startOver')+'</h2><p>'+t('ui.startOverDesc')+'</p>','',startOverAsk);overDismiss=closeAsk};



function clearOverlay(){overRedraw=null}
// static bits of index.html that are never re-rendered by the keyed UI
function staticText(){const set=(s,v)=>{const e=document.querySelector(s);if(e)e.textContent=v};
 set('#speed',t('ui.speed',speed));$('trash').innerHTML=ICONS.trash+' '+t('ui.trash');set('#set .menu-title',t('ui.settings'));
 set('#rotate .burst i',t('ui.new'));set('#rotate .bubble',t('ui.welcome.title'));
 document.querySelectorAll('#rotate .strip .pn p').forEach((e,i)=>e.textContent=t(['ui.welcome.p2','ui.welcome.p3','ui.welcome.p4'][i]));
 set('#fs',t('ui.startGame'));set('#tourbtn',t('ui.tourReplay'));set('#start',t('ui.start'));set('#turn',t('ui.welcome.rotate'));
 set('#zoom [data-z="0"]',t('ui.center'));set('#zoom [data-z="arrange"]',t('ui.arrange'));
 {const za=$('zoom').querySelector('[data-z="arrange"]');if(za)za.title=t('ui.arrange');const zi=$('zoom').querySelector('[data-z="1.25"]'),zo=$('zoom').querySelector('[data-z="0.8"]');if(zi)zi.setAttribute('aria-label',t('ui.zoomIn'));if(zo)zo.setAttribute('aria-label',t('ui.zoomOut'))}
 const g=$('gear');if(g){g.title=t('ui.menu');g.setAttribute('aria-label',t('ui.menu'))}}


export {MICON,act,am,arrange,askPrev,bin,bossBar,bossClear,bossIntro,bossNow,buy,cam,choiceOverlay,clamp,clearOverlay,closeAsk,closeMenu,defendTap,drop,end,gh,hitAt,hud,local,mascot,nd,news,newsDir,newsDraw,newsGo,newsPage,overDismiss,overRedraw,paint,panel,pc,pic,pt,ptr,clearLog,ptype,ready,remove,rot,rstTip,sell,setPause,sev,show,startOverAsk,staticText,uslChart,welcome,zoom};

// cross-module writes go through setters (imported bindings are read-only)
export function setAm(v){return am=v}
export function setOverRedraw(v){return overRedraw=v}

// side effects (listeners, DOM inserts) run once from main, in original script order
export function initUi(){
$('side').onclick=e=>{const b=e.target.closest('[data-rm]');if(b)remove(b.dataset.rm)};
$('log').onclick=e=>{if(e.target.closest('.logx'))$('log').innerHTML=''};
$('dock').onpointerdown=e=>{const b=e.target.closest('[data-buy]');if(b&&!b.disabled){setDrag({k:b.dataset.buy,x:e.clientX,y:e.clientY});e.target.releasePointerCapture(e.pointerId)}};
$('dock').onclick=e=>{const b=e.target.closest('[data-buy]');if(b&&!e.detail)buy(b.dataset.buy)};
$('log').parentNode.insertAdjacentHTML('beforeend',`<div id="zoom"><button data-z="1.25" aria-label="${t('ui.zoomIn')}">＋</button><button data-z="0.8" aria-label="${t('ui.zoomOut')}">－</button><button data-z="0">${t('ui.center')}</button><button data-z="arrange" title="${t('ui.arrange')}">${t('ui.arrange')}</button></div>`);
$('zoom').onclick=e=>{const a=e.target.dataset.z;if(!a)return;if(a=='arrange'){S.auto=true;arrange();setLog('<strong>'+t('ui.arranged')+'</strong> '+t('ui.arrangedDesc'));return}if(a==0)cam={z:1,x:0,y:0};else zoom(+a,cv.clientWidth/2,cv.clientHeight/2)};
cv.onwheel=e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*(e.ctrlKey?.01:.0015)),...local(e))};
cv.oncontextmenu=e=>{e.preventDefault();drop();if(ptype=='touch')return;const hit=hitAt(pt(e));if(hit)sell(hit[0])};
cv.onpointerdown=e=>{ptype=e.pointerType;if(e.button)return;ptr.set(e.pointerId,local(e));if(ptr.size>1){drop();return}const p=pt(e),hit=hitAt(p);if(hit&&S.atk&&!paused&&hit[0]==S.atk.k){ptr.delete(e.pointerId);defendTap(hit[0]);return}setDrag({node:hit?.[0],pan:!hit,x:e.clientX,y:e.clientY,lx:e.clientX,ly:e.clientY})};
window.onpointermove=e=>{if(!drag&&e.pointerType=='mouse')setHov(e.target==cv?hitAt(pt(e))?.[0]:null);if(ptr.size==2&&ptr.has(e.pointerId)){const d=q=>Math.hypot(q[0][0]-q[1][0],q[0][1]-q[1][1]),mid=q=>[(q[0][0]+q[1][0])/2,(q[0][1]+q[1][1])/2],a=[...ptr.values()];ptr.set(e.pointerId,local(e));const b=[...ptr.values()],m=mid(a),n=mid(b);zoom(d(b)/(d(a)||1),...m);cam.x+=n[0]-m[0];cam.y+=n[1]-m[1];return}
 if(!drag)return;if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>8)drag.moved=true;if(!drag.moved)return;
 if(drag.pan){cam.x+=e.clientX-drag.lx;cam.y+=e.clientY-drag.ly;drag.lx=e.clientX;drag.ly=e.clientY}
 else if(drag.node){S.auto=false;if(S.L[upg(drag.node)])bin.style.display='block';const[x,y]=pt(e);S.pos={...S.pos,[drag.node]:[clamp(x,-500,Math.max(1300,B.w+500)),clamp(y,-350,Math.max(800,B.cy+B.h))]}}
 else{icon(gh,drag.k);gh.style.display='block';gh.style.left=e.clientX+'px';gh.style.top=e.clientY+'px'}};
window.onpointerup=e=>{ptr.delete(e.pointerId);const d=drag;if(!d)return;const hitEl=document.elementFromPoint(e.clientX,e.clientY);drop();
 if(d.pan){if(!d.moved){setSel(am=null);panel()}}else if(d.node){if(hitEl==bin&&d.moved)remove(upg(d.node),d.node);else if(!d.moved){setSel(group(d.node));setSelK(kind(d.node));setPick(am=d.node);panel()}}else if(!d.moved)buy(d.k);else if(hitEl==cv)buy(d.k,pt(e))};
window.onpointercancel=e=>{ptr.delete(e.pointerId);drop()};
$('start').onclick=()=>{$('start').style.display='none';const go=()=>{setPaused(false);setPause();sfxWave();waveBanner()};if(typeof startTour=='function'&&!storyOn&&!tourSeen())startTour(go);else go()};
$('pause').onclick=e=>{if($('start').style.display!='none')return;setPaused(!paused);setPause()};
$('speed').onclick=e=>{setSpeed(speed%4?speed*2:1);e.target.textContent=t('ui.speed',speed)};
$('over').addEventListener('click',e=>{const b=e.target.closest('[data-np]');if(b&&!b.disabled)newsGo(+b.dataset.np)});
 $('over').addEventListener('click',e=>{const b=e.target.closest('[data-ch]');if(!b||!S.pend)return;const p=S.pend,r=+b.dataset.ch;resolveChoice(S,r);choiceResult(r,p);hud()});
document.addEventListener('keydown',e=>{if(!$('over').querySelector('.news [data-np]')||tourI>=0)return;
 if(e.key=='ArrowRight'||e.key=='ArrowLeft'){const fwd=e.key=='ArrowRight';if(fwd&&newsPage<$('over').querySelectorAll('.dots i').length-1)newsGo(1);else if(!fwd&&newsPage>0)newsGo(-1)}});
{let sx=null;$('over').addEventListener('pointerdown',e=>{sx=e.target.closest('.nps')?e.clientX:null});
 $('over').addEventListener('pointerup',e=>{if(sx==null)return;const dx=e.clientX-sx;sx=null;if(Math.abs(dx)<50)return;const fwd=dx<0,N=$('over').querySelectorAll('.dots i').length;
  if(fwd&&newsPage<N-1)newsGo(1);else if(!fwd&&newsPage>0)newsGo(-1)})}
$('over').onclick=e=>{if(e.target===$('over')&&overDismiss)return overDismiss();if(e.target.dataset.m){askPrev=null;overDismiss=null;overRedraw=null;reset(+e.target.dataset.m);sim(.001);ready()}else if(e.target.dataset.ok){overRedraw=null;$('over').classList.remove('incident-bg');$('over').style.display='none';if(pendingBoss){setPendingBoss(false);bossIntro();return}setPaused(false);setPause()}};
paint(theme);
$('theme').onclick=()=>{const th=theme=='dark'?'light':'dark';paint(th);try{localStorage.setItem('uptime-theme',th)}catch{}const b=document.querySelector('#deck .thm');if(b)b.innerHTML=themeLabel()};
matchMedia('(prefers-color-scheme:light)').addEventListener?.('change',e=>{try{if(localStorage.getItem('uptime-theme'))return}catch{}paint(e.matches?'light':'dark');const b=document.querySelector('#deck .thm');if(b)b.innerHTML=themeLabel()});
$('fs').onclick=async()=>{sfxWave();if($('over').style.display!='none'&&$('over').querySelector('.hello')){$('over').style.display='none';setPaused(false);setPause();waveBanner()}
 try{await document.documentElement.requestFullscreen();await screen.orientation.lock('landscape')}catch{$('turn').hidden=false}};
$('gear').onclick=()=>{const open=$('set').hidden;$('set').hidden=!open;$('gear').setAttribute('aria-expanded',String(open))};
document.addEventListener('click',e=>{if(!e.target.closest('.menu-wrap'))closeMenu()});
document.addEventListener('keydown',e=>{if(e.key=='Escape')closeMenu()});
$('set').addEventListener('click',e=>{if(e.target.closest('button'))closeMenu()});
$('act').onclick=e=>{if(!am)return;const[b,x]=$('act').children;if(e.target==b){buy(am[0]=='a'?'v':upg(am),null,true);act()}else if(e.target==x)sell(am)};
(()=>{
 const KEY='uptime-dock-w';
 const setW=w=>{w=Math.round(Math.max(132,Math.min(340,w)));document.documentElement.style.setProperty('--dock-w',w+'px');try{localStorage.setItem(KEY,w)}catch{}};
 try{const s=+localStorage.getItem(KEY);if(s)setW(s)}catch{}
 const h=document.createElement('div');h.id='dock-rs';
 let sx=0,sw=176,rtl=false,dragging=false;
 h.addEventListener('pointerdown',e=>{rtl=document.documentElement.classList.contains('fa');sw=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--dock-w'))||176;sx=e.clientX;dragging=true;h.classList.add('drag');h.setPointerCapture(e.pointerId);e.preventDefault()});
 h.addEventListener('pointermove',e=>{if(dragging)setW(rtl?sw-(e.clientX-sx):sw+(e.clientX-sx))});
 const up=e=>{if(!dragging)return;dragging=false;h.classList.remove('drag');try{h.releasePointerCapture(e.pointerId)}catch{}};
 h.addEventListener('pointerup',up);h.addEventListener('pointercancel',up);
 h.addEventListener('dblclick',()=>{try{localStorage.removeItem(KEY)}catch{};document.documentElement.style.removeProperty('--dock-w')});
 $('dock').after(h);
})();
(()=>{
 const tg=document.createElement('button');tg.id='dock-tg';
 const sync=()=>{const off=$('dock').classList.contains('off'),rtl=document.documentElement.classList.contains('fa');
  tg.textContent=off?(rtl?'‹':'›'):(rtl?'›':'‹');
  const tip=t(off?'ui.showParts':'ui.hideParts');tg.title=tip;tg.setAttribute('aria-label',tip)};
 tg.onclick=()=>{$('dock').classList.toggle('off');sync()};
 document.addEventListener('click',e=>{if(e.target.closest('[data-lang]'))setTimeout(sync)});
 sync();$('dock').after(tg);
})();
$('rst').innerHTML=MICON.replay;
rstTip();
document.addEventListener('keydown',e=>{if(e.key=='Escape'&&overDismiss)overDismiss()});
$('rst').onclick=startOverAsk;
document.addEventListener('click',e=>{if(e.target.closest('[data-lang]'))setTimeout(()=>{setPause();rstTip()})});
setPause();
setOnLangChanged(()=>{menuLang();homeLabel();paint(theme);panel();hud();setPause();rstTip();staticText();syncSoundButtons();if(overRedraw)overRedraw()});
}
