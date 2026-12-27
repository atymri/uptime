import {$} from './core.js';
import {rnd,rngSeed} from './rng.js';
import {t} from './locale.js';
import {BLOCK,ENDLESS_BASE,ENDLESS_FROM,ENDLESS_GROWTH,S,U,W,WAVE_THEMES,setPaused,setS,setSel,setSelK,appN,nsh,price,newState} from './data.js';
import {computeStep} from './engine.js';
import {crashBanner,setShout,shout,waveBanner} from './draw.js';
import {clearLog,clearOverlay,end,hud,news,panel,setAm,setOverRedraw,setPause} from './ui.js';
import {storyTick,storyWave} from './levels.js';
import {storyEnd,storyEvent,storyOn} from './story.js';
import {sfxCrash,sfxError,sfxWave,sfxWin} from './sound.js';
/* simulation: reset, waves, traffic model, map nodes, request spawning */
function reset(mode){rngSeed((Math.random()*4294967296)>>>0);setAm(null);setS(newState(mode));setSel('app');setSelK('app');setPaused(false);setShout('');$('over').style.display='none';if(typeof clearOverlay==='function')clearOverlay();$('pause').textContent='Pause';clearLog();panel()}
// wave(): waves 1-14 are the campaign table; from wave 15 on they are generated
// (smooth growth, rotating themes) so endless never falls back to the easy early waves.
function wave(n=S.wave){
 if(n<ENDLESS_FROM){const w=W[n];return{name:t(w.name),rps:w.rps,mix:w.mix.map(x=>x/10),q:w.q}}
 const no=n+1,rps=ENDLESS_BASE*ENDLESS_GROWTH**(n-13)*(no<17?.85:1);
 const th=WAVE_THEMES[((n-ENDLESS_FROM)*3+1)%WAVE_THEMES.length];
 // scripted trouble in normal endless waves: a server crash every other wave from 18,
 // a database crash every third from 30
 const ev=[];if(no>=18&&n%2==0)ev.push([8+n*7%13,'a']);if(no>=30&&n%3==0)ev.push([15,'db']);
 return{name:t('theme.'+th.k+'.name'),tip:t('theme.'+th.k+'.tip'),rps,mix:th.mix.map(x=>x/10),q:th.q,ex:th.ex,ev}}
const unlocked=k=>S.story?S.open.includes(k):S.wave+1>=U[k].unlock;
function sim(dt){
 const hpBefore=S.hp;
 const ev=computeStep(S,dt,S.story?storyWave:wave);
 for(const e of ev){
  if(e.type=='crash'){setShout(t(e.what=='db'?'story.databaseDown':'story.serverCrashed'));sfxCrash();crashBanner(shout)}
  else if(e.type=='lose')return storyOn?storyEnd(false):end(false);
  else if(e.type=='win'){if(S.mode==0)endlessUnlocked();else return end(true)}
  else if(e.type=='wave-start'){clearLog();panel();setShout('');sfxWave();news();waveBanner()}
 }
 // error budget draining: one soft nudge, throttled inside sfxError
 if(S.hp<hpBefore-.001&&(S.m.err||0)>.02)sfxError();
 if(S.story){const e=storyTick();if(e)storyEvent(e)}
}
/* Recompute metrics for the current parts without advancing time, so a
   buy/sell/upgrade made while paused (manually or by the story) shows its
   effect on the scene and stats immediately instead of after unpausing. */
function refreshMetrics(){computeStep(S,0,S.story?storyWave:wave)}
// layout
// layout: one column per role, in the order a request travels
const ZONES=[['Sources',/^(users|x)/],['Edge',/^(cdn|waf|rl)$/],['Routing',/^(lb|ws)$/],['Server cluster',/^a\d/],['Services',/^(cache|si|q|wk)$/],['Data layer',/^(db|sb|idx|r\d|s\d)$/]],MODS={ex:'Server cluster',gz:'Server cluster',rg:'Server cluster',cb:'Data layer',cp:'Data layer',hc:'Routing'};
let B={},hov=null,pick=null;

function nodes(){const L=S.L,ks=['users'],o={};['xapi','xmob','xbot'].forEach((k,i)=>S.wave>=9+i&&ks.push(k));
 for(const k of['cdn','waf','rl','lb','ws'])if(L[k])ks.push(k);for(let i=0;i<appN();i++)ks.push('a'+i);
 for(const k of['cache','si','q'])if(L[k])ks.push(k);if(L.q)ks.push('wk');ks.push('db');if(L.sb)ks.push('sb');if(L.idx)ks.push('idx');for(let i=0;i<L.rep;i++)ks.push('r'+i);for(let i=1;i<nsh();i++)ks.push('s'+i);
 const Z=ZONES.map(([n,re])=>[n,ks.filter(k=>re.test(k)),n=='Server cluster'?5:4]).filter(z=>z[1].length),rows=Math.max(3,...Z.map(z=>z[0]=='Services'?0:Math.min(z[2],z[1].length))),y0=Math.min(250-(rows-1)*56,L.si?10:L.cache?122:250),y1=Math.max(250+(rows-1)*56,L.q?490:250),top=y0-50,lh=y1+72-top;
 let x=0,mods=false;Z.forEach(([n,l,per])=>{const w=Math.ceil(l.length/per)*108+16;l.forEach((k,i)=>{const cl=i/per|0,m=Math.min(per,l.length-cl*per);o[k]=[x+62+cl*108,n=='Services'?{cache:122,si:10,q:378,wk:490}[k]:250+(i%per-(m-1)/2)*112]});
  Object.keys(MODS).filter(k=>MODS[k]==n&&L[k]).forEach((k,i)=>{o[k]=[x+w/2+(i?40:-40),top+lh+30];mods=true});x+=w+44});
 const H=lh+(mods?70:0);B={w:x-44,h:H,top,lh,cy:top+H/2};for(const k in o)o[k]=S.pos?.[k]||o[k];return o}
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
function endlessUnlocked(){const fresh=!$('over').querySelector('.cleared');S.mode=2;S.wave++;S.t=0;S.money+=45;S.warm=Math.max(S.warm,.6);clearLog();if(fresh)sfxWin();panel();hud();
 setOverRedraw(endlessUnlocked);setPaused(true);setPause();$('over').style.display='grid';
 $('over').innerHTML=`<div class="news cleared"><div class="nh"><span class="burst"><i>#1</i></span><h2 class="nt">${t('ui.cleared')}</h2></div><p class="clr">${t('ui.clearedDesc')}</p><button class="go" data-ok="1">${t('ui.letsGo')}</button></div>`}

export {B,MODS,ZONES,endlessUnlocked,hov,nodes,pick,refreshMetrics,reset,sim,spawn,unlocked,via,wave,can};

// cross-module writes go through setters (imported bindings are read-only)
export function setHov(v){return hov=v}
export function setPick(v){return pick=v}

const can=k=>unlocked(k)&&!(S.mode==1&&k=='v')&&(k!='wk'||S.L.q>0)&&(k!='hc'||S.L.lb>0)&&S.money>=price(k,S.L[k]);
