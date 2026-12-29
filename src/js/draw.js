import {$,cv,g} from './core.js';
import {_d,digits,lang,t} from './locale.js';
import {COL,S,T,breakerOpen,clock,paused,sel,speed,nsh} from './data.js';
import {B,MODS,hov,nodes,pick} from './sim.js';
import {cam} from './ui.js';
import {storyLevelDef} from './levels.js';
import {storyOn} from './story.js';
/* rendering: canvas sprites, map layout, main draw pass */
// replies travel back as comic speech bubbles with a status
function reply(x,y,code){const f=code>202?'#ff7b72':code?'#f2cc60':'#5fed83';c.beginPath();c.moveTo(x-4,y+4);c.lineTo(x-7,y+10);c.lineTo(x+2,y+5);c.fillStyle=f;c.fill();c.lineWidth=1.5;c.strokeStyle=ink;c.stroke();box(x,y,code?22:14,code?13:12,f,6,1.5);
 if(code)return text(code,x,y+3,9,ink,f);c.beginPath();c.moveTo(x-3.5,y);c.lineTo(x-1,y+2.5);c.lineTo(x+3.5,y-2.5);c.lineWidth=2;c.lineCap='round';c.strokeStyle=ink;c.stroke()}
let c=g,drag,view={s:1,x:0,y:0},shout='';const ink='#0b0f0c';
function box(x,y,w,h,f,r=8,lw=3){c.beginPath();c.roundRect(x-w/2,y-h/2,w,h,r);c.fillStyle=f;c.fill();c.lineWidth=lw;c.strokeStyle=ink;c.stroke()}
const dot=(x,y,r,f)=>box(x,y,r*2,r*2,f,r);
function text(s,x,y,n=12,f=T.fg,st=T.halo){s=digits(String(s));c.direction=/[\u0600-\u06ff]/.test(s)?'rtl':'ltr';c.font=lang=='fa'&&n>40?`${n}px Lz`:`600 ${n}px 'Mona Sans',Vz,system-ui`;c.textAlign='center';c.lineWidth=4;c.lineJoin='round';c.strokeStyle=st;c.strokeText(s,x,y);c.fillStyle=f;c.fillText(s,x,y)}
function face(x,y,u,k=1){c.save();c.translate(x,y);c.scale(k,k);box(0,0,30,22,'#0d1117',6);c.fillStyle=c.strokeStyle='#5fed83';const h=c==g&&clock%3<.12?2:7;c.fillRect(-9,-6,5,h);c.fillRect(4,-6,5,h);c.beginPath();c.arc(0,1,5,.4,Math.PI-.4);c.lineWidth=2;c.stroke();c.restore()}
function smile(x,y){const blink=c==g&&(clock+20+x*.07)%3.6<.12;c.save();c.translate(x,y);c.lineCap='round';
 c.globalAlpha=.75;c.fillStyle='#ff8a80';for(const s of[-1,1]){c.beginPath();c.arc(s*6.5,2.8,2,0,7);c.fill()}c.globalAlpha=1;
 c.fillStyle=c.strokeStyle=ink;for(const s of[-1,1]){c.beginPath();c.ellipse(s*3.8,-1.5,1.7,blink?.4:2.2,0,0,7);c.fill()}
 c.beginPath();c.arc(0,.5,4,.3,Math.PI-.3);c.lineWidth=1.8;c.stroke();c.restore()}
