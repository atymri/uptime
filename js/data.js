import {DBCAP,G,INF,INST} from './core.js';
import {t} from './locale.js';
/* static game data: themes, waves, parts, groups, info texts, art */
const THEMES={dark:{bg:'#000',grid:'#191f1b',pipe:'#353d37',wire:['#3f6a4e','#7a6a36','#80533a','#41628a'],pipeIn:'#0f1511',pad:'#16231b',padHot:'#5a1e1e',fg:'#fff',halo:'#0b0f0c',ok:'#5fed83',bad:'#ff7b72',warn:'#f2cc60',kind:['#2ea04f','#f2cc60','#ffa657','#79c0ff']},
 light:{bg:'#f6f8fa',grid:'#e1e6eb',pipe:'#c9d1d9',wire:['#8fbf9d','#d9bd6c','#dfa47e','#8ab2e4'],pipeIn:'#fff',pad:'#dde8df',padHot:'#ffd7d5',fg:'#1f2328',halo:'#fff',ok:'#1a7f37',bad:'#cf222e',warn:'#bf8700',kind:['#1a7f37','#bf8700','#bc4c00','#0969da']}};
let theme=document.documentElement.dataset.theme=='light'?'light':'dark',T=THEMES[theme];

const W=[["wave.1.name",20,[7,1,1,1,0],1,"wave.1.tip"],
["wave.2.name",45,[6,1.5,1,1.5,0],1,"wave.2.tip"],
["wave.3.name",50,[6,1.5,1,1.5,0],1,"wave.3.tip"],
["wave.4.name",100,[7.5,.5,1,1,0],1,"wave.4.tip"],
["wave.5.name",100,[3,4.5,.5,2,0],1,"wave.5.tip"],
["wave.6.name",110,[6,1.5,1,1.5,0],2,"wave.6.tip"],
["wave.7.name",130,[4,1.5,.5,1,3],1,"wave.7.tip"],
["wave.8.name",220,[5,2,1,2,.5],1,"wave.8.tip"],
["wave.9.name",300,[4,2,1,2,1],1.2,"wave.9.tip"],
["wave.10.name",320,[4,2,1,2,1],1.2,"wave.10.tip"],
["wave.11.name",340,[4,1.5,1,1.5,2],1.25,"wave.11.tip"],
["wave.12.name",360,[4,2,1,1,2],1.25,"wave.12.tip"],
["wave.13.name",380,[5,2,1,1,1],1.3,"wave.13.tip"],
["wave.14.name",420,[4,2,1.5,1,1.5],1.4,"wave.14.tip"]];
// id: name, unlock wave, costs, upkeep per level, x, y, effect and trade-off
const U={v:["part.v.name",1,[40,90,200,420,800],.15,0,0,"part.v.desc"],
h:["part.h.name",2,[90,140,210,300],.25,0,0,"part.h.desc"],
lb:["part.lb.name",2,[70,180,420],.15,255,220,"part.lb.desc"],
cache:["part.cache.name",3,[90,150,240],.2,520,85,"part.cache.desc"],
db:["part.db.name",1,[80,160,300,560,1000],.3,690,210,"part.db.desc"],
rep:["part.rep.name",4,[120,190,300],.4,0,0,"part.rep.desc"],
shard:["part.shard.name",8,[280,450,800],.7,0,0,"part.shard.desc"],
cdn:["part.cdn.name",5,[130],.25,200,70,"part.cdn.desc"],
q:["part.q.name",7,[120],.2,520,365,"part.q.desc"],
wk:["part.wk.name",7,[60,90,130,200,300],.2,665,365,"part.wk.desc"],
rl:["part.rl.name",3,[50],.05,135,320,"part.rl.desc"],
cb:["part.cb.name",6,[110],.1,550,220,"part.cb.desc"],
ex:["part.ex.name",4,[90,150,240],.2,320,70,"part.ex.desc"],
cp:["part.cp.name",6,[100,170,300,500],.15,775,300,"part.cp.desc"],
gz:["part.gz.name",9,[150],.15,320,390,"part.gz.desc"],
idx:["part.idx.name",6,[140],.12,0,0,"part.idx.desc"]};
const GROUP={app:['v','h'],db:['db','rep','shard','idx'],idx:['idx'],q:['q','wk'],lb:['lb'],cache:['cache'],cdn:['cdn'],rl:['rl'],cb:['cb'],ex:['ex'],cp:['cp'],gz:['gz']};
const COL=['#0969da','#bf3989','#d4a72c','#8250df','#bc4c00','#39c5cf','#2ea04f','#d1242f','#f778ba'],TYPE=['type.read','type.write','type.signin','type.image','type.job','type.search','type.live','type.bot','type.analytics'];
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
const INFO={users:['info.users.name','info.users.text'],
app:['info.app.name','info.app.text'],
db:['info.db.name','info.db.text'],
rep:['info.rep.name','info.rep.text'],
shard:['info.shard.name','info.shard.text'],
cache:['info.cache.name','info.cache.text'],
lb:['info.lb.name','info.lb.text'],
cdn:['info.cdn.name','info.cdn.text'],
q:['info.q.name','info.q.text'],
wk:['info.wk.name','info.wk.text'],
rl:['info.rl.name','info.rl.text'],
cb:['info.cb.name','info.cb.text'],
ex:['info.ex.name','info.ex.text'],
cp:['info.cp.name','info.cp.text'],
gz:['info.gz.name','info.gz.text'],
idx:['info.idx.name','info.idx.text']};
const kind=n=>n[0]=='a'?'app':/^r\d/.test(n)?'rep':/^s\d/.test(n)?'shard':n;
const CATS=[['cat.compute','#5fed83',['v','h','ex','lb']],['cat.data','#79c0ff',['db','cache','rep','cp','shard','si','sb','idx']],['cat.traffic','#f2cc60',['cdn','rl','cb','gz']],['cat.async','#ffa657',['q','wk']]];
// waves 10-12: new sources, new request types, new parts.
// EX = search, live, botnet, analytics as a fraction of base rps.
const EV={12:[[8,'a'],[20,'a']],13:[[9,'db'],[21,'a']]},EX=[[.2,0,0,.1],[.15,.25,0,.15],[.15,.2,.6,.15]],BLOCK=[0,.75,.9,.97];

