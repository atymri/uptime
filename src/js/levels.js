import {PH_LEN,S,U,paused,sel,setSel} from './data.js';
import {t} from './locale.js';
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


/* Level 2: the estimate is the mechanic. Bit does the back-of-the-envelope
   maths out loud BEFORE each surge (talk < at, so the player shops against
   a forecast, not a fire), the forecast gauge compares the build's real
   sustainable capacity (engine forecastCap) with the predicted peak, and
   each reaction is scored from measured numbers: capacity at the actual
   peak, requests lost, upkeep paid. Right-sized builds earn a savings
   bonus; under-buying shows up as lost requests, over-buying as upkeep
   eating the quiet hour. */
const LEVEL2={
 waves:1,duration:232,money:200,
 pay:.14,              // viral traffic pays less per request; grants are smaller too
 open:['v','h','lb','cache','db','cdn','q','wk'], // everything level 1 taught
 start:{rps:30,mix:[6,1,1,2,0]},
 beats:[
  {id:'viral',talk:20,at:27,react:56,rps:110,mix:[5.5,1,1,2.5,0],forecast:110,grant:170,say:[
   ['یه مشتری از قهوه‌اش ویدیو گرفت و یه پیج معروف ری‌پستش کرد. اول <mark>حساب</mark> کنیم، بعد خرید: پیج <mark>یه میلیون</mark> فالوور داره و اگه فقط <mark>۱٪</mark>شون بیان، می‌شن <mark>ده هزار نفر</mark>.','A customer filmed their coffee and a famous page reposted it. <mark>Estimate</mark> first, shop second: the page has <mark>a million</mark> followers, and if just <mark>1%</mark> show up, that is <mark>ten thousand people</mark>.',onNode('users')],
   ['نصفشون توی ده دقیقهٔ اول میان: حدود <mark>۸ نفر در ثانیه</mark>. هر نفر منو و عکس‌ها رو باز می‌کنه، حدود <mark>۱۴ درخواست</mark>. ۸×۱۴ می‌شه حدود <mark>۱۱۰ درخواست در ثانیه</mark>. اوج پیش‌بینی همینه.','Half of them arrive in the first ten minutes: about <mark>8 people a second</mark>. Each opens the menu and the photos, about <mark>14 requests</mark>. 8×14 is about <mark>110 requests a second</mark>. That is the forecast peak.',()=>elRect('#forecast')],
   ['نوار بالای صفحه <mark>ظرفیت تو</mark> رو با همین عدد مقایسه می‌کنه و با هر خرید تکون می‌خوره. کم بخری درخواست گم می‌شه، زیاد بخری توی خلوتی خرج نگه‌داری می‌دی. <mark>به‌اندازه</mark> بخر.','The bar up top compares <mark>your capacity</mark> with that number and moves with every purchase. Too little and requests get lost; too much and upkeep eats the quiet hour. Buy <mark>right-sized</mark>.',()=>elRect('#forecast')]]},
  {id:'reserve',talk:62,at:69,react:96,rps:110,mix:[4,3,2,1,0],forecast:110,grant:70,say:[
   ['حالا ملت <mark>کامنت</mark> می‌ذارن، ثبت‌نام می‌کنن و جا <mark>رزرو</mark> می‌کنن. از اون ده هزار نفر، حدود <mark>۲٪</mark> رزرو می‌کنن و هر رزرو چند تا <mark>نوشتن</mark> توی دیتابیسه.','Now people are <mark>commenting</mark>, signing up and <mark>booking</mark> tables. About <mark>2%</mark> of those ten thousand book, and every booking is several <mark>writes</mark> to the database.',onNode('db')],
   ['حسابش می‌شه اوج حدود <mark>۱۱۰ درخواست در ثانیه</mark>، ولی این دفعه بیشترش <mark>نوشتنه</mark>؛ cache به نوشتن کمک نمی‌کنه. ظرفیتت رو با نوار چک کن.','The maths says a peak of about <mark>110 requests a second</mark>, but this time most of it is <mark>writes</mark>; a cache does not help writes. Check your capacity on the bar.',()=>elRect('#forecast')]]},
  {id:'tv',talk:102,at:110,react:140,rps:190,mix:[6,1,1,2,0],forecast:190,open:['ex'],grant:220,say:[
   ['تلویزیون هم کافه رو نشون داد! <mark>دو میلیون</mark> بیننده، ۱٪شون <mark>بیست هزار نفر</mark>، نصفشون توی ده دقیقهٔ اول و هر نفر حدود <mark>۱۱ درخواست</mark>: اوج حدود <mark>۱۹۰ درخواست در ثانیه</mark>.','TV showed the café too! <mark>Two million</mark> viewers, 1% of them is <mark>twenty thousand people</mark>, half in the first ten minutes at about <mark>11 requests</mark> each: a peak near <mark>190 requests a second</mark>.',onNode('users')],
   ['یه قطعهٔ تازه آوردم: <mark>مقیاس‌دهندهٔ خودکار</mark> (Auto-scaler). با شلوغی خودش ظرفیت اضافه می‌کنه و با خلوتی جمعش می‌کنه، ولی حدود <mark>۴ ثانیه</mark> طول می‌کشه بیدار بشه. سرور دستی فوری‌ه، ولی توی خلوتی هم خرج داره. انتخاب با توئه.','I brought a new part: the <mark>auto-scaler</mark>. It adds capacity as things get busy and takes it back when they quieten, but needs about <mark>4 seconds</mark> to wake up. Manual servers are instant, but they cost upkeep in the quiet too. Your call.',onPart('ex')]]},
  {id:'quiet',talk:158,at:152,react:182,rps:35,mix:[6,1,1,2,0],forecast:35,say:()=>{const up=S.m.up||0,fa=n=>(''+n).replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d]);
   return [
   ['استوری تموم شد و ترافیک خوابید: اوج بعدی فقط حدود <mark>۳۵ درخواست در ثانیه</mark>ست. هرچی برای اوج خریدی حالا <mark>خرج نگه‌داری</mark> داره: الان حدود <mark>'+fa(up.toFixed(1))+' سکه در ثانیه</mark>.','The story ended and traffic fell asleep: the next peak is only about <mark>35 requests a second</mark>. Whatever you bought for the peak now charges <mark>upkeep</mark>: about <mark>'+up.toFixed(1)+' coins a second</mark> right now.',()=>elRect('#forecast')],
   ['سرور اضافه رو می‌تونی <mark>بفروشی</mark>، یا بذاری مقیاس‌دهنده خودش جمعش کنه. شام امشب دوباره شلوغ می‌شه، پس همه‌چیز رو هم نفروش.','You can <mark>sell</mark> the extra servers, or let the auto-scaler take its capacity back by itself. Dinner gets busy again, so do not sell everything.',()=>elRect('#dock')]]}},
  {id:'dinner',talk:188,at:194,react:220,rps:125,mix:[5,2,1,1,1],forecast:125,grant:90,say:[
   ['مشتری‌های تازه برای <mark>شام</mark> برمی‌گردن: <mark>۵۰۰ رزرو</mark> داریم و سفارش‌ها با رسید و پیامک همراهن. حسابش اوج حدود <mark>۱۲۵ درخواست در ثانیه</mark> می‌شه، این دفعه قابل پیش‌بینی.','The new customers are back for <mark>dinner</mark>: we have <mark>500 bookings</mark>, and orders come with receipts and texts. The maths says a peak near <mark>125 requests a second</mark>, predictable this time.',onNode('a0')],
   ['آخرین حساب مرحله‌ست: ظرفیت رو به‌اندازهٔ <mark>۱۲۵</mark> نگه دار، نه بیشتر.','Last estimate of the level: keep capacity sized for <mark>125</mark>, not more.',()=>elRect('#forecast')]]}
 ],
 intro:[
  ['سلام دوباره! این <mark>کافهٔ</mark> توئه: منو، عکس قهوه‌ها و رزرو جا. صبح آرومیه... فعلاً.','Hi again! This is your <mark>café</mark>: a menu, coffee photos and table bookings. A quiet morning… for now.',onNode('a0')],
  ['قطعه‌های مرحلهٔ قبل همه هستن. این دفعه اول <mark>حساب</mark> می‌کنیم چقدر ترافیک میاد، بعد به همون اندازه ظرفیت می‌خریم.','Every part from last level is here. This time we first <mark>estimate</mark> how much traffic is coming, then buy capacity to match.',()=>elRect('#dock')],
  ['یه مشتری همین الان از قهوه‌اش <mark>استوری</mark> گذاشت. <mark>شروع</mark> رو بزن.','A customer just posted a <mark>story</mark> of their coffee. Press <mark>Start</mark>.',()=>elRect('#start'),()=>!paused]]
};