function poly(f,...p){c.beginPath();for(const q of p)c.lineTo(...q);c.closePath();c.fillStyle=f;c.fill();c.lineWidth=2.5;c.lineJoin='round';c.strokeStyle=ink;c.stroke()}
function server(u){const hot=u>1,glow=hot?'#ff7b72':u>.8?'#f2cc60':'#5fed83';
 box(-18,33,10,6,'#484f58',2);box(8,33,10,6,'#484f58',2);
 poly(hot?'#ffb1ac':'#f0f6fc',[-27,-30],[-15,-40],[29,-40],[17,-30]);
 poly(hot?'#a40e26':'#57606a',[17,-30],[29,-40],[29,22],[17,32]);
 poly(hot?'#ff7b72':'#b6c2cf',[-27,-30],[17,-30],[17,32],[-27,32]);
 for(let i=0;i<4;i++)poly(ink,[20,-20+i*9],[26,-25+i*9],[26,-23+i*9],[20,-18+i*9]);
 box(-5,-12,36,28,'#0d1117',5);c.fillStyle=glow;
 if(hot){text('× ×',-5,-9,17,glow,ink)}else{const h=c==g&&clock%3<.12?2:7;c.fillRect(-15,-19,6,h);c.fillRect(-1,-19,6,h)}
 c.beginPath();hot||u>.8?c.arc(-5,-1,5,Math.PI,0):c.arc(-5,-8,6,.4,Math.PI-.4);c.lineWidth=2.5;c.strokeStyle=glow;c.stroke();
 for(const y of[10,22]){box(-5,y,36,9,'#57606a',2);for(let i=0;i<3;i++){c.fillStyle=(clock*6+i+y|0)%3?glow:'#fff';c.fillRect(-19+i*6,y-2,3,4)}c.fillStyle=ink;c.fillRect(3,y-1,8,2)}
 }
function cyl(f,u){if(u>1)f='#ff7b72';c.lineWidth=2.5;c.strokeStyle=ink;
 const body=()=>{c.beginPath();c.moveTo(-28,-24);c.lineTo(-28,24);c.ellipse(0,24,28,10,0,Math.PI,0,true);c.lineTo(28,-24);c.closePath()};
 body();c.fillStyle=f;c.fill();c.save();body();c.clip();c.fillStyle='#0004';c.fillRect(12,-30,20,70);c.fillStyle='#fff6';c.fillRect(-22,-30,6,70);c.restore();body();c.stroke();
 for(const y of[7,19]){c.beginPath();c.ellipse(0,y,28,9,0,0,Math.PI);c.stroke();dot(17,y+2,2.5,(clock*4+y|0)%3?'#5fed83':'#fff')}
 c.beginPath();c.ellipse(0,-24,28,10,0,0,7);c.fillStyle=f;c.fill();c.fillStyle='#fff8';c.fill();c.stroke();
 c.beginPath();c.ellipse(0,-24,17,5,0,0,7);c.stroke();
 const glow=u>1?'#ff7b72':u>.8?'#f2cc60':'#5fed83';box(0,-1,36,26,'#0d1117',5);
 if(u>1)text('× ×',0,1,17,glow,ink);else{c.fillStyle=glow;const h=clock%3<.12?2:7;c.fillRect(-10,-8,6,h);c.fillRect(4,-8,6,h)}
 c.beginPath();u>.8?c.arc(0,9,5,Math.PI,0):c.arc(0,2,6,.4,Math.PI-.4);c.lineWidth=2.5;c.strokeStyle=glow;c.stroke()}
