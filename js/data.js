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
// operational database engines: efficiency of reads / writes / sign-ins, lag factor,
// memory pressure and extra upkeep. wide uses the consistency selector (r/w quorums).
const ENG={
 sql:{r:1,w:1,a:1,lag:1,mem:0,up:0},
 doc:{r:.95,w:1.35,a:.9,lag:1.15,mem:.06,up:.05},
 wide:{r:.85,w:2,a:.72,lag:1.4,mem:.1,up:.08},
 kv:{r:1.55,w:.85,a:.95,lag:.8,mem:.2,up:.35}
};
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
// ---- endless era (waves 15+): a generated schedule instead of replaying the campaign ----
// Campaign waves are W[0..13]. From wave 15 on, waves are built from these themes, a smooth traffic
// curve (no more repeating the early waves), and a BOSS every BOSS_EVERY waves starting at wave BOSS_FROM.
const ENDLESS_FROM=14,BOSS_FROM=20,BOSS_EVERY=5,ENDLESS_BASE=380,ENDLESS_GROWTH=1.075;
// mix = read/write/sign-in/image/job (sums to 10), q = db query weight, ex = search/live/bot/analytics as a fraction of rps
const WAVE_THEMES=[
 {k:'rush',  mix:[6.2,1,.8,1.5,.5], q:1,   ex:[.15,.1,.1,.1]},
 {k:'storm', mix:[2.6,4.8,.8,1,.8], q:1.2, ex:[.1,.1,.1,.1]},
 {k:'login', mix:[3.4,1,4.2,.9,.5], q:1.1, ex:[.1,.1,.2,.1]},
 {k:'media', mix:[3,1,.5,5,.5],     q:1,   ex:[.1,.1,.1,.1]},
 {k:'batch', mix:[3,1.4,.5,1,4.1],  q:1.1, ex:[.1,.1,.1,.2]},
 {k:'search',mix:[5,1,1,2,1],       q:1.1, ex:[.5,.1,.1,.1]},
 {k:'live',  mix:[4.5,1.5,1.5,1.5,1],q:1,  ex:[.1,.6,.1,.1]},
 {k:'bots',  mix:[5,2,1,2,0],       q:1,   ex:[.1,.1,.5,.1]}];
// boss waves: each has 4 or 5 phases of PH_LEN s (phase 0 is the warm-up, every later phase opens with a question).
// 3 questions = easy/medium/hard, 4 questions = easy/medium/hard/brutal. ph.k multiplies traffic, and traffic is measured against the player's OWN
// ceiling (S.ceilPrev, see engine.js), so owning everything is never enough. fx are phase mechanics (see engine.js):
// stampede (cache dies), hotkey (one shard melts), sig (firewall blind), mimic (bots look human), rowlock (writes halve),
// dbdown, partkill (a random part dies 10 s), srvkill, api (partner API times out: connections double unless a breaker).
const BOSSES=[
 {k:'viral',mult:1.25,mix:[7.5,.8,.7,.5,.5],q:.9,ex:[.15,.1,.1,.1],ph:[{k:1,fx:[]},{k:1.2,fx:['stampede']},{k:1.3,fx:['stampede']},{k:1.45,fx:['stampede','hotkey']}]},
 {k:'ddos', mult:1.1, mix:[5,1,1,2,1],      q:1, ex:[.1,.1,1.1,.1],ph:[{k:.9,fx:[]},{k:1.1,fx:['sig']},{k:1.3,fx:['sig']},{k:1.4,fx:['sig','mimic']}]},
 {k:'sale', mult:1.25,mix:[3.2,2.8,3.2,.6,.2],  q:1.3,ex:[.1,.1,.1,.1],ph:[{k:1,fx:[]},{k:1.2,fx:['rowlock']},{k:1.3,fx:['rowlock']},{k:1.35,fx:['rowlock','dbdown']},{k:1.4,fx:['rowlock','dbdown']}]},
 {k:'chaos',mult:1.15,mix:[4,2,1.5,1.5,1],  q:1.1,ex:[.15,.2,.2,.1],ph:[{k:1.05,fx:['partkill']},{k:1.2,fx:['partkill']},{k:1.3,fx:['partkill']},{k:1.4,fx:['partkill','srvkill']}]},
 {k:'slash',mult:1.3, mix:[4,2,1,2,1],      q:1.2,ex:[.4,.4,.5,.2],ph:[{k:1.05,fx:[]},{k:1.2,fx:['api']},{k:1.3,fx:['api']},{k:1.4,fx:['api','sig']},{k:1.45,fx:['api','sig']}]}];
