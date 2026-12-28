/* core: DOM refs, canvas context, economy + number helpers */
const $=id=>document.getElementById(id),cv=$('c'),g=cv.getContext('2d');
// canvas colours for each theme (the page itself uses the CSS variables)

// Vertical scaling is a finite catalog: past Metal there is only horizontal scaling,
// and horizontal scaling is bent by the Universal Scalability Law (see engine.js).
const INST=[{n:'Nano',cap:50,p:0},{n:'Small',cap:80,p:40},{n:'Medium',cap:120,p:90},{n:'Large',cap:180,p:200},{n:'XLarge',cap:260,p:420},{n:'Metal',cap:380,p:800}];
const DBCAP=[60,110,180,280,420,600],LB_CAP=[0,120,300,700],CACHE_SIZE=[0,3,6,10];
const USL_A=.05,USL_B=.004; // contention / coherence; parts below bring these down
const uslAt=(n,a=USL_A,b=USL_B)=>n/(1+a*(n-1)+b*n*(n-1));
const tier=(a,n)=>n<a.length?a[n]:a[a.length-1]*G**(n-a.length+1),G=1.25;
// only extra servers and regions keep scaling; every other part has a finite catalog
const INF={h:1,rg:1};
const fmt=n=>n<1e4?n|0:n<1e6?(n/1e3).toFixed(1)+'k':n<1e9?(n/1e6).toFixed(1)+'M':n<1e12?(n/1e9).toFixed(1)+'B':n.toExponential(1);

export {$,CACHE_SIZE,DBCAP,G,INF,INST,LB_CAP,USL_A,USL_B,cv,fmt,g,tier,uslAt};
