/* UI: panels, HUD, buy/remove, drag & drop, menus, resizable sidebar */
function brief(){const w=wave(),n=Object.keys(U).filter(k=>U[k][1]===S.wave+1).map(k=>U[k][0]);$('log').innerHTML=`<strong>Wave ${S.wave+1}: ${w.name}.</strong> ${w.tip}${n.length?`<br><b>Unlocked:</b> ${n.join(', ')}`:''}`}

function panel(){const card=k=>{const lv=U[k][2],cost=price(k,S.L[k]),lock=!unlocked(k),max=!lock&&cost==null;return`<button class="card${lock?' lock':''}${max?' max':''}" data-buy="${k}" title="${U[k][6]}">${S.L[k]?`<span class="lv">lvl${S.L[k]}</span>`:''}<canvas width="80" height="80"></canvas><span>${U[k][0]}</span><b>${lock?'🔒 wave '+U[k][1]:max?'MAX':'🪙 '+fmt(cost)}</b></button>`};
 $('dock').innerHTML=CATS.map(([n,col,ks])=>[n,col,ks.filter(unlocked)]).filter(x=>x[2].length).map(([n,col,ks])=>`<div class="cat" style="flex:${ks.length} 0 auto;--c:${col}"><span>${n}</span><div>${ks.map(card).join('')}</div></div>`).join('');
 for(const b of $('dock').querySelectorAll('[data-buy]'))icon(b.querySelector('canvas'),b.dataset.buy);
 $('side').style.display=sel?'block':'none';if(sel)$('side').innerHTML=`<strong>${INFO[selK][0]}</strong><p class="what">${INFO[selK][1]}</p><p id="live"></p>`+(GROUP[sel]||[]).map(k=>S.L[k]?`<button data-rm="${k}">🗑 Remove ${U[k][0]} (+${fmt(refund(k))} 🪙)</button>`:'').join('')+(sel=='users'||sel[0]=='x'?'':`<p class="tip">${sel=='app'||sel=='db'?'Your first server and database always stay. ':''}Right-click a part to remove it.</p>`);hud()}
function remove(k,node){if(!S.L[k])return;am=null;let gain=refund(k);if(k=='lb')while(S.L.hc){gain+=refund('hc');S.L.hc--}if(k=='q'){while(S.L.wk){gain+=refund('wk');S.L.wk--}S.queue=0}
 const pre={h:'a',rep:'r'}[k];if(pre&&node){const n=S.L[k]+(k=='h'),p=[...Array(n)].map((_,i)=>S.pos?.[pre+i]);p.splice(+node.slice(1),1);p.push(undefined);p.forEach((v,i)=>S.pos={...S.pos,[pre+i]:v})}
 S.L[k]--;S.money+=gain;const key={h:'a'+(S.L.h+1),rep:'r'+S.L.rep}[k]||k;delete S.pop[key];delete S.pos?.[key];$('log').innerHTML=`<strong>${U[k][0]} removed.</strong> +${gain} credits back.`;panel();if(S.auto)arrange()}
function sell(n){const k=upg(n);if(S.L[k])return remove(k,n);
 const why={users:'Visitors always come.',app:'Your first server always stays.',db:'Your first database always stays.',wk:'The first worker comes with the queue.'}[kind(n)]||'';
 $('log').innerHTML=`<strong>${INFO[kind(n)][0]} can't be removed.</strong> ${why}`}