function art(k,u=0){const badge=s=>{dot(22,-20,11,'#fff');text(s,22,-15,15,'#fff',ink)};
 if(ART[k])ART[k]();else if(k=='users')for(const[x,y,f,s]of[[-17,0,'#ff7b72','#ffd8b5'],[17,0,'#a2daff','#e8b48a'],[0,10,'#d8b9ff','#f6c99a']]){box(x,y+14,22,22,f,9);dot(x,y-4,11,s);smile(x,y-4)}
 else if(/^(a\d|v|h)/.test(k)){server(u);if(k=='v')mark('up');if(k=='h')mark('plus')}
 else if(/^(db|r|s)/.test(k)&&k!='rl'){cyl(k=='rep'||k[0]=='r'?'#cdeaff':k[0]=='s'?'#d8b9ff':'#79c0ff',u);if(c!=g)k=='db'?mark('up'):k=='rep'||k=='shard'?mark('plus'):0}
 else if(k=='cb'){const o=c==g&&breakerOpen(),e=o?'#ff7b72':'#5fed83';box(0,2,54,48,'#f0f6fc',10);dot(0,-14,4.5,e);
  // a plain circuit switch in the wire: closed, the blade joins the two
  // terminals and requests pass; open (tripped), the blade swings up and
  // the gap is visible — requests bounce back from here.
  c.lineCap='round';c.beginPath();c.moveTo(-17,4);c.lineTo(o?1:17,o?-10:4);
  c.lineWidth=7;c.strokeStyle=ink;c.stroke();c.lineWidth=3.5;c.strokeStyle=e;c.stroke();
  dot(-17,4,5,ink);dot(17,4,5,ink);if(o)dot(1,-10,4,e)}
 else if(k=='cp'){box(0,0,56,54,'#79c0ff',14);poly('#fff',[-18,-17],[18,-17],[6,4],[6,19],[-6,19],[-6,4])}
 else if(k=='gz'){box(0,0,56,54,'#d8b9ff',14);text('›|‹',0,9,26,'#fff',ink)}
 else if(k=='ex'){box(0,0,56,54,'#5fed83',14);c.lineCap=c.lineJoin='round';for(const[w,col]of[[8,ink],[4,'#fff']])for(const y of[-8,8]){c.beginPath();c.moveTo(-13,y+6);c.lineTo(0,y-7);c.lineTo(13,y+6);c.lineWidth=w;c.strokeStyle=col;c.stroke()}}
 else if(k=='cache'){box(0,0,56,54,S.flash>clock?'#fff':'#f2cc60',14);c.beginPath();[[5,-22],[-14,4],[-2,4],[-6,22],[15,-5],[3,-5]].forEach(p=>c.lineTo(...p));c.closePath();c.fillStyle='#fff';c.fill();c.stroke()}
 else if(k=='lb'){c.save();c.rotate(Math.PI/4);box(0,0,46,46,'#d8b9ff');c.restore();text('⇶',0,9,28,'#fff',ink)}
 else if(k=='cdn'){dot(-20,7,17,'#a2daff');dot(20,7,17,'#a2daff');dot(0,-6,25,'#a2daff');face(0,-4,0)}
 else if(k=='q'){box(0,12,72,18,'#8b949e',9);for(let i=-1;i<2;i++){dot(i*24,12,5,'#fff');box(i*21,-7+Math.sin(clock*4+i)*2,18,18,'#ffa657',4)}}
 else if(k=='wk'){box(0,14,32,28,'#5fed83');box(0,-11,40,28,'#fff',9);face(0,-14,0);box(0,-28,30,10,'#f2cc60',5)}
 else{box(-24,4,12,52,'#8b949e',4);for(let i=0;i<4;i++)box(-10+i*12,-10,12,14,i%2?'#fff':'#ff7b72',2);dot(-24,-24,6,'#ff7b72')}}