// boss attacks: the boss aims at one of your parts; tap it on the map within ATK_WIN real seconds (speed-independent).
// A new attack comes every ATK_GAP[0]..[1] real seconds after the last one is resolved.
const PH_LEN=12,ATK_WIN=3.2,ATK_GAP=[5,8];
// global boss pressure: multiplies every phase's traffic (tuned with test/headless.js)
const BOSS_K=1.2,BOSS_CEIL=1.2;
let S,sel='app',selK='app',speed=1,paused=true,clock=0,last=0,pendingBoss=false,bossNote='';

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
const can=k=>unlocked(k)&&!(S.mode==1&&k=='v')&&(k!='wk'||S.L.q>0)&&(k!='hc'||S.L.lb>0)&&S.money>=price(k,S.L[k]);
const CATS=[['cat.compute','#5fed83',['v','h','ex','lb']],['cat.data','#79c0ff',['db','cache','rep','cp','shard','si','sb','idx']],['cat.traffic','#f2cc60',['cdn','rl','cb','gz']],['cat.async','#ffa657',['q','wk']]];
// waves 10-12: new sources, new request types, new parts.
// EX = search, live, botnet, analytics as a fraction of base rps.
const EV={12:[[8,'a'],[20,'a']],13:[[9,'db'],[21,'a']]},EX=[[.2,0,0,.1],[.15,.25,0,.15],[.15,.2,.6,.15]],BLOCK=[0,.75,.9,.97];

