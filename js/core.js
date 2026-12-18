/* core: DOM refs, canvas context, economy + number helpers */
const $=id=>document.getElementById(id),cv=$('c'),g=cv.getContext('2d');
// canvas colours for each theme (the page itself uses the CSS variables)

const appN=()=>1+S.L.h,cap=()=>S.L.v<5?50+100*(1-.7**S.L.v):126*G**(S.L.v-4),dbcap=()=>S.L.db<4?60+45*S.L.db:195*G**(S.L.db-3),drain=()=>S.L.wk<4?6*(S.L.wk+1):24*G**(S.L.wk-3);
// vertical scaling never ends: levels past the price list cost G× more and give G× more, so income can always keep up
const INF={v:1,db:1,wk:1,h:1,rep:1,shard:1,cache:1,ex:1,cp:1,si:1,ws:1},nsh=()=>S.L.shard<3?2**S.L.shard:S.L.shard+2,cachehit=n=>n<4?[0,.5,.7,.85][n]:1-.15*.7**(n-3),tier=(a,n)=>n<a.length?a[n]:a[a.length-1]*G**(n-a.length+1),G=1.25,price=(k,i)=>{const b=U[k][2];return i<b.length?b[i]:INF[k]?Math.round(b[b.length-1]*G**(i-b.length+1)):undefined},
fmt=n=>n<1e4?n|0:n<1e6?(n/1e3).toFixed(1)+'k':n<1e9?(n/1e6).toFixed(1)+'M':n<1e12?(n/1e9).toFixed(1)+'B':n.toExponential(1);