$('side').onclick=e=>{const b=e.target.closest('[data-rm]');if(b)remove(b.dataset.rm)};
// tidy layout: drop manual positions and go back to the columns
function arrange(){S.pos={};cam={z:1,x:0,y:0}}
const pc=x=>Math.round(x*100)+'%',sev=(v,w,b)=>v>b?2:v>w?1:0;
function hud(){const m=S.m;if(!m.c)return;
 $('hud').innerHTML=`<span class="chip">Wave <b>${S.wave+1}${S.mode<2?'/14':''}</b> · <b>${30-S.t|0}s</b></span><span class="chip">🪙 <b>${fmt(S.money)}</b></span><span class="chip">Served <b>${fmt(S.served)}</b></span><span class="chip">❤️ <span class="hp"><i style="width:${S.hp}%"></i></span> <b>${Math.ceil(S.hp)}</b></span>`;
 $('stats').innerHTML=[['Requests/s',fmt(m.rps),0,null],['Response',(m.lat|0)+' ms',sev(m.lat,120,200),m.lat/300],['Errors',pc(m.err),sev(m.err,.01,.03),m.err/.1],['CPU',pc(m.cpu),sev(m.cpu,.7,.9),m.cpu],['Memory',pc(m.mem),sev(m.mem,.7,.85),m.mem],['Database',pc(m.udb),sev(m.udb,.7,.9),m.udb],['Cache hit / miss',S.L.cache?pc(m.hit)+' / '+pc(1-m.hit):'none',0,S.L.cache?m.hit:null],['Queue',fmt(S.queue),sev(S.queue,120,200),S.queue/300],['Stale reads',pc(m.stale),sev(m.stale,.05,.1),m.stale/.3],['Cost',m.up.toFixed(1)+'/s',0,null]].map(([a,b,x,f])=>`<div class="${x?'s'+x:''}${f==null?' nf':''}" style="--f:${Math.min(1,f||0)*100}%">${a}<b>${b}</b></div>`).join('');
 const l=$('live');if(l)l.innerHTML={users:m.mix.map((x,i)=>`<span style="color:${COL[i]}">■</span> ${TYPE[i]} ${pc(x)}`).join('<br>'),app:`${appN()} × ${m.c|0} units/s, busiest ${pc(m.cpu)}`,db:`${pc(m.udb)} used`,q:`${S.queue|0} waiting`,cache:`Hit rate ${pc(m.hit)}`,rl:`Rejecting ${pc(m.thr)}`,lb:S.L.lb?'Splitting evenly':'',cdn:`Drag it closer to users to cut latency`,cb:`Database at ${pc(m.udb)}`,ex:`Up to +${S.L.ex*20}% capacity when busy`,cp:`Database +${S.L.cp*15}% capacity`,gz:`Images cost servers 40% less`,si:`${pc(m.us)} used`,ws:`${pc(m.uw)} used`,waf:`Blocking ${pc(BLOCK[S.L.waf])}`,sb:S.dbDown?'Taking over…':'In sync, waiting',hc:'Checking every server'}[sel];
 for(const b of $('dock').querySelectorAll('[data-buy]'))b.disabled=!can(b.dataset.buy)}
function buy(k,p){if(!can(k))return;S.money-=price(k,S.L[k]);const n=++S.L[k],key={v:'a0',h:'a'+n,rep:'r'+(n-1),shard:'s'+(nsh()-1)}[k]||k;delete S.pop[key];$('log').innerHTML=`<strong>${U[k][0]} deployed.</strong> ${U[k][6]}`;panel();if(S.auto)arrange()}
const pt=e=>{const r=cv.getBoundingClientRect();return[(e.clientX-r.left-view.x)/view.s,(e.clientY-r.top-view.y)/view.s]},clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),gh=$('ghost'),bin=$('trash'),drop=()=>{drag=null;gh.style.display=bin.style.display='none'};
$('dock').onpointerdown=e=>{const b=e.target.closest('[data-buy]');if(b&&!b.disabled){drag={k:b.dataset.buy,x:e.clientX,y:e.clientY};e.target.releasePointerCapture(e.pointerId)}};
$('dock').onclick=e=>{const b=e.target.closest('[data-buy]');if(b&&!e.detail)buy(b.dataset.buy)};
let cam={z:1,x:0,y:0};var am=null;const ptr=new Map();
$('log').parentNode.insertAdjacentHTML('beforeend','<div id="zoom"><button data-z="1.25" aria-label="Zoom in">＋</button><button data-z="0.8" aria-label="Zoom out">－</button><button data-z="0">Center</button><button data-z="arrange" title="Tidy up every part on the map">Arrange</button></div>');
function zoom(k,mx,my){const z=clamp(cam.z*k,.4,12);k=z/cam.z;cam.z=z;cam.x+=(mx-view.x-view.cx*view.s)*(1-k);cam.y+=(my-view.y-view.cy*view.s)*(1-k);view={...view,s:view.s*k,x:mx-(mx-view.x)*k,y:my-(my-view.y)*k}}
const local=e=>{const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
$('zoom').onclick=e=>{const a=e.target.dataset.z;if(!a)return;if(a=='arrange'){S.auto=true;arrange();$('log').innerHTML='<strong>Arranged.</strong> New parts will join the layout. Drag any part to place it yourself.';return}if(a==0)cam={z:1,x:0,y:0};else zoom(+a,cv.clientWidth/2,cv.clientHeight/2)};
cv.onwheel=e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*(e.ctrlKey?.01:.0015)),...local(e))};
const hitAt=p=>Object.entries(nodes()).find(([,q])=>Math.hypot(q[0]-p[0],q[1]-p[1])<45);let ptype='mouse';
cv.oncontextmenu=e=>{e.preventDefault();drop();if(ptype=='touch')return;const hit=hitAt(pt(e));if(hit)sell(hit[0])};
cv.onpointerdown=e=>{ptype=e.pointerType;if(e.button)return;ptr.set(e.pointerId,local(e));if(ptr.size>1){drop();return}const p=pt(e),hit=hitAt(p);drag={node:hit?.[0],pan:!hit,x:e.clientX,y:e.clientY,lx:e.clientX,ly:e.clientY}};
onpointermove=e=>{if(!drag&&e.pointerType=='mouse')hov=e.target==cv?hitAt(pt(e))?.[0]:null;if(ptr.size==2&&ptr.has(e.pointerId)){const d=q=>Math.hypot(q[0][0]-q[1][0],q[0][1]-q[1][1]),mid=q=>[(q[0][0]+q[1][0])/2,(q[0][1]+q[1][1])/2],a=[...ptr.values()];ptr.set(e.pointerId,local(e));const b=[...ptr.values()],m=mid(a),n=mid(b);zoom(d(b)/(d(a)||1),...m);cam.x+=n[0]-m[0];cam.y+=n[1]-m[1];return}
 if(!drag)return;if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>8)drag.moved=true;if(!drag.moved)return;
 if(drag.pan){cam.x+=e.clientX-drag.lx;cam.y+=e.clientY-drag.ly;drag.lx=e.clientX;drag.ly=e.clientY}
 else if(drag.node){S.auto=false;if(S.L[upg(drag.node)])bin.style.display='block';const[x,y]=pt(e);S.pos={...S.pos,[drag.node]:[clamp(x,-500,Math.max(1300,B.w+500)),clamp(y,-350,Math.max(800,B.cy+B.h))]}}
 else{icon(gh,drag.k);gh.style.display='block';gh.style.left=e.clientX+'px';gh.style.top=e.clientY+'px'}};
