/* core: DOM refs, canvas context, economy + number helpers */
const $=id=>document.getElementById(id),cv=$('c'),g=cv.getContext('2d');
// canvas colours for each theme (the page itself uses the CSS variables)

const appN=()=>1+S.L.h;
// Vertical scaling is a finite catalog: past Metal there is only horizontal scaling,
// and horizontal scaling is bent by the Universal Scalability Law (see engine.js).
const INST=[{n:'Nano',cap:50,p:0},{n:'Small',cap:80,p:40},{n:'Medium',cap:120,p:90},{n:'Large',cap:180,p:200},{n:'XLarge',cap:260,p:420},{n:'Metal',cap:380,p:800}];
const DBCAP=[60,110,180,280,420,600],LB_CAP=[0,120,300,700],CACHE_SIZE=[0,3,6,10],DWCAP=[0,55,130,280];
const USL_A=.05,USL_B=.004; // contention / coherence; parts below bring these down
const uslAt=(n,a=USL_A,b=USL_B)=>n/(1+a*(n-1)+b*n*(n-1));
const cap=()=>INST[Math.min(S.L.v,INST.length-1)].cap;
const dbcap=()=>DBCAP[Math.min(S.L.db,DBCAP.length-1)];
const drain=()=>[6,12,24,48,96,160][Math.min(S.L.wk,5)];
const nsh=()=>[1,2,4,8][Math.min(S.L.shard,3)];
const tier=(a,n)=>n<a.length?a[n]:a[a.length-1]*G**(n-a.length+1),G=1.25;
// only extra servers keep scaling; every other part has a finite catalog
const INF={h:1},price=(k,i)=>{
 if(k=='v')return INST[i+1]&&INST[i+1].p;
 if(k=='lb')return [70,180,420][i];
 // Regions are the era-2 answer once a single region is maxed out: each one costs 1.55x the last
 if(k=='rg')return Math.round(900*1.55**i);
 const b=U[k][2];return i<b.length?b[i]:INF[k]?Math.round(b[b.length-1]*G**(i-b.length+1)):undefined;
},
fmt=n=>n<1e4?n|0:n<1e6?(n/1e3).toFixed(1)+'k':n<1e9?(n/1e6).toFixed(1)+'M':n<1e12?(n/1e9).toFixed(1)+'B':n.toExponential(1);
