import {DBCAP,G,INF,INST} from './core.js';
import {t} from './locale.js';
/* static game data: themes, waves, parts, groups, info texts, art */
const THEMES={dark:{bg:'#000',grid:'#191f1b',pipe:'#353d37',wire:['#3f6a4e','#7a6a36','#80533a','#41628a'],pipeIn:'#0f1511',pad:'#16231b',padHot:'#5a1e1e',fg:'#fff',halo:'#0b0f0c',ok:'#5fed83',bad:'#ff7b72',warn:'#f2cc60',kind:['#2ea04f','#f2cc60','#ffa657','#79c0ff']},
 light:{bg:'#f6f8fa',grid:'#e1e6eb',pipe:'#c9d1d9',wire:['#8fbf9d','#d9bd6c','#dfa47e','#8ab2e4'],pipeIn:'#fff',pad:'#dde8df',padHot:'#ffd7d5',fg:'#1f2328',halo:'#fff',ok:'#1a7f37',bad:'#cf222e',warn:'#bf8700',kind:['#1a7f37','#bf8700','#bc4c00','#0969da']}};
let theme=document.documentElement.dataset.theme=='light'?'light':'dark',T=THEMES[theme];

const W=[{name:"wave.1.name",rps:20,mix:[7,1,1,1,0],q:1},
{name:"wave.2.name",rps:45,mix:[6,1.5,1,1.5,0],q:1},
{name:"wave.3.name",rps:50,mix:[6,1.5,1,1.5,0],q:1},
{name:"wave.4.name",rps:100,mix:[7.5,.5,1,1,0],q:1},
{name:"wave.5.name",rps:100,mix:[3,4.5,.5,2,0],q:1},
{name:"wave.6.name",rps:110,mix:[6,1.5,1,1.5,0],q:2},
{name:"wave.7.name",rps:130,mix:[4,1.5,.5,1,3],q:1},
{name:"wave.8.name",rps:220,mix:[5,2,1,2,.5],q:1},
{name:"wave.9.name",rps:300,mix:[4,2,1,2,1],q:1.2},
{name:"wave.10.name",rps:320,mix:[4,2,1,2,1],q:1.2},
{name:"wave.11.name",rps:340,mix:[4,1.5,1,1.5,2],q:1.25},
{name:"wave.12.name",rps:360,mix:[4,2,1,1,2],q:1.25},
{name:"wave.13.name",rps:380,mix:[5,2,1,1,1],q:1.3},
{name:"wave.14.name",rps:420,mix:[4,2,1.5,1,1.5],q:1.4}];
// part catalog: name/desc are i18n keys, unlock = wave, prices per level, upkeep per level, x/y = map anchor
const U={v:{name:"part.v.name",unlock:1,prices:[40,90,200,420,800],upkeep:.15,x:0,y:0,desc:"part.v.desc"},
h:{name:"part.h.name",unlock:2,prices:[90,140,210,300],upkeep:.25,x:0,y:0,desc:"part.h.desc"},
lb:{name:"part.lb.name",unlock:2,prices:[70,180,420],upkeep:.15,x:255,y:220,desc:"part.lb.desc"},
cache:{name:"part.cache.name",unlock:3,prices:[90,150,240],upkeep:.2,x:520,y:85,desc:"part.cache.desc"},
db:{name:"part.db.name",unlock:1,prices:[80,160,300,560,1000],upkeep:.3,x:690,y:210,desc:"part.db.desc"},
rep:{name:"part.rep.name",unlock:4,prices:[120,190,300],upkeep:.4,x:0,y:0,desc:"part.rep.desc"},
shard:{name:"part.shard.name",unlock:8,prices:[280,450,800],upkeep:.7,x:0,y:0,desc:"part.shard.desc"},
cdn:{name:"part.cdn.name",unlock:5,prices:[130],upkeep:.25,x:200,y:70,desc:"part.cdn.desc"},
q:{name:"part.q.name",unlock:7,prices:[120],upkeep:.2,x:520,y:365,desc:"part.q.desc"},
wk:{name:"part.wk.name",unlock:7,prices:[60,90,130,200,300],upkeep:.2,x:665,y:365,desc:"part.wk.desc"},
rl:{name:"part.rl.name",unlock:3,prices:[50],upkeep:.05,x:135,y:320,desc:"part.rl.desc"},
cb:{name:"part.cb.name",unlock:6,prices:[110],upkeep:.1,x:550,y:220,desc:"part.cb.desc"},
ex:{name:"part.ex.name",unlock:4,prices:[90,150,240],upkeep:.2,x:320,y:70,desc:"part.ex.desc"},
cp:{name:"part.cp.name",unlock:6,prices:[100,170,300,500],upkeep:.15,x:775,y:300,desc:"part.cp.desc"},
gz:{name:"part.gz.name",unlock:9,prices:[150],upkeep:.15,x:320,y:390,desc:"part.gz.desc"},
idx:{name:"part.idx.name",unlock:6,prices:[140],upkeep:.12,x:0,y:0,desc:"part.idx.desc"},
rg:{name:"part.rg.name",unlock:15,prices:[1100],upkeep:1.2,x:0,y:0,desc:"part.rg.desc"}};
const GROUP={app:['v','h'],db:['db','rep','shard','idx'],idx:['idx'],q:['q','wk'],lb:['lb'],cache:['cache'],cdn:['cdn'],rl:['rl'],cb:['cb'],ex:['ex'],cp:['cp'],gz:['gz'],rg:['rg']};
const COL=['#0969da','#bf3989','#d4a72c','#8250df','#bc4c00','#39c5cf','#2ea04f','#d1242f','#f778ba'],TYPE=['type.read','type.write','type.signin','type.image','type.job','type.search','type.live','type.bot','type.analytics'];
// ---- endless era (waves 15+): a generated schedule instead of replaying the campaign ----
// Campaign waves are W[0..13]. From wave 15 on, waves are built from these themes and a
// smooth traffic curve (no more dropping back to wave 1). mix = read/write/sign-in/image/job
// (sums to 10), q = db query weight, ex = search/live/bot/analytics as a fraction of rps.
const ENDLESS_FROM=14,ENDLESS_BASE=380,ENDLESS_GROWTH=1.075;
const WAVE_THEMES=[
 {k:'rush',  mix:[6.2,1,.8,1.5,.5], q:1,   ex:[.15,.1,.1,.1]},
 {k:'storm', mix:[2.6,4.8,.8,1,.8], q:1.2, ex:[.1,.1,.1,.1]},
 {k:'login', mix:[3.4,1,4.2,.9,.5], q:1.1, ex:[.1,.1,.2,.1]},
 {k:'media', mix:[3,1,.5,5,.5],     q:1,   ex:[.1,.1,.1,.1]},
 {k:'batch', mix:[3,1.4,.5,1,4.1],  q:1.1, ex:[.1,.1,.1,.2]},
 {k:'search',mix:[5,1,1,2,1],       q:1.1, ex:[.5,.1,.1,.1]},
 {k:'live',  mix:[4.5,1.5,1.5,1.5,1],q:1,  ex:[.1,.6,.1,.1]},
 {k:'bots',  mix:[5,2,1,2,0],       q:1,   ex:[.1,.1,.5,.1]}];