function icon(el,k){c=el.getContext('2d');c.clearRect(0,0,80,80);c.save();c.translate(40,46);art(k);c.restore();c=g}
const group=k=>k[0]=='a'?'app':/^(db|s\d|r\d)/.test(k)?'db':k=='wk'?'q':k;
function node(k,x,y){if(MODS[k]){g.save();g.translate(x,y);g.scale(.55,.55);art(k);g.restore();text(t({cp:'status.connpool',ex:'status.autoscaler',gz:'status.compression',hc:'status.health',rg:'status.region'}[k]),x,y+29,11,sel==k?T.ok:T.fg);return}const m=S.m,age=clock-(S.pop[k]??=clock),z=age<.5?.3+age*1.4+Math.sin(age*9)*.15:1;
 const dead=k=='db'?S.dbDown:/^a\d/.test(k)&&(S.m.down?.includes(+k.slice(1))||k=='a'+S.down?.i),u=dead?2:/^a\d/.test(k)?(m.loads?.[+k.slice(1)]||0)/(m.c||50):k=='db'?m.udb||0:/^r\d/.test(k)?Math.min(1.5,(m.lag||0)/2):/^s\d/.test(k)?Math.min(1.5,(m.udb||0)/Math.max(.5,m.skew??1)):k=='si'?m.us||0:k=='ws'?m.uw||0:k=='lb'?m.lb||0:k=='cache'?Math.min(1,(m.warm||0)/2.5):k=='ex'?Math.min(1.5,(m.ex||0)/Math.max(1e-6,Math.min(1,S.L.ex*.2))):null;
 g.save();g.translate(x,y);g.beginPath();g.ellipse(0,32,46,13,0,0,7);g.fillStyle=u>1?T.padHot:T.pad;g.fill();g.lineWidth=sel==group(k)?3:2;g.strokeStyle=sel==group(k)?T.ok:T.pipe;g.stroke();
 g.translate(u>1?Math.sin(clock*40)*2:0,Math.sin(clock*2.5+x)*2);g.scale(z,z);art(k,u||0);g.restore();
 if(u>1)for(let i=0;i<3;i++){const t=(clock+i/3)%1;g.globalAlpha=1-t;dot(x+i*14-14,y-42-t*24,4+t*5,'#c9d1d9');g.globalAlpha=1}
 if(age<.8&&clock>1)text(t('status.pop'),x+34,y-36-age*14,20,T.warn);
 const name=/^a\d/.test(k)?t('status.server',(+k.slice(1)+1))+' · '+t('size.'+Math.min(S.L.v,5)):/^r\d/.test(k)?t('status.replica')+' '+(+k.slice(1)+1):/^s\d/.test(k)?t('status.shard')+' '+(+k.slice(1)+1)+'/'+nsh():{users:t('status.users'),db:t('status.database'),cache:t('status.cache',S.L.cache),lb:t('status.balancer'),cdn:t('status.cdn'),q:t('status.queue',S.queue|0),wk:t('status.workers',S.L.wk+1),rl:t('status.limiter'),cb:t(breakerOpen()?'status.breakerOpen':'status.breakerClosed'),ex:t('status.autoscaler'),cp:t('status.connpool'),gz:t('status.compression'),si:t('status.searchIndex'),ws:t('status.wsGateway'),waf:t('status.firewall'),xapi:t('status.partnerApi'),xmob:t('status.mobileApp'),xbot:t('status.botnet'),sb:t('status.standby'),idx:t('status.index')}[k]||k;
 text(dead?t('status.crashed'):u>1?t('status.overloaded'):name,x,y+54,12,u>1?T.bad:T.fg);
 if(u!=null){box(x,y+64,60,8,'#353d37',4);g.fillStyle=u>1?'#ff7b72':u>.8?'#f2cc60':'#5fed83';g.fillRect(x-28,y+62,56*Math.min(1,u),4)}}

// servers share one inbound (CL) and one outbound (CR) trunk, so lines don't multiply
function edges(N){const e=[],link=(a,b,k=0)=>e.push([a,b,k]),A=Object.keys(N).filter(k=>/^a\d/.test(k));let src=['users'];
 if(N.cdn){link('users','cdn');src.push('cdn')}for(const m of['rl','lb'])if(N[m]){src.forEach(x=>link(x,m));src=[m]}
 src.forEach(x=>link(x,'CL'));A.forEach(a=>{link('CL',a);link(a,'CR')});
 if(N.cb){link('CR','cb');link('cb','db')}else link('CR','db');
 if(N.cache){link('CR','cache',1);link('cache',N.cb?'cb':'db',1)}if(N.q){link('CR','q',2);link('q','wk',2);link('wk',N.cb?'cb':'db',2)}if(N.si){link('CR','si',1);link('db','si',3)}
 const first=N.rl?'rl':N.lb?'lb':'CL';if(N.waf)link('waf',first);for(const s of['xapi','xbot'])if(N[s])link(s,N.waf?'waf':first);if(N.xmob)link('xmob',N.ws?'ws':first);if(N.ws)link('ws','CL');
 for(const k in N)if(/^[rs]\d/.test(k))link('db',k,3);if(N.sb)link('db','sb',3);if(N.idx)link('db','idx',3);return e}
