import {S,paused,sel,setSel} from './data.js';
import {setPick} from './sim.js';
import {panel,setAm} from './ui.js';
import {elRect,nodeRect} from './story.js';
/* levels.js: story scenarios. The traffic and timing logic is pure (no DOM), so it can run headless.
   A dialogue line is [persian, english, target, wait-until, cleanup]; targets are only called in the browser. */
const onStat=i=>()=>elRect(`#stats>:nth-child(${i})`),onNode=k=>()=>nodeRect(k),onPart=k=>()=>elRect(`#dock [data-buy="${k}"]`);
const closeInfo=()=>{setSel(setAm(setPick(null)));panel()};

const LEVEL1={
 waves:1, // the wave counter is only shown when a level has more than one
 duration:228,money:90,
 pay:.24,              // share of the normal income, so not everything is affordable
 open:['v','db'],      // parts available from the start
 start:{rps:20,mix:[7,1,1,1,0]},
 // at: second the traffic changes. talk: second Bit speaks. react: second Bit comments on the choice.
 beats:[
  {id:'crowd',at:12,talk:18,react:34,rps:64,mix:[7,1,1,1,0],open:['h','lb'],grant:60,say:[
   ['ای وای، یه آدم معروف لینک فروشگاه رو گذاشته! <mark>سرور</mark> داره سرخ می‌شه. <mark>CPU</mark> یعنی سرور چقدر سرش شلوغه.','Uh oh, someone famous shared your link! The <mark>server</mark> is turning red. <mark>CPU</mark> shows how busy it is.',onStat(7)],
   ['یا سرور رو قوی‌تر کن، یا یه سرور دیگه بیار و با <mark>load balancer</mark> کار رو تقسیم کن. انتخاب با توئه.','Make the server stronger, or add another one and split the work with a <mark>load balancer</mark>. Your call.',()=>elRect('#dock')]]},
  {id:'photo',at:42,talk:48,react:64,rps:70,mix:[4,1,1,4,0],open:['cdn'],grant:90,say:[
   ['عکسِ یه کفش دست‌به‌دست شده! حالا بیشترِ درخواست‌ها <mark>عکس</mark>ه و سرور باید دونه‌دونه بفرستشون.','A photo of one shoe is going around! Most requests are now <mark>images</mark>, and the server sends every one.',onNode('a0')],
   ['می‌تونی زور سرور رو بیشتر کنی، یا عکس‌ها رو بدی به <mark>CDN</mark> که نزدیک کاربرها نگهشون داره.','You can add server power, or hand the images to a <mark>CDN</mark> that keeps them close to users.',onPart('cdn')]]},
  {id:'noon',at:74,talk:81,react:97,rps:100,mix:[7.5,1,1,.5,0],open:['cache'],grant:40,say:[
   ['ساعت ۱۲ شد و همه دارن قیمت همون کفش رو رفرش می‌کنن. <mark>دیتابیس</mark> نفسش بند اومده!','It’s noon and everyone is refreshing that shoe’s price. The <mark>database</mark> can’t breathe!',onNode('db')],
   ['<mark>p95</mark> و <mark>p99</mark> زمانِ کندترین درخواست‌هان. دیتابیس رو ارتقا بده، یا با <mark>cache</mark> سؤالای تکراری رو ازش نپرس.','<mark>p95</mark> and <mark>p99</mark> time your slowest requests. Upgrade the database, or let a <mark>cache</mark> answer repeat questions.',onStat(3)]]},
  {id:'receipt',at:108,talk:114,react:132,rps:90,mix:[5.5,1,1,1.5,1],open:['q','wk'],grant:60,say:[
   ['خریدها شروع شد! بعد هر خرید باید <mark>رسید</mark> فرستاده بشه و مشتری تا آخرش پشت صفحه منتظره.','People are buying! Every order sends a <mark>receipt</mark>, and the customer waits until it’s done.',onNode('a0')],
   ['با <mark>صف</mark> و <mark>worker</mark> می‌شه رسید رو بعداً فرستاد. یا همین‌جوری زورِ بیشتری بذاری.','A <mark>queue</mark> and a <mark>worker</mark> can send receipts later. Or just throw more power at it.',onPart('q')]]},
  {id:'orders',at:146,talk:152,react:168,rps:95,mix:[5,2.5,1,1,.5],grant:40,say:[
   ['حالا همه دارن <mark>سفارش</mark> ثبت می‌کنن. هر سفارش یه چیزِ تازه‌ست که باید توی <mark>دیتابیس</mark> نوشته بشه.','Now everyone is placing <mark>orders</mark>. Each one is new data that must be written to the <mark>database</mark>.',onNode('db')],
   ['cache فقط به خوندن کمک می‌کنه، نه نوشتن. اگه دیتابیس داره کم میاره، وقتِ <mark>ارتقا</mark>شه.','A cache only helps reading, not writing. If the database is struggling, it’s time to <mark>upgrade</mark> it.',onPart('db')]]},
  {id:'crash',at:188,talk:190,react:205,rps:100,mix:[6.5,1,1,1,.5],crash:true,say:[
   ['بوی سوختگی میاد... <mark>سرور ۱</mark> وسطِ شلوغی از کار افتاد! چند ثانیه طول می‌کشه برگرده.','Something’s burning… <mark>server 1</mark> died in the middle of the rush! It needs a few seconds to come back.',onNode('a0')]]}
 ],
 intro:[
  ['سلام! من «بیت» هستم. امشب فروشگاهت <mark>حراج</mark> داره و قراره با هم سرپا نگهش داریم.','Hi! I’m Bit. Your shop has a <mark>sale</mark> tonight, and we’re going to keep it standing.'],
  ['<mark>کاربرها</mark> درخواست می‌فرستن، <mark>سرور</mark> جواب رو آماده می‌کنه و <mark>دیتابیس</mark> همه‌چیز رو به یاد داره.','<mark>Users</mark> send requests, the <mark>server</mark> builds answers, and the <mark>database</mark> remembers everything.',onNode('a0')],
  ['روی هر قطعه‌ای بزنی، اطلاعات به‌دردبخورش رو می‌بینی. امتحان کن: روی <mark>سرور</mark> بزن.','Tap any part to see useful information about it. Try it: tap the <mark>server</mark>.',onNode('a0'),()=>sel!=null],
  ['ایناهاش! اینکه چی کار می‌کنه و الان در چه حالیه.','There it is: what it does and how it’s doing right now.',()=>elRect('#side'),null,closeInfo],
  ['آمار پایین حالِ سایتو می‌گه. <mark>درخواست در ثانیه</mark> یعنی چقدر شلوغه و <mark>زمان پاسخ</mark> یعنی کاربر چقدر منتظر می‌مونه.','The numbers below describe your site. <mark>Requests per second</mark> is how busy it is; <mark>response time</mark> is how long people wait.',onStat(1)],
  ['<mark>خطاها</mark> یعنی چند درصد بی‌جواب موندن. اگه زیاد بشه، <mark>سلامت سایت</mark> کم می‌شه و صفر بشه باختیم.','<mark>Errors</mark> is the share left unanswered. Too many drain your site’s <mark>health</mark>, and at zero we lose.',onStat(5)],
  ['پولت محدوده، همه‌چی رو نمی‌شه خرید. هر وقت مشکلی پیش اومد بازی وایمیسه تا فکر کنی. <mark>شروع</mark> رو بزن.','Money is tight, you can’t buy everything. When trouble hits, the game waits while you think. Press <mark>Start</mark>.',()=>elRect('#start'),()=>!paused]]
};