onpointerup=e=>{ptr.delete(e.pointerId);const d=drag;if(!d)return;const hitEl=document.elementFromPoint(e.clientX,e.clientY);drop();
 if(d.pan){if(!d.moved){sel=am=null;panel()}}else if(d.node){if(hitEl==bin&&d.moved)remove(upg(d.node),d.node);else if(!d.moved){sel=group(d.node);selK=kind(d.node);pick=am=d.node;panel()}}else if(!d.moved)buy(d.k);else if(hitEl==cv)buy(d.k,pt(e))};
onpointercancel=e=>{ptr.delete(e.pointerId);drop()};
function ready(){am=null;cam={z:1,x:0,y:0};paused=true;sel=null;S.P=[];$('start').style.display='block';$('start').textContent=`▶ Start`;setPause();panel()}
$('start').onclick=()=>{paused=false;banner=clock+1.5;$('start').style.display='none';setPause()};
$('pause').onclick=e=>{if($('start').style.display!='none')return;paused=!paused;setPause()};
$('speed').onclick=e=>{speed=speed%4?speed*2:1;e.target.textContent=`Speed ${speed}×`};
function show(h,cls=''){paused=true;$('start').style.display='none';$('over').style.display='grid';const b=(m,t)=>`<button${S.mode==m?' class="go"':''} data-m="${m}">${t}</button>`;$('over').innerHTML=`<div class="${cls}">${h}<div class="mbtns">${b(0,'Campaign: 14 waves')}${b(1,'Challenge: scale out only')}${b(2,'Endless')}</div></div>`;for(const el of $('over').querySelectorAll('button[data-m]'))el.style.setProperty('--tilt',(Math.random()*3.4-1.7).toFixed(2)+'deg')}
const mascot=(el,u)=>{c=el.getContext('2d');c.clearRect(0,0,160,160);c.save();c.translate(80,90);c.scale(1.7,1.7);art('a0',u);c.restore();c=g};
function end(win){const m=S.m,E=win?[200,'You kept it up!','We stayed up! 🎉','']:
S.dbDown?[500,'Internal Server Error','My database crashed!','The primary database crashed. A standby takes over in seconds.']:
 S.down?[502,'Bad Gateway','A server just died!','A server crashed. A load balancer with health checks routes around it.']:
 S.queue>=299?[507,'Insufficient Storage','My queue is bursting!','The job queue overflowed. Add workers.']:
m.udb>1?[500,'Internal Server Error','My database is drowning!','The database drowned. A cache or read replicas can take some of its load.']:
m.cpu>=.95?(S.L.lb?[502,'Bad Gateway','My servers all gave up!','Every server behind the balancer melted. Add bigger or extra servers.']:[504,'Gateway Timeout','I waited and waited…','The server melted and nobody answered in time. Try a bigger server or a load balancer.']):
m.thr>.3?[429,'Too Many Requests','Too many people at once!','The limiter turned away too much traffic. Add capacity so fewer users are rejected.']:
m.lat>300?[408,'Request Timeout','Everything got so slow…','Responses took too long and users gave up. A cache or a CDN can speed things up.']:
[503,'Service Unavailable','Oops… I fell over!','Too many requests failed. Watch the red tiles in the stats bar.'];
 show(`<span class="bubble">${E[2]}</span><canvas class="mascot" width="160" height="160"></canvas><div class="e503">${E[0]}</div><h2>${E[1]}</h2><div><span class="stk">${fmt(S.served)} requests served</span><span class="stk">Wave ${S.wave+1}</span></div>${E[3]?`<p class="hint">${E[3]}</p>`:''}`,'end'+(win?' win':''));mascot($('over').querySelector('.mascot'),win?0:2)}