// right-angle wires: turn in the gaps between columns, go around parts that are in the way
function route(a,b,obs,ja,jb){const dx=b[0]-a[0],d=Math.sign(dx),half=Math.min(84,Math.abs(dx)/2);
 if(Math.abs(dx)<60){const clear=!obs.some(n=>n!=a&&n!=b&&Math.abs(n[0]-a[0])<40&&n[1]>Math.min(a[1],b[1])&&n[1]<Math.max(a[1],b[1]));
  if(clear)return[a,b];const x=Math.max(a[0],b[0])+58;return[a,[x,a[1]],[x,b[1]],b]}
 const xs=ja?a[0]:a[0]+d*half,xt=jb?b[0]:b[0]-d*half,free=p=>!p.some((q,i)=>{const r=p[i+1];return r&&q[1]==r[1]&&obs.some(n=>n!=a&&n!=b&&n[0]>Math.min(q[0],r[0])-30&&n[0]<Math.max(q[0],r[0])+30&&q[1]>n[1]-44&&q[1]<n[1]+68)});
 for(const x of ja?[xs,xt]:[xt,xs]){const p=[a,[x,a[1]],[x,b[1]],b];if(free(p))return p}
 const ys=obs.map(n=>n[1]),m=(a[1]+b[1])/2,up=Math.min(...ys)-68,dn=Math.max(...ys)+90,y=m-up<dn-m?up:dn;
 return[a,[xs,a[1]],[xs,y],[xt,y],[xt,b[1]],b]}
