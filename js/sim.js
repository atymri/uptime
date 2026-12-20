/* simulation: reset, waves, traffic model, map nodes, request spawning */
function reset(mode){am=null;pendingBoss=false;bossNote='';S={mode,wave:0,t:0,money:90,hp:100,served:0,failed:0,queue:0,L:Object.fromEntries(Object.keys(U).map(k=>[k,mode==1&&k=='v'?1:0])),P:[],pop:{},m:{},spawn:0,ex:0,warm:0,latS:[]};sel='app';selK='app';paused=false;shout='';$('over').style.display='none';if(typeof clearOverlay==='function')clearOverlay();$('pause').textContent='Pause';brief();panel()}
// wave(n): the schedule. Waves 1-14 are the campaign table; from wave 15 on they are generated
// (smooth growth, rotating themes, a boss every BOSS_EVERY waves from BOSS_FROM). Cached per language.
function wave(n=S.wave){
 if(n<ENDLESS_FROM){const w=W[n];return{name:t(w[0]),rps:w[1],mix:w[2].map(x=>x/10),q:w[3],tip:t(w[4])}}
 const key=n+lang;if(wave.c&&wave.c.key==key)return wave.c.v;
 const no=n+1,rps0=ENDLESS_BASE*ENDLESS_GROWTH**(n-13)*(no<17?.85:1);
 let v;
 if(no>=BOSS_FROM&&(no-BOSS_FROM)%BOSS_EVERY==0){
  const b=(no-BOSS_FROM)/BOSS_EVERY,d=BOSSES[b%BOSSES.length],lap=b/BOSSES.length|0,rps=rps0*d.mult*(1+.05*lap);
  v={name:t('boss.'+d.k+'.name'),rps,mix:d.mix.map(x=>x/10),q:d.q,tip:t('boss.'+d.k+'.tip'),ex:d.ex,
   boss:{ph:d.ph,id:d.k,n:b+1,name:t('boss.'+d.k+'.name'),tip:t('boss.'+d.k+'.tip'),prep:t('boss.'+d.k+'.prep'),reward:Math.round(rps0*.85*(d.ph.length-1)),len:d.ph.length*PH_LEN,qs:d.ph.length-1,lap}};
 }else{
  const th=WAVE_THEMES[((n-ENDLESS_FROM)*3+1)%WAVE_THEMES.length];
  // scripted trouble in normal waves: a server crash every other wave from 18, a database crash every third from 30
  const ev=[];if(no>=18&&n%2==0)ev.push([8+n*7%13,'a']);if(no>=30&&n%3==0)ev.push([15,'db']);
  v={name:t('theme.'+th.k+'.name'),rps:rps0,mix:th.mix.map(x=>x/10),q:th.q,tip:t('theme.'+th.k+'.tip'),ex:th.ex,ev};
 }
 wave.c={key,v};return v}
const unlocked=k=>S.wave+1>=U[k][1];
function sim(dt){
 const ev=computeStep(S,dt,wave);
 for(const e of ev){
  if(e.type=='crash'){shout=t({db:'shout.db',wipe:'shout.cache',lb:'shout.lb',cache:'shout.cachedown'}[e.what]||'shout.server');banner=clock+1.8;crashBanner(shout)}
  else if(e.type=='boss-clear'){bossClear(e.bonus)}
  else if(e.type=='choice'){choiceOverlay()}
  else if(e.type=='atk-miss'){defPop(e.k,0)}
  else if(e.type=='lose')return end(false);
  else if(e.type=='win'){if(S.mode==0)endlessUnlocked();else return end(true)}
  else if(e.type=='wave-start'){brief();panel();banner=clock+1.5;shout='';const shown=news();if(wave().boss){if(shown)pendingBoss=true;else bossIntro()}else if(!bossNote)waveBanner()}
 }
}
// layout
// layout: one column per role, in the order a request travels
const ZONES=[['Sources',/^(users|x)/],['Edge',/^(cdn|waf|rl)$/],['Routing',/^(lb|ws)$/],['Server cluster',/^a\d/],['Services',/^(cache|si|q|wk)$/],['Data layer',/^(db|sb|idx|r\d|s\d)$/]],MODS={ex:'Server cluster',gz:'Server cluster',rg:'Server cluster',cb:'Data layer',cp:'Data layer',hc:'Routing'};
let B={},hov=null,pick=null;