/* Level 7, the story finale: the whole level is ONE boss fight. It combines the
   database mechanics of two endless bosses - Gone viral's cache stampede and
   hot shard, Flash sale's row locks and database crash - because the level is
   about data outgrowing a single database: reads, writes, one hot key, then
   the primary itself. Dialogue (Bit) stays; incidents and defence taps are
   the boss mechanics from endless mode. */
const LEVEL7={
 waves:1,duration:60,money:1800,pay:.5,
 // a grown-up stack, one region already running: the fight is about the database
 build:{v:5,h:11,lb:3,cache:3,db:4,rep:2,shard:2,cdn:1,q:1,wk:4,rl:1,cb:1,ex:2,cp:3,gz:1,idx:1,sb:1,hc:1,si:2,ws:2,waf:2,rg:1},
 ceilPrev:1250, // boss traffic scales from this ceiling, like endless bosses
 boss:{id:'db7',ph:[{k:1,fx:[]},{k:1.15,fx:['stampede']},{k:1.25,fx:['rowlock']},
   {k:1.35,fx:['hotkey','rowlock']},{k:1.45,fx:['dbdown','hotkey']}]},
 wave(){return{name:t('boss.db7.name'),tip:t('boss.db7.tip'),rps:560,mix:[.5,.25,.15,.05,.05],q:1.25,
  ex:[.15,.1,.1,.1],boss:{...this.boss,name:t('boss.db7.name'),tip:t('boss.db7.tip'),prep:t('boss.db7.prep'),
   reward:900,len:this.boss.ph.length*PH_LEN,qs:this.boss.ph.length-1,lap:0,n:7}}},
 intro:[
  ['رسیدیم به مرحلهٔ آخر. داده‌ها دیگه توی یه <mark>دیتابیس</mark> جا نمی‌شن و امشب قراره نفسش بند بیاد. این مرحله موج عادی نیست؛ یه <mark>باس‌فایت</mark> کامله.','We made it to the final level. The data no longer fits in one <mark>database</mark>, and tonight it will struggle to breathe. This level is not a normal wave; it is one full <mark>boss fight</mark>.',onNode('db')],
  ['باس پنج فاز داره: کش پاک می‌شه، نوشتن‌ها قفل می‌شن، یه کلید داغ یه شارد رو می‌سوزونه و آخرش دیتابیس اصلی می‌افته. اول هر فاز یه <mark>حادثه</mark> پیش میاد و باید تصمیم درست بگیری.','The boss has five phases: the cache gets wiped, writes lock up, one hot key melts a shard, and finally the primary database falls. Each phase opens with an <mark>incident</mark> and you must make the right call.',onNode('db')],
  ['وسط فازها باس یه قطعه رو <mark>نشونه می‌گیره</mark>؛ روش بزن تا حمله‌اش دفع بشه. پول هم داری: هرجا قرمز شد، همون‌جا خرج کن. ریجن دوم سقف ظرفیت رو حسابی بالا می‌بره.','Between phases the boss <mark>aims at one part</mark>; tap it to block the attack. You have money too: spend it wherever things turn red. A second region lifts the capacity ceiling a lot.',()=>elRect('#dock')],
  ['آماده‌ای؟ <mark>شروع</mark> رو بزن و دیتابیس رو سرپا نگه دار.','Ready? Press <mark>Start</mark> and keep the database standing.',()=>elRect('#start'),()=>!paused]]
};

