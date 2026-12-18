/* static game data: themes, waves, parts, groups, info texts, art */
const THEMES={dark:{bg:'#000',grid:'#191f1b',pipe:'#353d37',wire:['#3f6a4e','#7a6a36','#80533a','#41628a'],pipeIn:'#0f1511',pad:'#16231b',padHot:'#5a1e1e',fg:'#fff',halo:'#0b0f0c',ok:'#5fed83',bad:'#ff7b72',warn:'#f2cc60',kind:['#2ea04f','#f2cc60','#ffa657','#79c0ff']},
 light:{bg:'#f6f8fa',grid:'#e1e6eb',pipe:'#c9d1d9',wire:['#8fbf9d','#d9bd6c','#dfa47e','#8ab2e4'],pipeIn:'#fff',pad:'#dde8df',padHot:'#ffd7d5',fg:'#1f2328',halo:'#fff',ok:'#1a7f37',bad:'#cf222e',warn:'#bf8700',kind:['#1a7f37','#bf8700','#bc4c00','#0969da']}};
let theme=document.documentElement.dataset.theme=='light'?'light':'dark',T=THEMES[theme];

const W=[["Hello, world",20,[7,1,1,1,0],1,"Requests hit your one server, which asks the database. Keep both below 100%."],
["Word spreads",45,[6,1.5,1,1.5,0],1,"Traffic is climbing. A bigger server helps, and adding more of them helps longer (you'll want a load balancer)."],
["Front page spike",50,[6,1.5,1,1.5,0],1,"Sudden bursts. A rate limiter rejects some users so the rest survive instead of everyone timing out."],
["Everybody reads",100,[7.5,.5,1,1,0],1,"Repeated reads are hammering the database. Try a cache or read replicas."],
["Write storm",100,[3,4.5,.5,2,0],1,"Writes invalidate cache entries and replicas can't absorb them. Upgrade the primary. A CDN can take images off your servers."],
["Heavy queries",110,[6,1.5,1,1.5,0],2,"Each query now costs twice as much. Avoid running it at all, or make the database bigger."],
["Background jobs",130,[4,1.5,.5,1,3],1,"Emails and video encodes block your servers. A queue lets workers do them later."],
["High concurrency",220,[5,2,1,2,.5],1,"Lots at once. One primary database may not be enough: sharding splits the data, with extra latency and cost."],
["Distributed everything",300,[4,2,1,2,1],1.2,"Every pressure together. Spend where the red is."]];
// id: name, unlock wave, costs, upkeep per level, x, y, effect and trade-off
const U={v:["Bigger server",1,[40,80,160,320],.3,0,0,"More throughput per server. There is no limit: every level keeps adding capacity, and costs more."],
h:["Extra server",2,[90,140,210,300],.5,0,0,"Adds capacity in parallel. Without a load balancer, the first server still takes 70%."],
lb:["Load balancer",2,[70],.3,255,220,"Splits traffic evenly across servers."],
cache:["Cache",3,[90,150,240],.35,520,85,"Serves repeat reads from memory. Writes lower the hit rate and data can be stale."],
db:["Bigger database",1,[80,160,280],.6,690,210,"More reads and writes per second on each database node. No limit on levels."],
rep:["Read replica",4,[120,190],.8,0,0,"Shares reads, not writes. Replicas lag, so some reads are stale."],
shard:["Shard",8,[280,450],1.4,0,0,"Splits data over 2, then 4 nodes. Scales writes, adds latency."],
cdn:["CDN",5,[130],.5,200,70,"Serves 90% of images at the edge, close to users."],
q:["Message queue",7,[120],.4,520,365,"Jobs wait in line instead of blocking requests. They finish later."],
wk:["Queue worker",7,[60,90,130],.4,665,365,"Drains the queue faster, which also loads the database sooner. No limit on levels."],
rl:["Rate limiter",3,[50],.1,135,320,"Rejects excess traffic before servers thrash. Rejected users still hurt a little."],
cb:["Circuit breaker",6,[110],.2,550,220,"Fails fast when the database is overloaded, so requests are turned away instead of piling up and failing slowly."],
ex:["Auto-scaler",4,[90,150,240],.4,320,70,"Adds capacity to each server while it is busy. Every level gives up to 20% more."],
cp:["Connection pool",6,[100,170],.3,775,300,"Lets the database reuse connections instead of opening new ones. Each level gives it 15% more capacity."],
gz:["Compression",9,[150],.3,320,390,"Shrinks images before they leave the servers, so each one costs the servers 40% less work."]};
const GROUP={app:['v','h'],db:['db','rep','shard'],q:['q','wk'],lb:['lb'],cache:['cache'],cdn:['cdn'],rl:['rl'],cb:['cb'],ex:['ex'],cp:['cp'],gz:['gz']};
const COL=['#0969da','#bf3989','#d4a72c','#8250df','#bc4c00','#39c5cf','#2ea04f','#d1242f'],TYPE=['Read','Write','Sign-in','Image','Job','Search','Live','Bot'];
let S,sel='app',selK='app',speed=1,paused=true,clock=0,last=0;