const dist=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
// how far each drawing reaches sideways from its centre, so arrow tips touch it
const reach=(k,r)=>k=='rl'?(r?-18:30):/^a\d/.test(k)?(r?29:27):{cdn:36,lb:29,q:30,wk:20,xmob:18,waf:31,xbot:30}[k]??28;
function along(p,t){const l=p.slice(1).map((q,i)=>dist(p[i],q));let d=t*l.reduce((a,b)=>a+b,0),i=0;while(i<l.length-1&&d>l[i])d-=l[i++];const f=l[i]?d/l[i]:0;return[0,1].map(j=>p[i][j]+(p[i+1][j]-p[i][j])*f)}
function draw(dt){const r=cv.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2),w=r.width,h=r.height;if(cv.width!=(w*d|0)||cv.height!=(h*d|0)){cv.width=w*d;cv.height=h*d}
 g.setTransform(d,0,0,d,0,0);g.fillStyle=T.bg;g.fillRect(0,0,w,h);const N=nodes(),free=w-(sel&&w>560?$('side').offsetWidth+20:0),pad=h<360?16:44,s=Math.min(1.95,free/(B.w+20),(h-pad)/(B.h+20))*cam.z;
 view={s,x:free/2+cam.x-B.w/2*s,y:(h+pad)/2+cam.y-B.cy*s,cx:B.w/2,cy:B.cy};
 const gs=32*s;g.fillStyle=T.grid;for(let x=(view.x%gs+gs)%gs;x<w;x+=gs)g.fillRect(x,0,1,h);for(let y=(view.y%gs+gs)%gs;y<h;y+=gs)g.fillRect(0,y,w,1);
 g.globalAlpha=.5;for(let x=(view.x%gs+gs)%gs;x<w;x+=gs)for(let y=(view.y%gs+gs)%gs;y<h;y+=gs){g.beginPath();g.arc(x,y,1.6,0,7);g.fill()}g.globalAlpha=1;
 g.translate(view.x,view.y);g.scale(s,s);
 // the scene is one comic panel: ink frame + hard offset shadow around the map
 {const xs=Object.values(N).map(p=>p[0]),ys=Object.values(N).map(p=>p[1]),x0=Math.min(...xs)-82,y0=Math.min(...ys)-72,x1=Math.max(...xs)+82,y1=Math.max(...ys)+90;
  g.save();g.shadowColor=ink;g.shadowOffsetX=6;g.shadowOffsetY=8;g.fillStyle=T.pipeIn;
  g.beginPath();g.roundRect(x0,y0,x1-x0,y1-y0,18);g.fill();g.restore();
  g.save();g.beginPath();g.roundRect(x0,y0,x1-x0,y1-y0,18);g.clip();g.fillStyle=T.grid;
  for(let x=Math.ceil(x0/32)*32;x<x1;x+=32)g.fillRect(x,y0,1,y1-y0);
  for(let y=Math.ceil(y0/32)*32;y<y1;y+=32)g.fillRect(x0,y,x1-x0,1);g.restore();
  g.strokeStyle=T.pipe;g.lineWidth=3;g.beginPath();g.roundRect(x0,y0,x1-x0,y1-y0,18);g.stroke()}
 const A=Object.keys(N).filter(k=>/^a\d/.test(k)).map(k=>N[k]),xs=A.map(p=>p[0]),my=A.reduce((a,p)=>a+p[1],0)/A.length,Q={...N,CL:[Math.min(...xs)-64,my],CR:[Math.max(...xs)+64,my]},E=edges(N);
 let f=hov||(sel?pick:null);if(!N[f]||MODS[f])f=null;
 const isA=n=>/^a\d/.test(n),port=n=>n=='CL'||n=='CR',F0=E.filter(e=>e[0]==f||e[1]==f).flat(),via1=(p,o)=>port(p)&&F0.includes(p)&&(isA(f)?!isA(o):isA(o)),hot=([a,b])=>!f||a==f||b==f||via1(a,b)||via1(b,a),near=new Set([f,...E.filter(hot).flat()]);
 const obs=Object.keys(N).filter(k=>!MODS[k]&&!isA(k)).map(k=>N[k]),wire=(i,j)=>route(Q[i],Q[j],obs,i[0]=='C',j[0]=='C');
 drawWires(E,hot,wire,f,Q,A);
 drawParticles(dt,Q,wire,hot);
 drawNodes(N,f,near)}