function nodes(){const L=S.L,ks=['users'],o={};['xapi','xmob','xbot'].forEach((k,i)=>S.wave>=9+i&&ks.push(k));
 for(const k of['cdn','waf','rl','lb','ws'])if(L[k])ks.push(k);for(let i=0;i<appN();i++)ks.push('a'+i);
 for(const k of['cache','si','q'])if(L[k])ks.push(k);if(L.q)ks.push('wk');ks.push('db');if(L.sb)ks.push('sb');if(L.idx)ks.push('idx');for(let i=0;i<L.rep;i++)ks.push('r'+i);for(let i=1;i<nsh();i++)ks.push('s'+i);
 const Z=ZONES.map(([n,re])=>[n,ks.filter(k=>re.test(k)),n=='Server cluster'?5:4]).filter(z=>z[1].length),pt=Z.some(z=>z[0]!='Services'&&z[1].length>z[2])?136:112,rows=Math.max(3,...Z.map(z=>z[0]=='Services'?0:Math.min(z[2],z[1].length))),y0=Math.min(250-(rows-1)*pt/2,L.si?10:L.cache?122:250),y1=Math.max(250+(rows-1)*pt/2,L.q?490:250),top=y0-50,lh=y1+72-top;
 let x=0,mods=0;Z.forEach(([n,l,per])=>{const w=Math.ceil(l.length/per)*120+16;l.forEach((k,i)=>{const cl=i/per|0,m=Math.min(per,l.length-cl*per);o[k]=[x+68+cl*120,n=='Services'?{cache:122,si:10,q:378,wk:490}[k]:250+(i%per-(Math.min(per,l.length)-1)/2)*pt]});
  {const ms=Object.keys(MODS).filter(k=>MODS[k]==n&&L[k]);ms.forEach((k,i)=>{const alone=ms.length%2&&i==ms.length-1;o[k]=[x+w/2+(alone?0:i%2?40:-40),top+lh+54+(i>>1)*70];mods=Math.max(mods,(i>>1)+1)})};x+=w+84});
 const H=lh+mods*70+(mods?24:0);B={w:x-84,h:H,top,lh,cy:top+H/2};for(const k in o)o[k]=S.pos?.[k]||o[k];return o}
const via=p=>p.flatMap((n,i)=>/^a\d/.test(n)?['CL',n,...(i<p.length-1?['CR']:[])]:[n]);
function spawn(){const m=S.m,L=S.L,mx=[...m.mix,...m.xs];if(!mx.length||!m.loads)return;let r=rnd()*mx.reduce((a,b)=>a+b,0),t=0;while(t<7&&(r-=mx[t])>0)t++;
 const p=[t<5?'users':['xapi','xmob','xbot'][t-5]],sp=3*Math.min(1.8,Math.max(.45,100/Math.max(20,m.p50||100))),done=(code=0)=>{const q=via(p);S.P.push({path:q,turn:q.length-1,s:0,t,code,die:0,sp})},live=t==6&&L.ws;
 if(t==3&&L.cdn){p.push('cdn');if(rnd()<.9)return done()}
 if((t==5||t==7)&&L.waf){p.push('waf');if(t==7&&rnd()<BLOCK[L.waf])return done(403)}
 if(live)p.push('ws');else if(L.rl){p.push('rl');if(rnd()>m.admit)return done(429)}
 let i=0,x=rnd()*m.loads.reduce((a,b)=>a+b,0);while(i<m.loads.length-1&&(x-=m.loads[i])>0)i++;
 if(L.lb&&!live)p.push('lb');p.push('a'+i);if(i==S.down?.i||rnd()>m.aok)return done(503);
 if(t==3||t==6)return done();
 if(t==5&&L.si&&rnd()*m.us<1){p.push('si');return done()}
 if(t==4&&L.q){p.push('q');done(202);return S.P.push({path:['q','wk','db'],turn:2,s:0,t,bg:1,code:0,die:0,sp})}
 if(t==0&&L.cache){p.push('cache');if(rnd()<m.hit)return done()}
 p.push('db');const d=['db'];if(t!=1)for(let k=0;k<L.rep;k++)d.push('r'+k);for(let k=1;k<nsh();k++)d.push('s'+k);
 const q=d[rnd()*d.length|0];if(q!='db')p.push(q);done((S.dbDown?!(t==0&&S.L.rep):rnd()>m.dok)?500:0)}

// beating all 14 campaign waves keeps the same system and rolls straight into Endless
function endlessUnlocked(){S.mode=2;S.wave++;S.t=0;S.money+=45;S.warm=Math.max(S.warm,.6);brief();panel();hud();
 overRedraw=endlessUnlocked;paused=true;setPause();$('over').style.display='grid';
 $('over').innerHTML=`<div class="news cleared"><div class="nh"><span class="burst"><i>#1</i></span><h2 class="nt">${t('ui.cleared')}</h2></div><p class="clr">${t('ui.clearedDesc')}</p><button class="go" data-ok="1">${t('ui.letsGo')}</button></div>`}