/* every playable story level, by index; levels 3-6 join here as they are built */
const LEVELS_DEF={0:LEVEL1,1:LEVEL2,6:LEVEL7};
const storyLevelDef=(level=S.level)=>LEVELS_DEF[level]||LEVEL1;
const storyPay=level=>(LEVELS_DEF[level]||LEVEL1).pay;
const faN=n=>(''+n).replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d]);

/* traffic right now: eases from the previous beat to the current one over 5 seconds.
   While a forecast is being shopped against (talk..at), the mix already shifts
   to the coming surge's mix, so the capacity gauge prices the right traffic. */
function storyWave(){const L=storyLevelDef();if(L.boss)return L.wave();const B=L.beats;let i=-1;while(i+1<B.length&&S.t>=B[i+1].at)i++;
 const to=i<0?L.start:B[i],from=i<1?L.start:B[i-1],k=i<0?1:Math.min(1,(S.t-to.at)/5),mix=(a)=>a.mix.map(x=>x/10);
 const next=B[i+1],fc=next&&next.forecast&&S.t>=next.talk?mix(next):null;
 return{name:'',tip:'',q:1,rps:from.rps+(to.rps-from.rps)*k,mix:fc||mix(to).map((x,j)=>mix(from)[j]+(x-mix(from)[j])*k)}}