const pic=(el,k)=>{c=el.getContext('2d');c.clearRect(0,0,160,160);c.save();c.translate(80,92);c.scale(2,2);art(k);c.restore();c=g};
// every new wave brings new parts: pause and show what they are
function news(){const ks=Object.keys(U).filter(k=>U[k][1]===S.wave+1&&!(S.mode==1&&k=='v'));if(!ks.length||!S.wave)return;paused=true;setPause();$('over').style.display='grid';
 $('over').innerHTML=`<div class="news"><div class="nh"><span class="burst"><i>NEW!</i></span><h2 class="nt">${ks.length>1?'Parts':'Part'} unlocked!</h2></div><div class="nps">${ks.map(k=>{const t=(INFO[kind(k)]||[])[1];return`<div class="np"><canvas width="160" height="160" data-k="${k}"></canvas><div><strong>${U[k][0]}</strong><p>${t||U[k][6]}</p>${t?`<p class="tip">${U[k][6]}</p>`:''}</div></div>`}).join('')}</div><button class="go" data-ok="1">Let’s go!</button></div>`;
 for(const e of $('over').querySelectorAll('[data-k]'))pic(e,e.dataset.k)}
$('over').onclick=e=>{if(e.target.dataset.m){reset(+e.target.dataset.m);ready()}else if(e.target.dataset.ok){$('over').style.display='none';paused=false;setPause()}};

// same condition as the CSS rule that shows the rotate screen
const rot=matchMedia('(orientation:portrait) and (pointer:coarse) and (max-width:700px)');

const paint=t=>{theme=t;T=THEMES[t];document.documentElement.dataset.theme=t;$('theme').innerHTML=`${t=='dark'?'☀️':'🌙'}<span class="lbl"> ${t=='dark'?'Light':'Dark'}</span>`};
paint(theme);$('theme').onclick=()=>{const t=theme=='dark'?'light':'dark';paint(t);try{localStorage.setItem('uptime-theme',t)}catch{}};
$('fs').onclick=async()=>{if($('over').style.display!='none'&&$('over').querySelector('.hello')){$('over').style.display='none';paused=false;banner=clock+1.5;setPause()}
 try{await document.documentElement.requestFullscreen();await screen.orientation.lock('landscape')}catch{$('turn').hidden=false}};

function welcome(){show(`<div class="hh"><canvas class="mascot" width="160" height="160"></canvas><div><div class="logo">Uptime</div><p>Keep your website online while more and more visitors arrive.</p></div></div>
<div class="strip">${[['users','Visitors send requests: pages to read, data to save, sign-ins, images.'],['cache','Buy parts from the bar. Drag them onto the map or tap them. Click a part to learn what it does.'],['db','Traffic grows every wave. Keep every part under 100% or visitors see errors.']].map(([k,t],i)=>`<div class="pn"><i>${i+1}</i><canvas width="160" height="160" data-k="${k}"></canvas><p>${t}</p></div>`).join('')}</div>
<div class="oops"><strong>When things go wrong</strong><div>${[[429,'Capacity full — extra visitors are turned away. Add servers or cache.'],[500,'Database crashed under load. Add DB capacity or cache reads.'],[502,'Every server behind the balancer died. Buy more servers.'],[504,'A server was too busy to answer in time. Cache or load-balance.'],[408,'Replies took too long. Move parts closer or add a CDN.'],[507,'The job queue overflowed. Add queue capacity.'],[503,'Too many requests failed. Watch the red tiles in the stats bar.']].map(([n,t])=>`<span class="er"><b>${n}</b>${t}</span>`).join('')}</div><p>Lose all your health and the site goes down. Errors drain health — watch the red tiles in the stats bar, and press Pause any time to plan.</p></div>
<p class="tip">Choose a mode to begin. Challenge has no bigger servers. Endless never ends.</p>`,'hello');
 mascot($('over').querySelector('.mascot'),0);for(const e of $('over').querySelectorAll('[data-k]'))pic(e,e.dataset.k)}