/* traffic right now: eases from the previous beat to the current one over 5 seconds */
function storyWave(){const L=LEVEL1,B=L.beats;let i=-1;while(i+1<B.length&&S.t>=B[i+1].at)i++;
 const to=i<0?L.start:B[i],from=i<1?L.start:B[i-1],k=i<0?1:Math.min(1,(S.t-to.at)/5),mix=(a)=>a.mix.map(x=>x/10);
 return{name:'',tip:'',q:1,rps:from.rps+(to.rps-from.rps)*k,mix:mix(to).map((x,j)=>mix(from)[j]+(x-mix(from)[j])*k)}}

function storySetup(){Object.assign(S,{story:true,money:LEVEL1.money,open:[...LEVEL1.open],spent:0,next:0,reacted:0,hinted:false,crashed:false})}

/* what should happen at this moment: at most one event per call */
function storyTick(){const B=LEVEL1.beats,b=B[S.next],r=B[S.reacted];
 const c=B[B.length-1];
 if(!S.crashed&&S.t>=c.at){S.crashed=true;S.down={i:0,age:0};return{type:'crash'}}
 if(b&&S.t>=b.talk){S.next++;S.open.push(...b.open||[]);S.money+=b.grant||0;return{type:'talk',beat:b}}
 if(r&&S.next>S.reacted&&S.t>=r.react){S.reacted++;return{type:'react',beat:r}}
 if(!S.hinted&&S.hp<50){S.hinted=true;return{type:'hint'}}
 if(S.t>=LEVEL1.duration)return{type:'done'};
 return null}