let S,sel='app',selK='app',speed=1,paused=true,clock=0,last=0;
// The one shape of game state S. reset() replaces S wholesale with newState(mode);
// every field any module reads is initialized here (no undefined-by-accident).
function newState(mode){return{
 mode,            // 0 endless, 1 campaign, 2 story level
 wave:0,t:0,      // current wave index, seconds into the wave
 money:90,spent:0,hp:100,served:0,failed:0,queue:0,
 L:Object.fromEntries(Object.keys(U).map(k=>[k,mode==1&&k=='v'?1:0])), // part levels
 P:[],            // in-flight request particles
 pop:{},pos:{},   // node pop-in timestamps, manual node positions
 m:{},            // latest engine metrics (filled by computeStep)
 spawn:0,ex:0,warm:0,latS:[], // particle spawn accumulator, extra load, cache warmth, latency samples
 auto:false,      // auto-arrange layout
 down:null,dbDown:null,       // crashed server {i,age} / crashed database {age}
 blame:{db:0,app:0,thr:0,queue:0,slow:0,conn:0},cause:null, // lose-cause attribution
 flash:0,         // cache-hit flash until this clock time
 story:false,open:[],next:0,reacted:0,crashed:false,hinted:false, // story-mode progress
}}

// what each part does, in plain words (shown when you click it on the map)
const INFO={users:{name:'info.users.name',text:'info.users.text'},
app:{name:'info.app.name',text:'info.app.text'},
db:{name:'info.db.name',text:'info.db.text'},
rep:{name:'info.rep.name',text:'info.rep.text'},
shard:{name:'info.shard.name',text:'info.shard.text'},
cache:{name:'info.cache.name',text:'info.cache.text'},
lb:{name:'info.lb.name',text:'info.lb.text'},
cdn:{name:'info.cdn.name',text:'info.cdn.text'},
q:{name:'info.q.name',text:'info.q.text'},
wk:{name:'info.wk.name',text:'info.wk.text'},
rl:{name:'info.rl.name',text:'info.rl.text'},
cb:{name:'info.cb.name',text:'info.cb.text'},
ex:{name:'info.ex.name',text:'info.ex.text'},
cp:{name:'info.cp.name',text:'info.cp.text'},
gz:{name:'info.gz.name',text:'info.gz.text'},
idx:{name:'info.idx.name',text:'info.idx.text'},
rg:{name:'info.rg.name',text:'info.rg.text'}};
const kind=n=>n[0]=='a'?'app':/^r\d/.test(n)?'rep':/^s\d/.test(n)?'shard':n;
const CATS=[{name:'cat.compute',color:'#5fed83',parts:['v','h','ex','lb']},{name:'cat.data',color:'#79c0ff',parts:['db','cache','rep','cp','shard','si','sb','idx']},{name:'cat.traffic',color:'#f2cc60',parts:['cdn','rl','cb','gz']},{name:'cat.async',color:'#ffa657',parts:['q','wk']}];
// waves 10-12: new sources, new request types, new parts.
// EX = search, live, botnet, analytics as a fraction of base rps.
const EV={12:[[8,'a'],[20,'a']],13:[[9,'db'],[21,'a']]},EX=[[.2,0,0,.1],[.15,.25,0,.15],[.15,.2,.6,.15]],BLOCK=[0,.75,.9,.97];

