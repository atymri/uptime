/* simulation: reset, waves, traffic model, map nodes, request spawning */
function reset(mode){am=null;S={mode,wave:0,t:0,money:90,hp:100,served:0,queue:0,L:Object.fromEntries(Object.keys(U).map(k=>[k,0])),P:[],pop:{},m:{},spawn:0};sel='app';selK='app';paused=false;shout='';$('over').style.display='none';$('pause').textContent='Pause';brief();panel()}
function wave(){const n=S.wave,w=W[n%W.length],k=1.12**Math.max(0,n-13);return{name:w[0],rps:w[1]*k,mix:w[2].map(x=>x/10),q:w[3],tip:w[4]}}
const unlocked=k=>S.wave+1>=U[k][1];
function brief(){const w=wave(),n=Object.keys(U).filter(k=>U[k][1]===S.wave+1).map(k=>U[k][0]);$('log').innerHTML=`<strong>Wave ${S.wave+1}: ${w.name}.</strong> ${w.tip}${n.length?`<br><b>Unlocked:</b> ${n.join(', ')}`:''}`}
function sim(dt){
 const w=wave(),L=S.L;let rps=w.rps;
 if(S.wave==1)rps*=.6+.5*S.t/30;if(S.wave==2&&S.t%10>7)rps*=2.6;
 const [R,Wr,A,I,J]=w.mix.map(x=>x*rps),edge=L.cdn?I*.9:0,img=I-edge,[Se,Lv,Bt]=(S.wave<9?[0,0,0]:EX[Math.min(S.wave,11)-9]).map(x=>x*rps),sc=tier([0,50,110,220],L.si),wc=tier([0,60,140,300],L.ws),miss=Math.max(0,Se-sc),lo=Math.max(0,Lv-wc),bp=Bt*(1-BLOCK[L.waf]),all=rps+Se+Lv,core=R+Wr+A+img+J+Se+Lv;
 const n=appN(),c=cap(),load=R+Wr+2*A+(L.gz?1.2:2)*img+(L.q?.2:5)*J+Se+3*lo+.2*(Lv-lo)+bp,hot=n==1?1:L.lb?1/n:.7;
 const admit=L.rl?Math.min(1,.95*c/(hot*load)):1;
 for(const[at,what]of EV[S.wave%14]||[])if(S.t<at&&S.t+dt>=at){if(what=='db')S.dbDown={age:0};else S.down={i:Math.random()*n|0,age:0};shout=what=='db'?'Database down!':'Server crashed!';banner=clock+1.8}
 if(S.down&&(S.down.age+=dt)>8)S.down=null;if(S.dbDown&&(S.dbDown.age+=dt)>[8,4,1.5][L.sb])S.dbDown=null;
 const dx=S.down&&S.down.i<n?S.down.i:-1,cut=dx>=0&&n>1&&L.lb>0&&L.hc>0&&S.down.age>=[0,3,1][L.hc];
 let shares=[...Array(n)].map((_,i)=>i?(1-hot)/(n-1):hot);if(cut)shares=shares.map((v,i)=>i==dx?0:v/(1-shares[dx]));
 const loads=shares.map(s=>s*load*admit);
 const el=l=>c*(1+.2*L.ex*Math.min(1,Math.max(0,l/c-.8))),done=loads.reduce((s,l,i)=>i==dx?s:s+Math.min(l,el(l)/(1+.5*Math.max(0,l/el(l)-1))),0),aok=done/(load*admit),f=admit*aok;
 const alive=loads.reduce((t,l,i)=>i==dx?t:t+l,0);
 const hit=cachehit(L.cache)*Math.max(0,1-1.2*w.mix[1]);
 let jobs=0,over=0;
 if(L.q){jobs=Math.min(S.dbDown?0:drain(),S.queue/dt+f*J);S.queue=Math.max(0,S.queue+(f*J-jobs)*dt);if(S.queue>300){over=(S.queue-300)/dt;S.queue=300}}
 const dbR=w.q*f*(R*(1-hit)+.5*A+3*miss+bp),dbW=w.q*(2*f*Wr+(L.q?jobs:2*f*J));
 const udb=(dbW+dbR/(1+L.rep))/(dbcap()*nsh()*(1+.15*L.cp)),dok=Math.min(1,1/udb);
 const touch=f*(R*(1-hit)+Wr+A+(L.q?0:J)+miss);
 const bk=S.dbDown?f*(Wr+A+(L.q?0:J)+(L.rep?0:R*(1-hit)+miss)):touch*(1-dok),sh=L.cb?bk*.7:0,failed=core*admit*(1-aok)+bk-sh+over,thr=core*(1-admit)+sh,ok=Math.max(0,all-failed-thr),bad=(failed+.3*thr)/all;
 const up=Object.keys(U).reduce((s,k)=>s+L[k]*U[k][3],0),ua=hot*load*admit/c;
 S.money=Math.max(0,S.money+(ok*.1-up)*dt);S.served+=ok*dt;
 S.hp=Math.min(100,S.hp+dt*(bad<.03?1.5:-bad*11));
 const lat=(20/(1-Math.min(ua,.95))+touch/core*15*w.q/(1-Math.min(udb,.95))+(L.q?0:J/rps*400)+Math.min(L.shard,3)*8)*(1-I/rps)+I/rps*(L.cdn?4+Math.abs((S.pos?.cdn?.[0]??200)-(S.pos?.users?.[0]??55))/25:90);
 S.m={rps:all+Bt,lat,err:failed/all,thr:thr/all,us:sc?Se/sc:0,uw:wc?Lv/wc:0,xs:[Se/rps,Lv/rps,Bt/rps],cpu:Math.min(1,ua),mem:Math.min(1,.2+rps*lat/(n*40000)+S.queue/600),udb,hit,up,loads,c,aok:alive?done/alive:0,cut:cut?dx:null,dok,admit,mix:w.mix,stale:Math.min(.6,L.cache*.02+L.rep*w.mix[1]*.12)};
 S.t+=dt;
 if(S.hp<=0)return end(false);
 if(S.t>=30){if(S.wave==13&&S.mode<2)return end(true);S.wave++;S.t=0;S.money+=30;brief();panel();banner=clock+1.5;shout='';news()}
}
// layout
// layout: one column per role, in the order a request travels
const ZONES=[['Sources',/^(users|x)/],['Edge',/^(cdn|waf|rl)$/],['Routing',/^(lb|ws)$/],['Server cluster',/^a\d/],['Services',/^(cache|si|q|wk)$/],['Data layer',/^(db|sb|r\d|s\d)$/]],MODS={ex:'Server cluster',gz:'Server cluster',cb:'Data layer',cp:'Data layer',hc:'Routing'};
let B={},hov=null,pick=null;