function drawWires(E,hot,wire,f,Q,A){
 g.lineCap=g.lineJoin='round';
 for(const pass of[false,true])for(const[a,b,k]of[...E].sort((x,y)=>y[2]-x[2])){if(hot([a,b])!=pass)continue;const p=[...wire(a,b)],n=p.length,on=f&&pass;let tip;
  if(a[0]!='C'){const[x,y]=p[0],l=p[1][0]-x,d=Math.sign(l);p[0]=[x+d*Math.min(reach(a,d>0)-2,Math.abs(l)),y]}
  if(b[0]!='C'){const[x,y]=p[n-1],l=x-p[n-2][0],d=Math.sign(l),t=reach(b,d<0)+1.5;if(Math.abs(l)>t+8){tip=[x-d*t,y,d];p[n-1]=[x-d*(t+6),y]}}
  // a dead server's wire, and the breaker->database wire while the breaker
  // is open, both read as a broken connection: red and dashed
  const off=(S.m.down||[]).some(i=>a=='a'+i||b=='a'+i)||(a=='cb'&&b=='db'&&breakerOpen());g.setLineDash(off?[5,6]:[]);g.globalAlpha=pass?1:.25;g.strokeStyle=g.fillStyle=off?T.bad:on?T.kind[k]:T.wire[k];g.lineWidth=on?3:2;g.beginPath();g.moveTo(...p[0]);
  for(let i=1;i<n-1;i++)g.arcTo(...p[i],...p[i+1],Math.min(12,dist(p[i-1],p[i])/2,dist(p[i],p[i+1])/2));g.lineTo(...p[n-1]);g.stroke();
  if(tip){const[x,y,d]=tip;g.beginPath();g.moveTo(x,y);g.lineTo(x-d*8,y-5);g.lineTo(x-d*8,y+5);g.fill()}}
 g.setLineDash([]);g.globalAlpha=1;if(A.length>1)for(const q of[Q.CL,Q.CR]){g.beginPath();g.arc(...q,4,0,7);g.fillStyle=T.wire[0];g.fill()}
}
function drawParticles(dt,Q,wire,hot){
 S.P=S.P.filter(p=>{if(!paused)p.s+=dt*speed*(p.sp||3);const i=p.s|0,end=p.bg?p.turn:2*p.turn;
  if(p.s<end){const back=i>=p.turn,j=back?end-1-i:i,a=Q[p.path[j]],b=Q[p.path[j+1]];if(!a||!b)return false;if(p.path[j]=='cache')S.flash=clock+.15;[p.x,p.y]=along(wire(p.path[j],p.path[j+1]),back?1-(p.s-i):p.s-i);g.globalAlpha=hot([p.path[j],p.path[j+1]])?1:.12;
   if(back)reply(p.x,p.y+8,p.code);else{box(p.x,p.y,14,12,COL[p.t],4,1.5);c.fillStyle='#0d1117';c.fillRect(p.x-5,p.y-3.5,10,7);c.fillStyle=p.t==7?'#ff5c52':'#5fed83';c.fillRect(p.x-3,p.y-2,2,3);c.fillRect(p.x+1,p.y-2,2,3)}g.globalAlpha=1;return true}
  p.die+=dt;if(!p.bg)text(p.code>202?'✖':'✓',p.x,p.y-14-p.die*30,14,p.code>202?T.bad:T.ok);return p.die<.4});
}
function drawNodes(N,f,near){
 for(const k in N){node(k,...N[k]);if(f&&!near.has(k)&&!MODS[k]){const[x,y]=N[k];g.globalAlpha=.75;g.fillStyle=T.bg;g.beginPath();g.roundRect(x-50,y-46,100,118,16);g.fill();g.globalAlpha=1}}defendDraw(N)}
// green round badge in the corner of "bigger" / "add one more" cards
const mark=kind=>{dot(22,-20,12,'#3fb950');c.save();c.translate(22,-20);c.lineJoin=c.lineCap='round';
 if(kind=='up'){c.beginPath();[[0,-8],[8,0],[3.2,0],[3.2,8],[-3.2,8],[-3.2,0],[-8,0]].forEach(p=>c.lineTo(...p));c.closePath();c.fillStyle='#fff';c.fill();c.lineWidth=1.6;c.strokeStyle=ink;c.stroke()}
 else{for(const[w,col]of[[8,ink],[4.4,'#fff']]){c.beginPath();c.moveTo(-6,0);c.lineTo(6,0);c.moveTo(0,-6);c.lineTo(0,6);c.lineWidth=w;c.strokeStyle=col;c.stroke()}}
 c.restore()};
// comic wave banner (DOM, animated by css): "Wave 3" slams in, holds, pops out
const wnum=n=>lang=='fa'?_d(''+n):''+n;
function flash(html,bad){const e=$('wb');if(e)e.innerHTML=`<div class="wbx${bad?' bad':''}">${html}</div>`}
function waveBanner(n=S.wave+1,tries=0){if(storyOn&&storyLevelDef().waves<2&&!S.m?.boss)return;const o=$('over');if(o&&o.style.display=='grid'&&tries<240)return void setTimeout(()=>waveBanner(n,tries+1),250);
 flash(`<span class="wb-t"><span dir="auto">${t('ui.wave')} <em>${wnum(n)}</em>!</span></span>`)}
