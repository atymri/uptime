// check that every i18n key used in js/ exists in both en and fa.
// Looks at t('key') calls AND bare key string literals (e.g. error codes kept in tables),
// for every known key namespace.
const fs=require('fs'),path=require('path');
const vm=require('vm');const sb={window:{},document:{documentElement:{dataset:{},classList:{toggle(){}},lang:'en'}},localStorage:{getItem:()=>null,setItem(){}},console};sb.window=sb;vm.createContext(sb);
for(const f of['locales/en.js','locales/fa.js'])vm.runInContext(fs.readFileSync('js/'+f,'utf8'),sb);
const en=sb.LOCALES.en,fa=sb.LOCALES.fa;
const files=[];const walk=d=>fs.readdirSync(d).forEach(f=>{const p=path.join(d,f);fs.statSync(p).isDirectory()?walk(p):p.endsWith('.js')&&files.push(p)});walk('js');
const used=new Set(), NS='ui|end|live|status|part|info|wave|size|cat|type|zone|log|story|level';
const re=new RegExp(`['"\`]((?:${NS})\\.[A-Za-z0-9_]+)['"\`]`,'g');
for(const f of files.filter(f=>!/locales/.test(f))){
  const src=fs.readFileSync(f,'utf8');
  for(const m of src.matchAll(re))used.add(m[1]);
}
// dynamic families built from prefixes
for(let i=0;i<=5;i++)used.add('size.'+i);
for(const w of [1,2,3,4,5,6,7,8,9,10,11,12,13,14]){used.add('wave.'+w+'.name');used.add('wave.'+w+'.tip');}
for(let i=1;i<=7;i++){used.add('level.'+i+'.title');used.add('level.'+i+'.desc')}
for(const k of ['v','h','lb','cache','db','rep','shard','cdn','q','wk','rl','cb','ex','cp','gz','sb','hc','si','ws','waf']){used.add('part.'+k+'.name');used.add('part.'+k+'.desc');}
const missEn=[...used].filter(k=>!(k in en)).sort(),missFa=[...used].filter(k=>!(k in fa)).sort();
console.log('used',used.size,'missing en:',missEn,'missing fa:',missFa);
// keys present in a locale but never referenced anywhere (helps prune dead strings)
const unused=Object.keys(en).filter(k=>!used.has(k)).sort();
console.log('en keys not referenced:',unused.length?unused.join(', '):'none');
const onlyEn=Object.keys(en).filter(k=>!(k in fa)),onlyFa=Object.keys(fa).filter(k=>!(k in en));
console.log('in en not fa:',onlyEn.length,onlyEn.slice(0,20));console.log('in fa not en:',onlyFa.length,onlyFa.slice(0,20));
process.exit(missEn.length||missFa.length||onlyEn.length||onlyFa.length?1:0);