// what each part does, in plain words (shown when you click it on the map)
const INFO={users:['Users','Your visitors. They send requests: reading pages, saving data, signing in, loading images and starting jobs.'],
app:['Server','Runs your app and answers every request. If a server gets too busy it overloads and requests fail.'],
db:['Database','Stores all your data. Servers ask it to read and save things. When it is too busy, everything slows down.'],
rep:['Read replica','A copy of the database that only answers reads, so the main database has less to do.'],
shard:['Shard','Splits your data across several databases, so writes get shared too.'],
cache:['Cache','Remembers popular answers in fast memory, so the database is not asked the same thing again and again.'],
lb:['Load balancer','Like a traffic cop. It spreads requests evenly across your servers.'],
cdn:['CDN','Keeps images close to your users, so they load fast and your servers do not have to send them.'],
q:['Queue','A waiting line for slow jobs, like emails. Servers drop a job in the line and move on.'],
wk:['Workers','Take jobs out of the queue and do them in the background.'],
rl:['Rate limiter','Turns away extra requests when traffic is too high, so everyone else still gets served.'],
cb:['Circuit breaker','Like a fuse. When the database is overloaded it turns requests away right away, instead of letting them pile up and fail slowly.'],
ex:['Auto-scaler','Starts extra capacity on each server when traffic spikes, so you do not have to buy it all in advance.'],
cp:['Connection pool','Keeps a set of database connections open and shares them, so the database wastes less time on setup and can answer more requests.'],
gz:['Compression','Makes images smaller before they are sent, so your servers spend less effort on every image request.']};
const kind=n=>n[0]=='a'?'app':/^r\d/.test(n)?'rep':/^s\d/.test(n)?'shard':n;
const can=k=>unlocked(k)&&!(S.mode==1&&k=='v')&&(k!='wk'||S.L.q>0)&&(k!='hc'||S.L.lb>0)&&S.money>=price(k,S.L[k]);
const CATS=[['Compute','#5fed83',['v','h','ex','lb']],['Data','#79c0ff',['db','cache','rep','cp','shard']],['Traffic','#f2cc60',['cdn','rl','cb','gz']],['Async','#ffa657',['q','wk']]];
// waves 10-12: new sources, new request types, new parts
const EV={12:[[8,'a'],[20,'a']],13:[[9,'db'],[21,'a']]},EX=[[.25,0,0],[.15,.3,0],[.15,.2,.7]],BLOCK=[0,.75,.9,.97];

Object.assign(U,{sb:['Standby database',13,[200,320],.8,0,0,'Stays in sync and takes over if the database crashes: in 4 seconds, or 1.5 at level 2.'],hc:['Health check',13,[100,180],.2,0,0,'Needs a load balancer. Stops sending traffic to a crashed server after 3 seconds, or 1 at level 2.'],
si:['Search index',10,[150,260,420],.6,0,0,'Answers searches from its own index. Each level handles more.'],
ws:['WebSocket gateway',11,[140,240,380],.5,0,0,'Holds live connections cheaply. Each level holds more.'],
waf:['Firewall',12,[120,220,360],.4,0,0,'Blocks bots with a 403: 75%, 90%, then 97%.']});
Object.assign(INFO,{sb:['Standby database','A spare copy of the database. It answers nothing until the main one crashes, then takes its place.'],hc:['Health check','Servers can now crash! This keeps asking each one if it is alive and takes dead ones out of rotation.'],
si:['Search index','A special index for searching, so the database does not scan everything.'],
ws:['WebSocket gateway','Keeps open connections so your servers do not have to.'],waf:['Firewall','A gatekeeper that stops suspicious traffic before it reaches your servers.'],
xapi:['Partner API','Another company’s software that sends you lots of searches.'],xmob:['Mobile app','Your phone app. It keeps live connections open for chat and alerts.'],xbot:['Botnet','Fake traffic. It pays nothing and eats your capacity.']});
Object.assign(GROUP,{sb:['sb'],hc:['hc'],si:['si'],ws:['ws'],waf:['waf']});CATS[0][2].push('ws','hc');CATS[1][2].push('si','sb');CATS[2][2].push('waf');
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
 for(const d of[-1,1])poly('#ff5c52',[d*11,-8],[d*3,-3],[d*4,1],[d*10,-1]);c.beginPath();for(let i=0;i<7;i++)c.lineTo(-9+i*3,5+i%2*3);c.lineWidth=1.8;c.strokeStyle='#ff5c52';c.stroke();c.restore()};head(-17,-6,.72);head(18,-10,.65);head(1,10,1)}};
const refund=k=>Math.round(price(k,S.L[k]-1)/2),upg=n=>n[0]=='a'?'h':/^r\d/.test(n)?'rep':/^s\d/.test(n)?'shard':n;