function crashBanner(txt){flash(`<span class="wb-t">${txt}</span>`,1)}
function bossBanner(name,tries=0){const o=$('over');if(o&&o.style.display=='grid'&&tries<240)return void setTimeout(()=>bossBanner(name,tries+1),250);
 flash(`<span class="wb-t"><span dir="auto">${name}</span></span>`,1)}
// boss attack marker: a shrinking red ring around the targeted part, plus result pops
let defPops=[];
function defPop(k,ok){defPops.push({k,ok,t0:clock})}
function defendDraw(N){const a=S.atk;
 if(a&&N[a.k]&&!paused){const[x,y]=N[a.k],f=Math.max(0,Math.min(1,a.left/a.win)),pu=1+.05*Math.sin(clock*16),R=60*pu;
  g.save();g.translate(x,y+8);g.lineCap='round';
  g.globalAlpha=.18;g.fillStyle='#ff7b72';g.beginPath();g.arc(0,0,R,0,7);g.fill();
  g.globalAlpha=1;g.strokeStyle=T.bg;g.lineWidth=11;g.beginPath();g.arc(0,0,R,0,7);g.stroke();
  g.strokeStyle='#ff7b72';g.lineWidth=7;g.beginPath();g.arc(0,0,R,-Math.PI/2,-Math.PI/2+Math.PI*2*f);g.stroke();
  for(let i=0;i<4;i++){g.rotate(Math.PI/2);g.beginPath();g.moveTo(R+6,0);g.lineTo(R+18,0);g.stroke()}
  g.restore();text(t('defend.tap'),x,y-R-6,15,'#ff7b72')}
 defPops=defPops.filter(q=>clock-q.t0<.9);
 for(const q of defPops){const p=N[q.k];if(!p)continue;const age=clock-q.t0;g.globalAlpha=1-age/.9;
  if(q.ok){g.strokeStyle='#5fed83';g.lineWidth=5;g.beginPath();g.arc(p[0],p[1]+8,40+age*70,0,7);g.stroke()}
  text(q.ok?'✓':'✖',p[0],p[1]-44-age*40,30,q.ok?'#5fed83':'#ff7b72');g.globalAlpha=1}}

export {along,art,bossBanner,box,c,crashBanner,cyl,defPop,dist,dot,drag,draw,edges,face,flash,group,icon,ink,mark,node,poly,reach,reply,route,server,shout,smile,text,view,waveBanner,wnum,ART};

// cross-module writes go through setters (imported bindings are read-only)
export function setShout(v){return shout=v}
export function setDrag(v){return drag=v}
export function setView(v){return view=v}
export function setC(v){return c=v}

// procedural part art (drawn with the primitives above)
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
 boss(){server(2);poly('#f2cc60',[-22,-38],[-15,-54],[-7,-42],[0,-58],[7,-42],[15,-54],[22,-38])},
 rg(){dot(0,2,26,'#79c0ff');c.lineWidth=2;c.strokeStyle=ink;c.beginPath();c.ellipse(0,2,11,26,0,0,7);c.stroke();c.beginPath();c.moveTo(-26,2);c.lineTo(26,2);c.moveTo(-23,-9);c.quadraticCurveTo(0,-4,23,-9);c.moveTo(-23,13);c.quadraticCurveTo(0,18,23,13);c.stroke();dot(14,-18,6,'#ff7b72');dot(-15,12,6,'#f2cc60');mark('plus')},
 xana(){box(0,0,58,52,'#f0f6fc',9);box(-20,-19,48,10,'#8250df',5);[[-14,16,'#ff7b72'],[-1,26,'#f2cc60'],[12,36,'#79c0ff']].forEach(([x,h,f])=>box(x,18-h/2,10,h,f,3,2))}};