function storySetup(level=0){
 const L=LEVELS_DEF[level]||LEVEL1;
 if(L.boss){Object.assign(S.L,L.build);
  Object.assign(S,{story:true,level,money:L.money,open:Object.keys(U),spent:0,next:0,reacted:0,est:null,
   hinted:false,crashed:false,ceilPrev:L.ceilPrev,ceil:L.ceilPrev,bossDone:false});return}
 Object.assign(S,{story:true,level,money:L.money,open:[...L.open],spent:0,next:0,reacted:0,hinted:false,crashed:false,
  est:L.beats.some(b=>b.forecast)?{forecast:0,mix:null,beat:null,armed:null,peak:0,peakCap:0,maxPeak:0,maxPeakCap:0,
   failedAt:0,servedAt:0,hpAt:100,bonus:0,upkeep:0,quietUpkeep:0,lastT:0,last:null}:null})}

/* forecast bookkeeping: measure what the estimate actually did. Upkeep is
   integrated every tick; during a forecast beat's surge the peak traffic,
   the capacity at that peak and the requests lost are recorded, and the
   reaction is scored from those numbers (right-sized = savings bonus). */
function estTick(L){
 const est=S.est;if(!est)return;
 const dt=Math.max(0,S.t-est.lastT);est.lastT=S.t;
 est.upkeep+=(S.m.up||0)*dt;
 const cur=L.beats.find(b=>b.forecast&&S.t>=b.at&&S.t<b.react);
 if(!cur)return;
 if(est.armed!=cur.id){est.armed=cur.id;est.failedAt=S.failed;est.servedAt=S.served;est.hpAt=S.hp;est.peak=0;est.peakCap=0}
 if(cur.id=='quiet')est.quietUpkeep+=(S.m.up||0)*dt;
 if(S.t>=cur.at+5&&(S.m.rps||0)>est.peak){est.peak=S.m.rps;est.peakCap=S.m.capRps||0;
  if(est.peak>est.maxPeak){est.maxPeak=est.peak;est.maxPeakCap=est.peakCap}}
}
function estScore(beat){
 const est=S.est;if(!est||!beat.forecast)return;
 const failed=Math.max(0,S.failed-est.failedAt),served=Math.max(0,S.served-est.servedAt),
  lostShare=failed/Math.max(1,failed+served),ratio=est.peakCap/beat.forecast;
 let verdict,bonus=0;
 if(beat.id=='quiet')verdict=(S.m.up||0)<=1.15?'lean':'heavy';
 else{verdict=ratio<.92?'under':ratio>1.3?'over':'right';
  if(verdict=='right'&&lostShare<.06){bonus=30;S.money+=bonus;est.bonus+=bonus}}
 est.last={id:beat.id,forecast:beat.forecast,peak:Math.round(est.peak),peakCap:Math.round(est.peakCap),
  ratio,failed:Math.round(failed),lostShare,hpDelta:Math.round(est.hpAt-S.hp),verdict,bonus,
  upkeep:S.m.up||0,quietUpkeep:Math.round(est.quietUpkeep)};
 est.forecast=0;est.mix=null;est.beat=null;
}