/* Bit's comment after the player has (or has not) acted */
function storyReact(id){const L=S.L,two=L.h>0&&L.lb>0;
 if(id=='crowd')return two?['دو تا سرور و یه تقسیم‌کننده. اگه یکیشون بیفته، اون یکی هست. گرون‌تر، ولی خیالت راحت‌تر.','Two servers and a balancer. If one dies, the other stays. Pricier, but safer.',onNode('lb')]
  :L.h?['سرور دوم بدون <mark>load balancer</mark> بیشترِ کار رو بیکار می‌مونه؛ همه هنوز سراغ اولی می‌رن.','Without a <mark>load balancer</mark> the second server barely helps; most people still hit the first.',onNode('a0')]
  :L.v?['سرورِ قوی‌تر: ارزون و سریع. فقط یادت باشه همه‌ی تخم‌مرغا توی یه سبده.','A stronger server: cheap and quick. Just remember all your eggs are in one basket.',onNode('a0')]
  :['هنوز همون سرورِ کوچیکه‌ست. صبر کردن هم یه انتخابه، ولی گرون تموم می‌شه.','Still the same small server. Waiting is a choice too, but an expensive one.',onNode('a0')];
 if(id=='photo')return L.cdn?['CDN عکس‌ها رو از نزدیکِ کاربر می‌ده؛ سرور خلوت شد و صفحه‌ها هم زودتر باز می‌شن.','The CDN serves images from near your users: less server work, faster pages.',onNode('cdn')]
  :['بدون CDN هر عکس از سرورِ خودت رد می‌شه. شدنیه، ولی سرور زودتر کم میاره.','Without a CDN every image passes through your server. It works, but you run out sooner.',onNode('a0')];
 if(id=='noon')return L.cache&&L.db?['هم cache هم دیتابیسِ بزرگ‌تر: دیتابیس حسابی نفس کشید.','A cache and a bigger database: now it can really breathe.',onNode('db')]
  :L.cache?['cache جوابِ سؤالای تکراری رو دمِ دست نگه می‌داره، پس دیتابیس کمتر اذیت می‌شه. اولش سرده و کم‌کم گرم می‌شه.','The cache keeps repeat answers handy, so the database is bothered less. It starts cold and warms up.',onNode('cache')]
  :L.db?['دیتابیسِ بزرگ‌تر درخواستِ بیشتری تحمل می‌کنه، ولی هنوز یه سؤالو هزار بار جواب می‌ده.','A bigger database takes more, but it still answers the same question a thousand times.',onNode('db')]
  :['دیتابیس هنوز همون‌قدریه. هر کی قیمت می‌خواد مستقیم می‌ره سراغش.','The database hasn’t changed. Every price check still goes straight to it.',onNode('db')];
 if(id=='orders')return L.db?['دیتابیسِ بزرگ‌تر سفارش‌ها رو سرِ وقت می‌نویسه. ارتقای دیتابیس همین‌جاها به درد می‌خوره.','The bigger database writes orders on time. This is where a database upgrade pays off.',onNode('db')]
  :['دیتابیسِ کوچیک زیر بارِ نوشتن مونده و بعضی سفارش‌ها گم می‌شن.','The small database is stuck under the writes, and some orders are lost.',onNode('db')];
 if(id=='receipt')return L.q&&L.wk?['حالا مشتری فوری جوابشو می‌گیره و worker سرِ فرصت رسیدا رو می‌فرسته.','Customers get an answer at once, and the worker sends receipts when it can.',onNode('wk')]
  :L.q?['صف داره پر می‌شه! بدون <mark>worker</mark> سریع‌تر، رسیدا دیر می‌رسن.','The queue is filling up! Without enough <mark>workers</mark>, receipts arrive late.',onNode('q')]
  :['رسیدا هنوز همون لحظه فرستاده می‌شن و سرور پاشون وایساده.','Receipts are still sent on the spot, and the server is stuck doing them.',onNode('a0')];
 return two?['یه سرور رفت ولی سایت نخوابید! load balancer کاربرا رو فرستاد سراغ اون یکی. <mark>آپ‌تایم</mark> یعنی همین.','One server died and the site stayed up! The balancer sent people to the other. That’s <mark>uptime</mark>.',onStat(6)]
  :['فقط یه سرور داشتی و سایت کامل خوابید. به این می‌گن «تک‌نقطه‌ی خرابی». <mark>آپ‌تایم</mark> رو ببین.','Only one server, so the whole site went dark: a single point of failure. Look at <mark>uptime</mark>.',onStat(6)]}

