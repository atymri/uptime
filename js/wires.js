/* wires.js: orthogonal wire router for the map.
   Every wire is found with an A* search over a grid whose lines pass through the parts' ports and the gaps between
   columns. The search pays for bends, for running next to a part, for sharing a lane with an unrelated wire and for
   crossing one; wires from the same source (or into the same target) may share a lane, so they form a bus.
   wiresFor(Q,E,dragging) -> {map: Map('a>b' -> [[x,y],...]), dots: [[x,y],...]}; edges it cannot route are left out
   and draw.js falls back to the old simple router for them. Results are cached until a part or an edge changes. */
let _wc={key:'',res:{map:new Map(),dots:[]}};
function wiresFor(Q,E,dragging){
 if(dragging)return{map:new Map(),dots:[]};
 const key=E.map(e=>e[0]+'>'+e[1]+(e[2]||'')).join()+'|'+Object.keys(Q).map(k=>k+':'+Math.round(Q[k][0])+','+Math.round(Q[k][1])).join(';');
 if(_wc.key!=key)_wc={key,res:routeAll(Q,E)};
 return _wc.res}

function routeAll(Q,E){
 const G=12,HW=36,PAD=3,STUB=HW+PAD+4,BEND=24,CROSS=40,DIFF=14,SAME=.2,NEARC=.35,jn=k=>k=='CL'||k=='CR',
  P={},keys=Object.keys(Q);for(const k of keys)P[k]=[Math.round(Q[k][0]),Math.round(Q[k][1])];
 // obstacles: every part except the two ends of the wire being routed (handled by blocking their box and opening a stub)
 const R=[];for(const k of keys)if(!jn(k)){const[x,y]=P[k],m=MODS[k];R.push({k,x0:x-HW-PAD,x1:x+HW+PAD,y0:y-(m?36:44)-PAD,y1:y+(m?36:68)+PAD})}
 // which side of a part each wire leaves / enters
 const sides=([a,b])=>{const dx=P[b][0]-P[a][0];if(jn(a)&&jn(b))return[0,0];if(jn(a))return[0,dx>=0?-1:1];if(jn(b))return[dx>=0?1:-1,0];return Math.abs(dx)<60?[1,1]:[Math.sign(dx),-Math.sign(dx)]};
 const SD=E.map(sides),stubs=[];
 E.forEach(([a,b],i)=>{if(SD[i][0])stubs.push([P[a][0]+SD[i][0]*STUB,P[a][1]]);if(SD[i][1])stubs.push([P[b][0]+SD[i][1]*STUB,P[b][1]])});
 // server cluster laid out in two aligned columns: draw it as a proper bus (left trunk in, right trunk out, one lane per server)
 const forced=new Map(),srv=keys.filter(k=>/^a\d/.test(k)),xc=[...new Set(srv.map(k=>P[k][0]))].sort((p,q)=>p-q);
 if(srv.length>1&&xc.length==2&&Q.CL&&Q.CR){const c0=srv.filter(k=>P[k][0]==xc[0]),ys=c0.map(k=>P[k][1]).sort((p,q)=>p-q),pt=ys[1]-ys[0],rowOf=y=>ys.find(v=>Math.abs(v-y)<2);
  if(c0.length>1&&pt>HW&&ys.every((y,i)=>!i||Math.abs(y-ys[i-1]-pt)<2)&&srv.every(k=>rowOf(P[k][1])!=null)){
   const[clx,cly]=P.CL,[crx,cry]=P.CR,cg=(pt+24)/2|0;
   for(const k of srv){const[x,y]=[P[k][0],rowOf(P[k][1])],first=x==xc[0],sx=x-STUB,ox=x+STUB,yci=y-((pt-24)/2|0)+4,yco=y+cg-4;
    forced.set('CL>'+k,first?[[clx,cly],[clx,y],[sx,y]]:[[clx,cly],[clx,yci],[sx,yci],[sx,y]]);
    forced.set(k+'>CR',first?[[ox,y],[ox,yco],[crx,yco],[crx,cry]]:[[ox,y],[crx,y],[crx,cry]])}}}
 const spX=new Set(),spY=new Set();for(const w of forced.values())for(const[x,y]of w){spX.add(x);spY.add(y)}stubs.forEach(([x,y])=>{spX.add(x);spY.add(y)});for(const k of keys){if(jn(k)){spX.add(P[k][0]);spY.add(P[k][1])}else spY.add(P[k][1])}
 let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const r of R){x0=Math.min(x0,r.x0);x1=Math.max(x1,r.x1);y0=Math.min(y0,r.y0);y1=Math.max(y1,r.y1)}
 for(const k of keys)if(jn(k)){x0=Math.min(x0,P[k][0]);x1=Math.max(x1,P[k][0]);y0=Math.min(y0,P[k][1]);y1=Math.max(y1,P[k][1])}
 const lines=(lo,hi,sp)=>{const s=[...sp];for(let v=Math.ceil((lo-70)/G)*G;v<=hi+70;v+=G)if(![...sp].some(q=>Math.abs(q-v)<7))s.push(v);return s.sort((p,q)=>p-q)};
 const X=lines(x0,x1,spX),Y=lines(y0,y1,spY),NX=X.length,NY=Y.length,xi=new Map(X.map((v,i)=>[v,i])),yi=new Map(Y.map((v,i)=>[v,i])),V=NX*NY,id=(i,j)=>i*NY+j;
 const blocked=new Uint8Array(V),near=new Uint8Array(V);
 for(let i=0;i<NX;i++)for(let j=0;j<NY;j++){const x=X[i],y=Y[j];for(const r of R){if(x>r.x0&&x<r.x1&&y>r.y0&&y<r.y1){blocked[id(i,j)]=1;break}
  if(x>r.x0-10&&x<r.x1+10&&y>r.y0-10&&y<r.y1+10)near[id(i,j)]=1}}
 // moves: 0 right, 1 down, 2 left, 3 up
 const DI=[1,0,-1,0],DJ=[0,1,0,-1],eid=(v,d)=>d==0?v*2:d==2?(v-NY)*2:d==1?v*2+1:(v-1)*2+1;
 const occE=new Map(),occV=new Map(),G4=new Float32Array(V*4),ST=new Int32Array(V*4),PAR=new Int32Array(V*4);let stamp=0;
 const nets=[],same=(w,m)=>nets[w][0]==m[0]||nets[w][1]==m[1];
 const map=new Map(),grp=new Map();
 const fk=i=>forced.has(E[i][0]+'>'+E[i][1])?0:1,order=E.map((e,i)=>i).sort((p,q)=>fk(p)-fk(q)||(E[p][2]||0)-(E[q][2]||0)||Math.abs(P[E[p][0]][0]-P[E[p][1]][0])+Math.abs(P[E[p][0]][1]-P[E[p][1]][1])-Math.abs(P[E[q][0]][0]-P[E[q][1]][0])-Math.abs(P[E[q][0]][1]-P[E[q][1]][1]));
 const hx=[],hy=[],hp=[];   // binary heap: f, state
 const push=(f,s)=>{let i=hx.length;hx.push(f);hy.push(s);while(i){const p=i-1>>1;if(hx[p]<=f)break;hx[i]=hx[p];hy[i]=hy[p];i=p}hx[i]=f;hy[i]=s};
 const pop=()=>{const s=hy[0],f=hx.pop(),t=hy.pop(),n=hx.length;if(n){let i=0;for(;;){let c=2*i+1;if(c>=n)break;if(c+1<n&&hx[c+1]<hx[c])c++;if(hx[c]>=f)break;hx[i]=hx[c];hy[i]=hy[c];i=c}hx[i]=f;hy[i]=t}return s};
 const commit=(a,b,sa,sb,vs)=>{
  const m=[a,b],w=nets.length;nets.push(m);
  // occupancy
  vs.forEach((v,k)=>{const dirs=[];if(k)dirs.push(dirOf(vs[k-1],v,NY));if(k<vs.length-1)dirs.push(dirOf(v,vs[k+1],NY));
   const o={w,h:dirs.some(d=>d==0||d==2),v:dirs.some(d=>d==1||d==3)};(occV.get(v)||occV.set(v,[]).get(v)).push(o);
   if(k<vs.length-1){const d=dirOf(v,vs[k+1],NY),e=eid(v,d);(occE.get(e)||occE.set(e,[]).get(e)).push(w)}
   for(const d of dirs)for(const nk of['o'+a,'i'+b]){const kk=v+'|'+nk;grp.set(kk,(grp.get(kk)||0)|1<<d)}});
  // polyline: exact port, corners, exact port
  const pts=vs.map(v=>[X[v/NY|0],Y[v%NY]]),out=[];
  if(sa)out.push([P[a][0]+sa*(reach(a,sa>0)-2),P[a][1]]);
  for(let k=0;k<pts.length;k++){const p=pts[k],q=pts[k-1],r=pts[k+1];if(q&&r&&(q[0]==p[0]&&p[0]==r[0]||q[1]==p[1]&&p[1]==r[1]))continue;out.push(p)}
  if(sb)out.push([P[b][0]+sb*reach(b,sb>0),P[b][1]]);
  // the wire's own end stubs are collinear with the port, so drop stubs that are not corners; keep straight lines straight
  const fin=out.filter((p,k)=>{const q=out[k-1],r=out[k+1];return !(q&&r&&(q[0]==p[0]&&p[0]==r[0]||q[1]==p[1]&&p[1]==r[1]))});
  map.set(a+'>'+b,fin)};
 const walk=wp=>{const vs=[];for(let n=0;n<wp.length;n++){const i=xi.get(wp[n][0]),j=yi.get(wp[n][1]);if(i==null||j==null)return null;if(!n){vs.push(id(i,j));continue}
  let pi=vs[vs.length-1]/NY|0,pj=vs[vs.length-1]%NY;if(pi!=i&&pj!=j)return null;while(pi!=i||pj!=j){pi+=Math.sign(i-pi);pj+=Math.sign(j-pj);vs.push(id(pi,pj))}}return vs};
 for(const ei of order){const[a,b]=E[ei],[sa,sb]=SD[ei],m=[a,b];
  {const fw=forced.get(a+'>'+b),fv=fw&&walk(fw);if(fv){commit(a,b,sa,sb,fv);continue}}
  const sv=sa?id(xi.get(P[a][0]+sa*STUB),yi.get(P[a][1])):id(xi.get(P[a][0]),yi.get(P[a][1])),gv=sb?id(xi.get(P[b][0]+sb*STUB),yi.get(P[b][1])):id(xi.get(P[b][0]),yi.get(P[b][1]));
  const od=sa?(sa>0?0:2):-1,gd=sb?(sb>0?2:0):-1,gi=gv/NY|0,gj=gv%NY;
  // a part's own box is blocked, so the stub must be free; if another part sits on it there is no route
  if(blocked[sv]||blocked[gv])continue;
  stamp++;hx.length=hy.length=0;
  const set=(s,g,par)=>{G4[s]=g;ST[s]=stamp;PAR[s]=par},h=v=>(Math.abs(X[v/NY|0]-X[gi])+Math.abs(Y[v%NY]-Y[gj]));
  if(od<0)for(let d=0;d<4;d++){const s=sv*4+d;set(s,0,-1);push(h(sv),s)}else{const s=sv*4+od;set(s,0,-1);push(h(sv),s)}
  let goal=-1;
  while(hx.length){const s=pop(),v=s>>2,d=s&3,g=G4[s];if(v==gv&&(gd<0||d==gd)){goal=s;break}
   const vi=v/NY|0,vj=v%NY,here=occV.get(v);
   for(let d2=0;d2<4;d2++){if(d2==((d+2)&3))continue;if(v==sv&&od>=0&&d2!=od)continue;
    const ni=vi+DI[d2],nj=vj+DJ[d2];if(ni<0||nj<0||ni>=NX||nj>=NY)continue;const nv=id(ni,nj);if(blocked[nv])continue;
    // arriving at the target stub: only along the line into the part
    if(nv==gv&&gd>=0&&d2!=gd)continue;
    let len=Math.abs(X[ni]-X[vi])+Math.abs(Y[nj]-Y[vj]),f=1,c=0;
    const oc=occE.get(eid(v,d2));if(oc){let df=0,sm=0;for(const w of oc)same(w,m)?sm=1:df=1;f=df?DIFF:sm?SAME:1}
    if(near[nv])f+=NEARC;
    if(d2!=d)c+=BEND;
    if(here){const bend=d2!=d,hz=d2==0||d2==2;for(const o of here){if(same(o.w,m))continue;if(bend||(hz?o.v:o.h))c+=CROSS}}
    const ng=g+len*f+c,ns=nv*4+d2;if(ST[ns]!=stamp||ng<G4[ns]){set(ns,ng,s);push(ng+h(nv),ns)}}}
  if(goal<0)continue;
  const vs=[];for(let s=goal;s>=0;s=PAR[s])vs.push(s>>2);vs.reverse();commit(a,b,sa,sb,vs)}
 const dots=[],seen=new Set();for(const[kk,mk]of grp){let n=0;for(let d=0;d<4;d++)n+=mk>>d&1;if(n<3)continue;const v=+kk.split('|')[0];if(seen.has(v))continue;seen.add(v);dots.push([X[v/NY|0],Y[v%NY]])}
 return{map,dots}}
function dirOf(a,b,NY){const d=b-a;return d==NY?0:d==-NY?2:d==1?1:3}

// where the shared trunk points CL / CR sit: next to the servers, but never on top of another part
function junctionAt(N,x,y){const hit=(px,py)=>Object.keys(N).some(k=>{const[a,b]=N[k],m=MODS[k];return px>a-43&&px<a+43&&py>b-(m?39:47)&&py<b+(m?39:71)});
 for(let d=0;d<=400;d+=12)for(const sy of d?[-1,1]:[1]){const py=y+sy*d;if(!hit(x,py))return[x,py]}return[x,y]}