/* what should happen at this moment: at most one event per call */
function storyTick(){
 const L=storyLevelDef();
 if(L.boss){ // the final boss: done when the boss falls (engine sets bossDone)
  if(S.bossDone||S.t>=L.duration)return{type:'done'};
  if(!S.hinted&&S.hp<45){S.hinted=true;return{type:'hint'}}
  return null}
 estTick(L);
 const B=L.beats,b=B[S.next],r=B[S.reacted];
 const c=B.find(x=>x.crash);
 if(c&&!S.crashed&&S.t>=c.at){S.crashed=true;S.down={i:0,age:0};return{type:'crash'}}
 if(b&&S.t>=b.talk){S.next++;S.open.push(...b.open||[]);S.money+=b.grant||0;
  if(S.est&&b.forecast){S.est.forecast=b.forecast;S.est.mix=b.mix;S.est.beat=b.id}
  return{type:'talk',beat:b}}
 if(r&&S.next>S.reacted&&S.t>=r.react){S.reacted++;estScore(r);return{type:'react',beat:r}}
 if(!S.hinted&&S.hp<50){S.hinted=true;return{type:'hint'}}
 if(S.t>=L.duration)return{type:'done'};
 return null}

/* Bit's comment after the player has (or has not) acted. Level 2 reactions
   quote the measured estimate: forecast, actual peak, capacity at the peak,
   requests lost, upkeep — so the maths is seen, not just said. */