function nodes(){const L=S.L,ks=['users'],o={};['xapi','xmob','xbot'].forEach((k,i)=>S.wave>=9+i&&ks.push(k));
 for(const k of['cdn','waf','rl','lb','ws'])if(L[k])ks.push(k);for(let i=0;i<appN();i++)ks.push('a'+i);
 for(const k of['cache','si','q'])if(L[k])ks.push(k);if(L.q)ks.push('wk');ks.push('db');if(L.sb)ks.push('sb');for(let i=0;i<L.rep;i++)ks.push('r'+i);for(let i=1;i<nsh();i++)ks.push('s'+i);
 const Z=ZONES.map(([n,re])=>[n,ks.filter(k=>re.test(k)),n=='Server cluster'?5:4]).filter(z=>z[1].length),rows=Math.max(3,...Z.map(z=>z[0]=='Services'?0:Math.min(z[2],z[1].length))),y0=Math.min(250-(rows-1)*56,L.si?10:L.cache?122:250),y1=Math.max(250+(rows-1)*56,L.q?490:250),top=y0-50,lh=y1+72-top;
 let x=0,mods=false;Z.forEach(([n,l,per])=>{const w=Math.ceil(l.length/per)*108+16;l.forEach((k,i)=>{const cl=i/per|0,m=Math.min(per,l.length-cl*per);o[k]=[x+62+cl*108,n=='Services'?{cache:122,si:10,q:378,wk:490}[k]:250+(i%per-(m-1)/2)*112]});
  Object.keys(MODS).filter(k=>MODS[k]==n&&L[k]).forEach((k,i)=>{o[k]=[x+w/2+(i?40:-40),top+lh+30];mods=true});x+=w+44});
 const H=lh+(mods?70:0);B={w:x-44,h:H,top,lh,cy:top+H/2};for(const k in o)o[k]=S.pos?.[k]||o[k];return o}
const via=p=>p.flatMap((n,i)=>/^a\d/.test(n)?['CL',n,...(i<p.length-1?['CR']:[])]:[n]);
function spawn(){const m=S.m,L=S.L,mx=[...m.mix,...m.xs];let r=Math.random()*mx.reduce((a,b)=>a+b,0),t=0;while(t<7&&(r-=mx[t])>0)t++;
 const p=[t<5?'users':['xapi','xmob','xbot'][t-5]],done=(code=0)=>{const q=via(p);S.P.push({path:q,turn:q.length-1,s:0,t,code,die:0})},live=t==6&&L.ws;
 if(t==3&&L.cdn){p.push('cdn');if(Math.random()<.9)return done()}
 if((t==5||t==7)&&L.waf){p.push('waf');if(t==7&&Math.random()<BLOCK[L.waf])return done(403)}
 if(live)p.push('ws');else if(L.rl){p.push('rl');if(Math.random()>m.admit)return done(429)}
 let i=0,x=Math.random()*m.loads.reduce((a,b)=>a+b,0);while(i<m.loads.length-1&&(x-=m.loads[i])>0)i++;
 if(L.lb&&!live)p.push('lb');p.push('a'+i);if(i==S.down?.i||Math.random()>m.aok)return done(503);
 if(t==3||t==6)return done();
 if(t==5&&L.si&&Math.random()*m.us<1){p.push('si');return done()}
 if(t==4&&L.q){p.push('q');done(202);return S.P.push({path:['q','wk','db'],turn:2,s:0,t,bg:1,code:0,die:0})}
 if(t==0&&L.cache){p.push('cache');if(Math.random()<m.hit)return done()}
 p.push('db');const d=['db'];if(t!=1)for(let k=0;k<L.rep;k++)d.push('r'+k);for(let k=1;k<nsh();k++)d.push('s'+k);
 const q=d[Math.random()*d.length|0];if(q!='db')p.push(q);done((S.dbDown?!(t==0&&S.L.rep):Math.random()>m.dok)?500:0)}
