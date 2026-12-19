// plan-based balance harness: buys a fixed build order before each wave.
// node tools/_plan.js            -> runs the plan below
// edit PLAN to test a different build order (index 0 = before wave 1).
const fs=require('fs'),vm=require('vm');const noop=()=>{};
const fakeEl=()=>new Proxy({style:{},dataset:{},classList:{toggle:noop,add:noop,remove:noop},getContext:()=>new Proxy({},{get:()=>noop}),addEventListener:noop,querySelector:()=>fakeEl(),querySelectorAll:()=>[],getBoundingClientRect:()=>({width:1000,height:600}),appendChild:noop,remove:noop,focus:noop,closest:()=>null,textContent:'',innerHTML:'',value:'',offsetWidth:240},{get:(t,k)=>k in t?t[k]:noop,set:(t,k,v)=>(t[k]=v,true)});
const sb={console,Math,Date,JSON,Object,Array,Number,String,Boolean,Set,Map,Proxy,isNaN,parseFloat,parseInt,setTimeout:noop,clearTimeout:noop,requestAnimationFrame:noop,devicePixelRatio:1,localStorage:{getItem:()=>null,setItem:noop,removeItem:noop},matchMedia:()=>({matches:false}),document:{getElementById:()=>fakeEl(),querySelector:()=>fakeEl(),querySelectorAll:()=>[],addEventListener:noop,documentElement:{dataset:{theme:'dark'},classList:{toggle:noop},lang:'en'},body:{appendChild:noop},createElement:()=>fakeEl()},MutationObserver:class{observe(){}disconnect(){}}};
sb.window=sb;vm.createContext(sb);
for(const f of['core.js','rng.js','locales/en.js','locales/fa.js','locale.js','data.js','i18n.js','engine.js','sim.js'])vm.runInContext(fs.readFileSync('js/'+f,'utf8'),sb,{filename:f});
const run=c=>vm.runInContext(c,sb);
const args=process.argv.slice(2),seed=Number(args[0]||12345);
run(`rngSeed(${seed});S={mode:0,wave:0,t:0,money:90,hp:100,served:0,failed:0,queue:0,latS:[],L:Object.fromEntries(Object.keys(U).map(k=>[k,0])),P:[],pop:{},m:{},spawn:0,ex:0,warm:0};`);
// purchases to attempt right before each wave (wave index 0..13)
let PLAN=args[1]?JSON.parse(fs.readFileSync(args[1],'utf8')):null;
if(!PLAN)PLAN=[
 // before wave 1 (index 0)
 [],
 // wave 2 (45 rps, h+lb unlock)
 ['v','db'],
 // wave 3 (spikes)
 ['v','h','lb','db'],
 // wave 4 (reads)
 ['cache'],
 // wave 5 (writes)
 ['db','cdn'],
 // wave 6 (heavy queries)
 ['v','lb','cp'],
 // wave 7 (jobs)
 ['q','wk'],
 // wave 8 (concurrency)
 ['h','rep','cache'],
 // wave 9 (everything)
 ['shard','lb'],
 // wave 10 (search)
 ['si'],
 // wave 11 (live)
 ['ws'],
 // wave 12 (bots)
 ['waf','gz'],
 // wave 13 (crashes)
 ['sb','hc','cp'],
 // wave 14 (crashes)
 ['h','v','rep']
];
const done=()=>run('S.wave>=14');
let lost=false;
for(let w=0;w<14&&!lost;w++){
  if(run('S.wave')!==w)break;
  const skipped=[];
  for(const k of (PLAN[w]||[])){
    const r=run(`(()=>{const k=${JSON.stringify(k)};if(!unlocked(k))return 'locked';if(k=='wk'&&!S.L.q)return 'noq';if(k=='hc'&&!S.L.lb)return 'nolb';const p=price(k,S.L[k]);if(p==null)return 'max';if(S.money<p)return 'cost '+p+' have '+(S.money|0);S.money-=p;S.L[k]++;if(k=='cache')S.warm=2.5;return 'ok'})()`);
    if(r!=='ok')skipped.push(k+':'+r);
  }
  let peak={udb:0,cpu:0,lb:0,conn:0,p95:0,err:0,thr:0,q:0},hpMin=100;
  for(let i=0;i<30*30;i++){
    const ev=run('computeStep(S,1/30,wave)'),m=run('S.m');
    for(const k of ['udb','cpu','lb','conn','p95','err','thr'])peak[k]=Math.max(peak[k],m[k]||0);
    peak.q=Math.max(peak.q,run('S.queue'));hpMin=Math.min(hpMin,run('S.hp'));
    if(ev.some(e=>e.type==='lose')){lost=true;break}
    if(ev.some(e=>e.type==='win')){/* win only fires for wave 13 after 30s */}
  }
  const L=run('S.L'),used=Object.entries(L).filter(([,v])=>v).map(([k,v])=>k+v).join(' ');
  console.log(`w${String(w+1).padStart(2)} hp ${run('S.hp').toFixed(0).padStart(3)} (min ${hpMin.toFixed(0).padStart(3)}) $${String(run('S.money|0')).padStart(4)} | peak cpu ${peak.cpu.toFixed(2)} db ${peak.udb.toFixed(2)} lb ${peak.lb.toFixed(2)} conn ${peak.conn.toFixed(2)} p95 ${peak.p95.toFixed(0).padStart(3)} err ${(peak.err*100).toFixed(1).padStart(4)}% thr ${(peak.thr*100).toFixed(1)}% | ${used}${skipped.length?'  SKIP '+skipped.join(', '):''}`);
  if(lost)console.log('LOST in wave',w+1,'t',run('S.t.toFixed(1)'));
  // advance wave handled by engine at t>=30; check win event was emitted in last step
}
// detect win: engine emits win on last step of wave 13
console.log(lost?'RESULT: LOST':'RESULT: survived campaign');