Object.assign(U,{sb:{name:'part.sb.name',unlock:13,prices:[200,320],upkeep:.4,x:0,y:0,desc:'part.sb.desc'},hc:{name:'part.hc.name',unlock:13,prices:[100,180],upkeep:.1,x:0,y:0,desc:'part.hc.desc'},
si:{name:'part.si.name',unlock:10,prices:[150,260,420],upkeep:.3,x:0,y:0,desc:'part.si.desc'},
ws:{name:'part.ws.name',unlock:11,prices:[140,240,380],upkeep:.25,x:0,y:0,desc:'part.ws.desc'},
waf:{name:'part.waf.name',unlock:12,prices:[120,220,360],upkeep:.2,x:0,y:0,desc:'part.waf.desc'}});
Object.assign(INFO,{sb:{name:'info.sb.name',text:'info.sb.text'},hc:{name:'info.hc.name',text:'info.hc.text'},
si:{name:'info.si.name',text:'info.si.text'},
ws:{name:'info.ws.name',text:'info.ws.text'},waf:{name:'info.waf.name',text:'info.waf.text'},
xapi:{name:'info.xapi.name',text:'info.xapi.text'},xmob:{name:'info.xmob.name',text:'info.xmob.text'},xbot:{name:'info.xbot.name',text:'info.xbot.text'},xana:{name:'info.xana.name',text:'info.xana.text'}});
Object.assign(GROUP,{sb:['sb'],hc:['hc'],si:['si'],ws:['ws'],waf:['waf']});CATS[0].parts.push('ws','hc');CATS[2].parts.push('waf','rg');
const refund=k=>Math.round(price(k,S.L[k]-1)/2),upg=n=>n[0]=='a'?'h':/^r\d/.test(n)?'rep':/^s\d/.test(n)?'shard':n;
const partName=k=>t(U[k].name),partDesc=k=>t(U[k].desc),infoName=k=>t(INFO[k].name),infoText=k=>t(INFO[k].text);

export {newState,BLOCK,CATS,COL,ENDLESS_BASE,ENDLESS_FROM,ENDLESS_GROWTH,EV,EX,GROUP,INFO,S,T,THEMES,TYPE,U,W,WAVE_THEMES,appN,cap,clock,dbcap,drain,infoName,infoText,kind,last,nsh,partDesc,partName,paused,price,refund,sel,selK,speed,theme,upg};

// cross-module writes go through setters (imported bindings are read-only)
export function setS(v){return S=v}
export function setSel(v){return sel=v}
export function setSelK(v){return selK=v}
export function setPaused(v){return paused=v}
export function setSpeed(v){return speed=v}
export function setTheme(v){return theme=v}
export function setCanvasTheme(v){return T=v}
export function setLast(v){return last=v}
export function setClock(v){return clock=v}

// economy helpers (read live state S and catalog U)
const appN=()=>1+S.L.h;
const cap=()=>INST[Math.min(S.L.v,INST.length-1)].cap;
const dbcap=()=>DBCAP[Math.min(S.L.db,DBCAP.length-1)];
const drain=()=>[6,12,24,48,96,160][Math.min(S.L.wk,5)];
const nsh=()=>[1,2,4,8][Math.min(S.L.shard,3)];
const price=(k,i)=>{
 if(k=='v')return INST[i+1]&&INST[i+1].p;
 if(k=='lb')return [70,180,420][i];
 if(k=='rg')return Math.round(1100*1.6**i); // each region costs 60% more than the last (tuned: first region ~42% of a good player's wave-15 cash)
 const b=U[k].prices;return i<b.length?b[i]:INF[k]?Math.round(b[b.length-1]*G**(i-b.length+1)):undefined;
};