/* ---- header overflow menu: one grouped menu for game + settings actions ---- */
const closeMenu=()=>{$('set').hidden=true;$('gear').setAttribute('aria-expanded','false')};
$('gear').onclick=()=>{const open=$('set').hidden;$('set').hidden=!open;$('gear').setAttribute('aria-expanded',String(open))};
document.addEventListener('click',e=>{if(!e.target.closest('.menu-wrap'))closeMenu()});
document.addEventListener('keydown',e=>{if(e.key=='Escape')closeMenu()});
$('set').addEventListener('click',e=>{if(e.target.closest('button'))closeMenu()});
function act(){const el=$('act'),q=am&&nodes()[am],k=q&&upg(am),u=q&&(am[0]=='a'?'v':k);
 if(!q||!U[u]){el.hidden=true;return}
 const fa=lang=='fa',lv=S.L[u],cost=price(u,lv),[b,x]=el.children,
 t=`${fa?'آپدیت، لول':'Upgrade, level'} ${lv} (${cost==null?(fa?'حداکثر':'max'):fmt(cost)+(fa?' سکه':' coins')})`,t2=fa?'حذف':'Remove';
 el.hidden=false;if(b.textContent!=t)b.textContent=t;if(x.textContent!=t2)x.textContent=t2;b.disabled=!can(u);x.disabled=!S.L[k];
 const half=el.offsetWidth/2+4;el.style.left=clamp(view.x+q[0]*view.s,half,cv.clientWidth-half)+'px';el.style.top=Math.max(4,view.y+(q[1]-46)*view.s-el.offsetHeight)+'px'}
$('act').onclick=e=>{if(!am)return;const[b,x]=$('act').children;if(e.target==b){buy(am[0]=='a'?'v':upg(am));act()}else if(e.target==x)sell(am)};

U.shard[6]=EN.u.shard='Splits data over more nodes with every level. Scales writes, adds latency.';FU.shard='داده رو با هر لول بین Nodeهای بیشتری تقسیم می‌کنه. Writeها رو Scale می‌کنه ولی تأخیر اضافه می‌کنه.';

/* ---- desktop: drag the handle between the parts dock and the map to resize it ---- */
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

/* ---- desktop: small corner button to collapse / expand the parts sidebar ---- */
(()=>{
 const tg=document.createElement('button');tg.id='dock-tg';
 const sync=()=>{const off=$('dock').classList.contains('off'),rtl=document.documentElement.classList.contains('fa');
  tg.textContent=off?(rtl?'‹':'›'):(rtl?'›':'‹');
  const tip=tr(off?'Show parts':'Hide parts');tg.title=tip;tg.setAttribute('aria-label',tip)};
 tg.onclick=()=>{$('dock').classList.toggle('off');sync()};
 document.addEventListener('click',e=>{if(e.target.closest('[data-lang]'))setTimeout(sync)});
 sync();$('dock').after(tg);
})();

/* ---- media controls: chunky filled play / pause / restart icons ---- */
const MICON={
 play:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" stroke-width="2.5" stroke-linejoin="round"/></svg>',
 pause:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="4.5" width="5" height="15" rx="2" stroke-width="2"/><rect x="14" y="4.5" width="5" height="15" rx="2" stroke-width="2"/></svg>',
 replay:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5V2L6.5 6.5 12 11V8c3.3 0 6 2.7 6 6s-2.7 6-6 6-6-2.7-6-6H4c0 4.4 3.6 8 8 8s8-3.6 8-8-3.6-8-8-8z" stroke-width="1.5" stroke-linejoin="round"/></svg>'};
function setPause(){const b=$('pause');b.innerHTML=paused?MICON.play:MICON.pause;
 const t=tr(paused?'Resume':'Pause');b.title=t;b.setAttribute('aria-label',t)}
$('rst').innerHTML=MICON.replay;
const rstTip=()=>{const t=tr('Restart');$('rst').title=t;$('rst').setAttribute('aria-label',t)};
rstTip();$('rst').onclick=()=>show('<h2>Start over?</h2><p>Choosing a mode resets your system.</p>');
document.addEventListener('click',e=>{if(e.target.closest('[data-lang]'))setTimeout(()=>{setPause();rstTip()})});
setPause();