Object.assign(U,{rg:['part.rg.name',15,[900],1.2,0,0,'part.rg.desc'],sb:['part.sb.name',13,[200,320],.4,0,0,'part.sb.desc'],hc:['part.hc.name',13,[100,180],.1,0,0,'part.hc.desc'],
si:['part.si.name',10,[150,260,420],.3,0,0,'part.si.desc'],
ws:['part.ws.name',11,[140,240,380],.25,0,0,'part.ws.desc'],
waf:['part.waf.name',12,[120,220,360],.2,0,0,'part.waf.desc']});
Object.assign(INFO,{rg:['info.rg.name','info.rg.text'],sb:['info.sb.name','info.sb.text'],hc:['info.hc.name','info.hc.text'],
si:['info.si.name','info.si.text'],
ws:['info.ws.name','info.ws.text'],waf:['info.waf.name','info.waf.text'],
xapi:['info.xapi.name','info.xapi.text'],xmob:['info.xmob.name','info.xmob.text'],xbot:['info.xbot.name','info.xbot.text'],xana:['info.xana.name','info.xana.text']});
Object.assign(GROUP,{rg:['rg'],sb:['sb'],hc:['hc'],si:['si'],ws:['ws'],waf:['waf']});CATS[0][2].push('ws','hc');CATS[2][2].push('waf','rg');
const ART={
sb(){cyl('#9be9a8',0);dot(22,-20,11,'#fff');text('⇄',22,-15,15,ink,'#fff')},
hc(){box(0,0,56,54,'#ff7b72',14);c.beginPath();[[-20,2],[-9,2],[-4,-13],[4,15],[9,2],[20,2]].forEach(p=>c.lineTo(...p));c.lineWidth=4;c.lineJoin=c.lineCap='round';c.strokeStyle='#fff';c.stroke()},
si(){box(8,2,40,48,'#d8b9ff',6);box(3,7,40,46,'#fff',6);c.save();c.translate(4,0);c.rotate(Math.PI/4);box(24,0,24,12,'#bc4c00',5);c.restore();dot(-9,-11,23,'#79c0ff');dot(-9,-11,16,'#f0f6fc');
 const x=-9+Math.sin(clock*2)*4;c.fillStyle=ink;for(const s of[-5,5]){c.beginPath();c.ellipse(x+s,-13,2.4,clock%3<.12?.6:3.5,0,0,7);c.fill()}c.beginPath();c.arc(x,-9,5,.4,Math.PI-.4);c.lineWidth=2;c.strokeStyle=ink;c.stroke()},
ws(){c.lineWidth=3;c.lineCap='round';c.strokeStyle='#5fed83';for(let i=0;i<2;i++){c.globalAlpha=(clock*2+i)%2<1?1:.3;for(const a of[0,Math.PI]){c.beginPath();c.arc(0,-30,9+i*8,a-.6,a+.6);c.stroke()}}c.globalAlpha=1;
 box(0,-18,5,20,'#8b949e',2);dot(0,-30,5,'#ff7b72');box(0,9,58,42,'#39c5cf',12);face(0,3,0);text('⇄',0,28,17,'#fff',ink)},
waf(){for(let i=-1;i<2;i++){const f=9+3*Math.sin(clock*8+i*2),x=i*19;poly('#ffa657',[x-9,-18],[x-5,-24-f/2],[x,-22-f],[x+3,-25-f/3],[x+9,-18])}
 box(0,6,62,50,'#e5534b',6);c.beginPath();for(let r=0;r<4;r++){const y=-19+r*12.5;if(r){c.moveTo(-31,y);c.lineTo(31,y)}for(const x of r%2?[-12,12]:[-22,0,22]){c.moveTo(x,y);c.lineTo(x,y+12.5)}}c.lineWidth=2;c.strokeStyle=ink;c.stroke();
 poly('#79c0ff',[-18,-8],[0,-14],[18,-8],[14,14],[0,27],[-14,14]);c.save();c.translate(0,3);c.scale(1.5,1.5);smile(0,0);c.restore()},
xapi(){box(0,0,58,52,'#f0f6fc',9);box(0,-18,58,16,'#8250df',7);['#ff7b72','#f2cc60','#5fed83'].forEach((f,i)=>dot(-20+i*9,-18,3,f));text('{ }',0,14,23,'#fff',ink)},
xmob(){box(0,-3,36,62,'#57606a',9);box(0,-5,28,46,'#0d1117',4);face(0,-7,0,.8);box(0,23,10,4,'#fff',2);dot(17,-30+Math.sin(clock*6)*2,8,'#ff7b72');text('!',17,-26,11,'#fff',ink)},
xbot(){const head=(x,y,s)=>{c.save();c.translate(x,y);c.scale(s,s);box(0,-18,4,9,'#8b949e',2);dot(0,-23,4,clock%1<.5?'#ff5c52':'#fff');box(0,0,36,30,'#8250df',8);box(0,0,28,22,'#0d1117',5);
 for(const d of[-1,1])poly('#ff5c52',[d*11,-8],[d*3,-3],[d*4,1],[d*10,-1]);c.beginPath();for(let i=0;i<7;i++)c.lineTo(-9+i*3,5+i%2*3);c.lineWidth=1.8;c.strokeStyle='#ff5c52';c.stroke();c.restore()};head(-17,-6,.72);head(18,-10,.65);head(1,10,1)},
 idx(){box(0,0,58,54,'#79c0ff',14);box(-4,-3,36,38,'#f0f6fc',7);c.strokeStyle=ink;c.lineWidth=2;for(let r=0;r<3;r++){c.beginPath();c.moveTo(-16,-15+r*10);c.lineTo(4,-15+r*10);c.stroke()}c.beginPath();c.arc(12,9,12,0,7);c.fillStyle='#f2cc60';c.fill();c.lineWidth=3;c.strokeStyle=ink;c.stroke();c.beginPath();c.moveTo(22,19);c.lineTo(30,27);c.lineWidth=6;c.lineCap='round';c.strokeStyle=ink;c.stroke()},
 dw(){box(0,0,58,54,'#d8b9ff',14);box(0,20,42,8,'#0d1117',3,2);[[-14,16,'#ff7b72'],[-1,26,'#f2cc60'],[12,36,'#79c0ff']].forEach(([x,h,f])=>box(x,16-h/2,10,h,f,3,2))},
 bk(){box(0,0,58,54,'#5fed83',14);c.beginPath();c.arc(0,0,19,0,7);c.fillStyle='#0d1117';c.fill();c.lineWidth=3;c.strokeStyle=ink;c.stroke();c.beginPath();c.moveTo(0,0);c.lineTo(0,-12);c.moveTo(0,0);c.lineTo(9,4);c.lineWidth=3.5;c.lineCap='round';c.strokeStyle='#5fed83';c.stroke();dot(21,-19,10,'#f2cc60');text('↺',21,-14,14,'#0b0f0c',ink)},
 xana(){box(0,0,58,52,'#f0f6fc',9);box(-20,-19,48,10,'#8250df',5);[[-14,16,'#ff7b72'],[-1,26,'#f2cc60'],[12,36,'#79c0ff']].forEach(([x,h,f])=>box(x,18-h/2,10,h,f,3,2))}};
ART.boss=()=>{server(2);poly('#f2cc60',[-22,-38],[-15,-54],[-7,-42],[0,-58],[7,-42],[15,-54],[22,-38])};
ART.rg=()=>{dot(0,2,26,'#79c0ff');c.lineWidth=2;c.strokeStyle=ink;c.beginPath();c.ellipse(0,2,11,26,0,0,7);c.stroke();c.beginPath();c.moveTo(-26,2);c.lineTo(26,2);c.moveTo(-23,-9);c.quadraticCurveTo(0,-4,23,-9);c.moveTo(-23,13);c.quadraticCurveTo(0,18,23,13);c.stroke();dot(14,-18,6,'#ff7b72');dot(-15,12,6,'#f2cc60')};
const refund=k=>Math.round(price(k,S.L[k]-1)/2),upg=n=>n[0]=='a'?'h':/^r\d/.test(n)?'rep':/^s\d/.test(n)?'shard':n;
const partName=k=>t(U[k][0]),partDesc=k=>t(U[k][6]),infoName=k=>t(INFO[k][0]),infoText=k=>t(INFO[k][1]);