function storyReact(id){const L=S.L,two=L.h>0&&L.lb>0;
 if(S.level==1&&S.est?.last&&S.est.last.id==id){const e=S.est.last,fc=faN(e.forecast),pk=faN(e.peak),cp=faN(e.peakCap);
  if(id=='quiet')return e.verdict=='lean'
   ?['خلوتی رو ارزون رد کردی: خرج نگه‌داری این ساعت فقط <mark>'+faN(e.quietUpkeep)+' سکه</mark> شد. ظرفیت اضافه نداشتی که پولش رو بدی.','You rode the quiet hour cheaply: upkeep for it was only <mark>'+e.quietUpkeep+' coins</mark>. No spare capacity, no bill for it.',()=>elRect('#forecast')]
   :['توی خلوتی <mark>'+faN(e.quietUpkeep)+' سکه</mark> فقط خرج نگه‌داری دادی و هنوز حدود <mark>'+faN(e.upkeep.toFixed(1))+' سکه در ثانیه</mark> می‌دی. ظرفیت اوج، توی خلوتی هم پول می‌خواد.','The quiet hour cost you <mark>'+e.quietUpkeep+' coins</mark> of upkeep, and you are still paying about <mark>'+e.upkeep.toFixed(1)+' coins a second</mark>. Peak capacity bills you in the quiet too.',()=>elRect('#forecast')];
  if(e.verdict=='under')return['اوج واقعی <mark>'+pk+'</mark> بود و ظرفیتت <mark>'+cp+'</mark>؛ <mark>'+faN(e.failed)+' درخواست</mark> گم شد و سلامت <mark>'+faN(Math.max(0,e.hpDelta))+'</mark> کم شد. حساب رو داشتی، کم خریدی.','The real peak was <mark>'+e.peak+'</mark> and your capacity <mark>'+e.peakCap+'</mark>; <mark>'+e.failed+' requests</mark> were lost and health dropped <mark>'+Math.max(0,e.hpDelta)+'</mark>. You had the estimate and bought too little.',()=>elRect('#forecast')];
  if(e.verdict=='over')return['اوج واقعی <mark>'+pk+'</mark> بود و ظرفیتت <mark>'+cp+'</mark>؛ تمیز رد شد، ولی زیادی خریدی. خرج نگه‌داریت الان <mark>'+faN(e.upkeep.toFixed(1))+' سکه در ثانیه</mark>ست و توی خلوتی هم ادامه داره.','The real peak was <mark>'+e.peak+'</mark> and your capacity <mark>'+e.peakCap+'</mark>; it passed cleanly, but you over-bought. Upkeep is now <mark>'+e.upkeep.toFixed(1)+' coins a second</mark>, and it continues into the quiet.',()=>elRect('#forecast')];
  return['حسابت درست بود: پیش‌بینی <mark>'+fc+'</mark>، اوج واقعی <mark>'+pk+'</mark>، ظرفیتت <mark>'+cp+'</mark> و فقط <mark>'+faN(e.failed)+' درخواست</mark> گم شد.'+(e.bonus?' <mark>'+faN(e.bonus)+' سکه پاداش صرفه‌جویی</mark> گرفتی.':''),'Your estimate was right: forecast <mark>'+e.forecast+'</mark>, real peak <mark>'+e.peak+'</mark>, your capacity <mark>'+e.peakCap+'</mark>, and only <mark>'+e.failed+' requests</mark> lost.'+(e.bonus?' A <mark>'+e.bonus+'-coin savings bonus</mark> is yours.':''),()=>elRect('#forecast')]}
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

const storyHint=()=>S.level==1&&S.est?.forecast?['سرنخ: نوار بالای صفحه رو ببین؛ ظرفیتت از اوج پیش‌بینی <mark>'+faN(S.est.forecast)+'</mark> کمتره. همون‌قدر بخر که نوار سبز بشه، نه بیشتر.','Hint: watch the bar up top; your capacity is under the forecast peak of <mark>'+S.est.forecast+'</mark>. Buy until the bar turns green, no more.',()=>elRect('#forecast')]
 :({db:['سرنخ: گره‌ی کار <mark>دیتابیس</mark>ه. کمتر ازش بپرس، یا بزرگ‌ترش کن.','Hint: the <mark>database</mark> is the bottleneck. Ask it less, or make it bigger.',onNode('db')],
 queue:['سرنخ: صف تندتر پر می‌شه تا خالی. یه <mark>worker</mark> دیگه؟','Hint: the queue fills faster than it empties. Another <mark>worker</mark>?',onPart('wk')]})[S.cause]
 ||['سرنخ: <mark>سرور</mark> از پسِ کار برنمیاد. زورشو بیشتر کن، یا کارشو کم کن.','Hint: the <mark>server</mark> can’t keep up. Give it more power, or less to do.',onNode('a0')];

function storyResult(){
 const lost=S.failed/Math.max(1,S.served+S.failed),stars=1+(S.hp>=70)+(S.hp>=90&&lost<.04);
 if(S.level==6){const fa=n=>(''+n).replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d]),pct=Math.round(lost*100);
  return{stars,lines:[
   [`باس آخر شکست خورد! ${'⭐'.repeat(stars)}${'☆'.repeat(3-stars)}<br>سلامت ${fa(Math.ceil(S.hp))}، درخواستِ ازدست‌رفته ${fa(pct)}٪، حمله‌ی دفع‌شده ${fa(S.blocked)} تا.`,`The final boss is down! ${'⭐'.repeat(stars)}${'☆'.repeat(3-stars)}<br>Health ${Math.ceil(S.hp)}, requests lost ${pct}%, ${S.blocked} attacks blocked.`],
   ['چه شد و چرا: کش، قفل نوشتن، کلید داغ و افتادن دیتابیس رو یکی‌یکی رد کردی. داده‌ها حالا بین شاردها و ریجن‌ها پخشن و یه دیتابیس تنها دیگه گلوگاه نیست.','What happened: you survived the cache wipe, the write locks, the hot key and the database crash, one by one. The data now lives across shards and regions, so one database is no longer the bottleneck.']]}}

 if(S.level==1&&S.est){const e=S.est,pct=Math.round(lost*100);
  return{stars,lines:[
   [`کافه سرپا موند! ${'⭐'.repeat(stars)}${'☆'.repeat(3-stars)}<br>سلامت ${faN(Math.ceil(S.hp))}، درخواستِ ازدست‌رفته ${faN(pct)}٪، خرج ${faN(S.spent)} سکه.`,`The café stayed standing! ${'⭐'.repeat(stars)}${'☆'.repeat(3-stars)}<br>Health ${Math.ceil(S.hp)}, requests lost ${pct}%, ${S.spent} coins spent.`],
   [`حساب مرحله: بزرگ‌ترین اوج واقعی <mark>${faN(Math.round(e.maxPeak))} درخواست در ثانیه</mark> بود و ظرفیتت اون لحظه <mark>${faN(Math.round(e.maxPeakCap))}</mark>. پاداش صرفه‌جویی <mark>${faN(e.bonus)} سکه</mark> گرفتی و کل خرج نگه‌داری <mark>${faN(Math.round(e.upkeep))} سکه</mark> شد، ازش <mark>${faN(Math.round(S.est.quietUpkeep))} سکه</mark> توی ساعت خلوت.`,
    `The level's maths: the biggest real peak was <mark>${Math.round(e.maxPeak)} requests a second</mark> and your capacity then was <mark>${Math.round(e.maxPeakCap)}</mark>. You earned <mark>${e.bonus} coins</mark> of savings bonus and paid <mark>${Math.round(e.upkeep)} coins</mark> of upkeep in total, <mark>${Math.round(e.quietUpkeep)}</mark> of it in the quiet hour.`],
   e.bonus>=60?['چه شد و چرا: قبل هر موج حساب کردی و به‌اندازه خریدی؛ نه درخواست گم شد، نه توی خلوتی پول الکی دادی. تخمین سرانگشتی یعنی همین.','What happened: you estimated before each surge and bought to match; no lost requests, no wasted upkeep. That is back-of-the-envelope estimation.']
    :lost>=.04?['چه شد و چرا: ظرفیتت از اوج‌ها کمتر بود و درخواست گم شد. دفعهٔ بعد نوار پیش‌بینی رو سبز کن، بعد ادامه بده.','What happened: your capacity sat under the peaks and requests were lost. Next time turn the forecast bar green before continuing.']
    :['چه شد و چرا: سایت نخوابید، ولی ظرفیت اضافه خرج نگه‌داری ساخت. دفعهٔ بعد به‌اندازهٔ پیش‌بینی بخر تا پاداش صرفه‌جویی رو بگیری.','What happened: the site stayed up, but spare capacity billed you upkeep. Next time buy to the forecast and take the savings bonus.']]}}

 const fa=n=>(''+n).replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d]),pct=Math.round(lost*100),two=S.L.h>0&&S.L.lb>0;
 return{stars,lines:[
  [`حراج تموم شد! ${'⭐'.repeat(stars)}${'☆'.repeat(3-stars)}<br>سلامت ${fa(Math.ceil(S.hp))}، درخواستِ ازدست‌رفته ${fa(pct)}٪، خرج ${fa(S.spent)} سکه.`,`The sale is over! ${'⭐'.repeat(stars)}${'☆'.repeat(3-stars)}<br>Health ${Math.ceil(S.hp)}, requests lost ${pct}%, ${S.spent} coins spent.`],
  two?['چه شد و چرا: کار رو بین دو سرور پخش کردی، برای همین سوختنِ یکی سایت رو نخوابوند.','What happened: you split the work across two servers, so losing one didn’t take the site down.']
     :['چه شد و چرا: همه‌چیز روی یه سرور بود، برای همین وقتی سوخت سایت خوابید. دفعه‌ی بعد دو تا + load balancer رو امتحان کن.','What happened: everything ran on one server, so when it died the site did too. Next time try two and a load balancer.']]}}

export {LEVEL1,LEVEL2,LEVEL7,LEVELS_DEF,closeInfo,onNode,onPart,onStat,storyHint,storyLevelDef,storyPay,storyReact,storyResult,storySetup,storyTick,storyWave};