const storyHint=()=>({db:['سرنخ: گره‌ی کار <mark>دیتابیس</mark>ه. کمتر ازش بپرس، یا بزرگ‌ترش کن.','Hint: the <mark>database</mark> is the bottleneck. Ask it less, or make it bigger.',onNode('db')],
 queue:['سرنخ: صف تندتر پر می‌شه تا خالی. یه <mark>worker</mark> دیگه؟','Hint: the queue fills faster than it empties. Another <mark>worker</mark>?',onPart('wk')]})[S.cause]
 ||['سرنخ: <mark>سرور</mark> از پسِ کار برنمیاد. زورشو بیشتر کن، یا کارشو کم کن.','Hint: the <mark>server</mark> can’t keep up. Give it more power, or less to do.',onNode('a0')];

function storyResult(){const lost=S.failed/Math.max(1,S.served+S.failed),stars=1+(S.hp>=70)+(S.hp>=90&&lost<.04);
 const fa=n=>(''+n).replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d]),pct=Math.round(lost*100),two=S.L.h>0&&S.L.lb>0;
 return{stars,lines:[
  [`حراج تموم شد! ${'⭐'.repeat(stars)}${'☆'.repeat(3-stars)}<br>سلامت ${fa(Math.ceil(S.hp))}، درخواستِ ازدست‌رفته ${fa(pct)}٪، خرج ${fa(S.spent)} سکه.`,`The sale is over! ${'⭐'.repeat(stars)}${'☆'.repeat(3-stars)}<br>Health ${Math.ceil(S.hp)}, requests lost ${pct}%, ${S.spent} coins spent.`],
  two?['چه شد و چرا: کار رو بین دو سرور پخش کردی، برای همین سوختنِ یکی سایت رو نخوابوند.','What happened: you split the work across two servers, so losing one didn’t take the site down.']
     :['چه شد و چرا: همه‌چیز روی یه سرور بود، برای همین وقتی سوخت سایت خوابید. دفعه‌ی بعد دو تا + load balancer رو امتحان کن.','What happened: everything ran on one server, so when it died the site did too. Next time try two and a load balancer.']]}}

export {LEVEL1,closeInfo,onNode,onPart,onStat,storyHint,storyReact,storyResult,storySetup,storyTick,storyWave};