Object.assign(U,{sb:['part.sb.name',13,[200,320],.4,0,0,'part.sb.desc'],hc:['part.hc.name',13,[100,180],.1,0,0,'part.hc.desc'],
si:['part.si.name',10,[150,260,420],.3,0,0,'part.si.desc'],
ws:['part.ws.name',11,[140,240,380],.25,0,0,'part.ws.desc'],
waf:['part.waf.name',12,[120,220,360],.2,0,0,'part.waf.desc']});
Object.assign(INFO,{sb:['info.sb.name','info.sb.text'],hc:['info.hc.name','info.hc.text'],
si:['info.si.name','info.si.text'],
ws:['info.ws.name','info.ws.text'],waf:['info.waf.name','info.waf.text'],
xapi:['info.xapi.name','info.xapi.text'],xmob:['info.xmob.name','info.xmob.text'],xbot:['info.xbot.name','info.xbot.text'],xana:['info.xana.name','info.xana.text']});
Object.assign(GROUP,{sb:['sb'],hc:['hc'],si:['si'],ws:['ws'],waf:['waf']});CATS[0][2].push('ws','hc');CATS[2][2].push('waf');
const refund=k=>Math.round(price(k,S.L[k]-1)/2),upg=n=>n[0]=='a'?'h':/^r\d/.test(n)?'rep':/^s\d/.test(n)?'shard':n;
const partName=k=>t(U[k][0]),partDesc=k=>t(U[k][6]),infoName=k=>t(INFO[k][0]),infoText=k=>t(INFO[k][1]);

export {newState,BLOCK,CATS,COL,EV,EX,GROUP,INFO,S,T,THEMES,TYPE,U,W,appN,cap,clock,dbcap,drain,infoName,infoText,kind,last,nsh,partDesc,partName,paused,price,refund,sel,selK,speed,theme,upg};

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
 const b=U[k][2];return i<b.length?b[i]:INF[k]?Math.round(b[b.length-1]*G**(i-b.length+1)):undefined;
};
