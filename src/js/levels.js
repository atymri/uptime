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
   a forecast, not a fire), the forecast gauge compares the build’s real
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
   ['یه پیج معروف ویدیوی قهوه رو ری‌پست کرد. صبر کن، اول <mark>حساب</mark>: پیج <mark>یه میلیون</mark> فالوور داره. فقط <mark>۱٪</mark>شون هم بیان می‌شن <mark>ده هزار نفر</mark>.','A big page reposted the coffee video. Hold on, <mark>maths</mark> first: <mark>a million</mark> followers. Even <mark>1%</mark> showing up is <mark>ten thousand people</mark>.',onNode('users')],
   ['نصف این ده هزار نفر توی ده دقیقهٔ اول میان؛ یعنی ثانیه‌ای حدود <mark>۸ نفر</mark>. هر نفر منو و چند تا عکس باز می‌کنه، دور و بر <mark>۱۴ درخواست</mark>. ۸×۱۴، حدود <mark>۱۱۰ درخواست در ثانیه</mark>. اوج موج همینه.','Half of them land in the first ten minutes, so about <mark>8 people a second</mark>. Each opens the menu and a few photos, roughly <mark>14 requests</mark>. 8×14: about <mark>110 requests a second</mark>. That’s the peak.',()=>elRect('#forecast')],
   ['نوار بالا <mark>ظرفیتت</mark> رو کنار همین ۱۱۰ می‌ذاره و با هر خرید جابه‌جا می‌شه. قرمز یعنی کم میاری، زرد یعنی زیادی خریدی و خرج نگه‌داری می‌دی. <mark>سبزش کن</mark>.','The bar up top puts <mark>your capacity</mark> next to that 110 and moves as you buy. Red means you’ll fall short; yellow means you overbought and upkeep will bill you. <mark>Get it green</mark>.',()=>elRect('#forecast')]]},
  {id:'reserve',talk:62,at:69,react:96,rps:110,mix:[4,3,2,1,0],forecast:110,grant:70,say:[
   ['حالا دارن <mark>کامنت</mark> می‌ذارن، ثبت‌نام می‌کنن، میز <mark>رزرو</mark> می‌کنن. از اون ده هزار نفر حدود <mark>۲٪</mark> رزرو می‌کنن و هر رزرو چند تا <mark>نوشتن</mark> توی دیتابیسه.','Now they’re <mark>commenting</mark>, signing up, <mark>booking</mark> tables. About <mark>2%</mark> of those ten thousand book, and every booking <mark>writes</mark> to the database a few times.',onNode('db')],
   ['اوج باز حدود <mark>۱۱۰ درخواست در ثانیه</mark>ست، ولی این بار بیشترش <mark>نوشتنه</mark> و کش (cache) جلوی نوشتن رو نمی‌گیره. نوار رو نگاه کن؛ ظرفیتت برای این ترکیب هم کافیه؟','Peak’s still about <mark>110 a second</mark>, but this time it’s mostly <mark>writes</mark>, and a cache can’t absorb writes. Check the bar: does your capacity hold for this mix too?',()=>elRect('#forecast')]]},
  {id:'tv',talk:102,at:110,react:140,rps:190,mix:[6,1,1,2,0],forecast:190,open:['ex'],grant:220,say:[
   ['تلویزیون هم نشونش داد. <mark>دو میلیون</mark> بیننده؛ ۱٪شون <mark>بیست هزار نفر</mark>ه. نصفشون توی ده دقیقهٔ اول، هر نفر حدود <mark>۱۱ درخواست</mark>. اوج: حدود <mark>۱۹۰ درخواست در ثانیه</mark>.','TV picked it up too. <mark>Two million</mark> viewers; 1% of that is <mark>twenty thousand people</mark>. Half in the first ten minutes, about <mark>11 requests</mark> each. Peak: roughly <mark>190 a second</mark>.',onNode('users')],
   ['یه قطعهٔ تازه: <mark>مقیاس‌دهندهٔ خودکار</mark> (Auto-scaler). شلوغ که بشه خودش ظرفیت اضافه می‌کنه، خلوت که بشه جمعش می‌کنه. فقط <mark>۴ ثانیه</mark> طول می‌کشه بیدار بشه. سرور دستی همون لحظه آماده‌ست، ولی توی خلوتی هم خرجش رو می‌دی.','New part: the <mark>auto-scaler</mark>. It adds capacity when it’s busy and hands it back when it’s quiet. Catch: <mark>4 seconds</mark> to wake up. A manual server is ready instantly, but you pay for it in the quiet too.',onPart('ex')]]},
  {id:'quiet',talk:158,at:152,react:182,rps:35,mix:[6,1,1,2,0],forecast:35,say:()=>{const up=S.m.up||0,fa=n=>(''+n).replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d]);
   return [
   ['استوری تموم شد. اوج بعدی فقط <mark>۳۵ درخواست در ثانیه</mark>ست. ولی هرچی برای اوج خریدی هنوز <mark>خرج نگه‌داری</mark> داره: الان <mark>'+fa(up.toFixed(1))+' سکه در ثانیه</mark>.','Story’s over. Next peak is just <mark>35 requests a second</mark>. But everything you bought for the peak still charges <mark>upkeep</mark>: <mark>'+up.toFixed(1)+' coins a second</mark> right now.',()=>elRect('#forecast')],
   ['سرور اضافه رو <mark>بفروش</mark>، یا بذار مقیاس‌دهنده خودش جمع کنه. فقط حواست باشه شام دوباره شلوغه؛ همه رو نفروش.','<mark>Sell</mark> the spare servers, or let the auto-scaler fold its capacity away. Just don’t sell everything: dinner gets busy again.',()=>elRect('#dock')]]}},
  {id:'dinner',talk:188,at:194,react:220,rps:125,mix:[5,2,1,1,1],forecast:125,grant:90,say:[
   ['مشتری‌های تازه برای <mark>شام</mark> برگشتن. <mark>۵۰۰ تا رزرو</mark> داریم؛ سفارش، رسید، پیامک. اوج حدود <mark>۱۲۵ درخواست در ثانیه</mark>ست. این یکی رو از قبل می‌دونستیم.','The new crowd is back for <mark>dinner</mark>. <mark>500 bookings</mark>: orders, receipts, texts. Peak around <mark>125 requests a second</mark>. This one we saw coming.',onNode('a0')],
   ['آخرین موجه. ظرفیت رو روی همون <mark>۱۲۵</mark> نگه دار؛ بیشترش فقط خرجه.','Last surge. Keep capacity at that <mark>125</mark>. Anything above it is just cost.',()=>elRect('#forecast')]]}
 ],
 intro:[
  ['کافهٔ توئه: منو، عکس قهوه‌ها، رزرو میز. صبح خلوتیه. فعلاً.','Your café: menu, coffee photos, table bookings. Quiet morning. For now.',onNode('a0')],
  ['همهٔ قطعه‌های مرحلهٔ قبل هستن. این بار قبل از موج <mark>حساب</mark> می‌کنیم چقدر میان، بعد به همون اندازه می‌خریم.','Everything from last level is still here. This time we <mark>count</mark> who’s coming before we buy.',()=>elRect('#dock')],
  ['یه مشتری از قهوه‌اش <mark>استوری</mark> گذاشت. <mark>شروع</mark> رو بزن، ببینیم چی می‌شه.','A customer just posted their coffee. Hit <mark>Start</mark> and let’s see.',()=>elRect('#start'),()=>!paused]]
};

/* Level 3: the thundering herd. Traffic is calm until a goal, then it
   jumps tenfold in three seconds and falls again half a minute later.
   Nothing bought after the goal helps the goal: the auto-scaler wakes in
   4 s, the spike lands in 3. What eats the herd is one cached answer for
   everyone (cache + CDN) or a queue that parks the comments. The first
   goal comes with a live countdown the player shops against while the
   game keeps running; the second goal has no warning at all, so selling
   everything after the first goal is punished. Goal windows are measured
   (served vs lost) and quoted back: how many people saw the goal live. */
const LEVEL3={
 waves:1,duration:224,money:480,
 pay:.18,               // a free stream: viewers pay almost nothing
 open:['v','h','lb','cache','db','cdn','q','wk','ex'], // everything levels 1-2 taught
 start:{rps:45,mix:[6,1,1,2,0]},
 beats:[
  {id:'attack',talk:14,at:20,ramp:4,react:34,rps:120,mix:[6,1,.5,2.5,0],fall:{to:85,dur:8,hold:4},grant:160,fx:'attack',say:[
   ['حمله‌ست. توپ داره می‌ره سمت دروازه و همه دارن رفرش می‌کنن؛ ترافیک داره می‌پره بالا.','They’re attacking. The ball is heading for goal and everyone is refreshing; traffic is jumping.',onNode('users')],
   ['این تازه دست‌گرمیه. گل واقعی سه ثانیه‌ای میاد و هیچ‌کس فرصت خرید نداره. کش (cache) و CDN موج خوندن رو می‌خورن، صف کامنت‌ها رو عقب می‌ندازه. هر راهی می‌خوای بری، از الان.','This is just the warm-up. A real goal lands in three seconds and nobody gets to shop then. A cache and CDN eat the reading wave; a queue parks the comments. Pick a route now.',()=>elRect('#dock')]]},
  {id:'goal1',live:true,warn:8,talk:44,at:52,ramp:3,react:82,rps:240,mix:[4.5,1,.5,4,0],fall:{to:175,dur:16,hold:5},grant:260,fx:'goal',goal:true,say:[
   ['داره می‌ره تو گل... چند ثانیه بیشتر نداری! هرچی می‌خوای بخری الان بخر، بعدش دیره.','It’s going in… a few seconds, that’s all you get! Buy now or don’t bother.',()=>elRect('#matchbar')]]},
  {id:'var',talk:88,at:94,ramp:6,react:120,rps:170,mix:[7,.5,.5,2,0],grant:240,fx:'var',say:[
   ['داور رفت بازبینی (VAR). هیچ‌کس نمی‌ره؛ همه وایسادن ببینن گل قبوله یا نه.','The referee went to VAR. Nobody leaves; everyone is waiting to hear if the goal stands.',onNode('users')],
   ['این سکوت از خود گل بدتره: ترافیک نمی‌خوابه. چیزی رو نفروش؛ بازی هنوز تموم نشده.','This silence is worse than the goal: traffic won’t drop. Don’t sell anything; the match isn’t over.',()=>elRect('#dock')]]},
  {id:'goal2',live:true,talk:138,at:138,ramp:3,react:174,rps:300,mix:[4.5,1,1,1.5,2],fall:{to:170,dur:16,hold:5},fx:'goal',goal:true,say:[
   ['ضدحمله... گل دوم! این یکی رو خودم هم ندیدم میاد!','Counter-attack… second goal! Even I didn’t see that one coming!',()=>elRect('#matchbar')]]},
  {id:'final',talk:180,at:186,ramp:8,react:212,rps:80,mix:[6,1,1,2,0],fx:'final',say:[
   ['دقیقه‌های آخره. همه دارن خلاصه و جدول رو باز می‌کنن؛ یه موج کوچیک دیگه و تمومه.','Last minutes. Everyone is opening the highlights and the table; one small wave and we’re done.',onNode('users')]]}
 ],
 intro:[
  ['دربی، دقیقهٔ ۸۷، مساوی. سایت پخش زنده دست توئه؛ همه دارن نگاه می‌کنن و کامنت می‌ذارن.','Derby night, 87th minute, level. The live stream site is yours; everyone is watching and commenting.',onNode('users')],
  ['تا وقتی گل نشده ترافیک آرومه. گل که بشه، همه توی <mark>سه ثانیه</mark> با هم می‌ریزن رو سایت. اون لحظه دیگه وقت خرید نیست؛ ظرفیتِ قبل از گل مهمه.','While it’s level, traffic is calm. The second there’s a goal, everyone hits the site in <mark>three seconds</mark>. No shopping then; what matters is the capacity you had before the goal.',()=>elRect('#matchbar')],
  ['پولت کمه و همه‌چی رو نمی‌شه خرید. یه راه رو انتخاب کن و آماده باش. <mark>شروع</mark> رو بزن.','Money is tight and you can’t buy everything. Pick a route and be ready. Hit <mark>Start</mark>.',()=>elRect('#start'),()=>!paused]],
 lose:['سایت وسط گل خوابید. اشکالی نداره؛ این بار قبل از گل آماده باش.','The site went down mid-goal. That’s fine; this time be ready before it happens.']
};

/* Level 7, the story finale: the whole level is ONE boss fight. It combines the
   database mechanics of two endless bosses - Gone viral’s cache stampede and
   hot shard, Flash sale’s row locks and database crash - because the level is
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

/* every playable story level, by index; levels 4-6 join here as they are built */
const LEVELS_DEF={0:LEVEL1,1:LEVEL2,2:LEVEL3,6:LEVEL7};
const storyLevelDef=(level=S.level)=>LEVELS_DEF[level]||LEVEL1;
const storyPay=level=>(LEVELS_DEF[level]||LEVEL1).pay;
const faN=n=>(''+n).replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d]);

/* traffic right now: eases from the previous beat to the current one over 5 seconds.
   While a forecast is being shopped against (talk..at), the mix already shifts
   to the coming surge’s mix, so the capacity gauge prices the right traffic. */
function storyWave(){const L=storyLevelDef();if(L.boss)return L.wave();const B=L.beats;let i=-1;while(i+1<B.length&&S.t>=B[i+1].at)i++;
 const to=i<0?L.start:B[i],from=i<1?L.start:B[i-1],k=i<0?1:Math.min(1,(S.t-to.at)/(to.ramp??5)),mix=(a)=>a.mix.map(x=>x/10);
 const next=B[i+1],fc=next&&next.forecast&&S.t>=next.talk?mix(next):null;
 // a spike beat holds its peak, then falls to fall.to before the next beat:
 // the goal surge is three seconds up and half a minute down, not a plateau
 let rps=from.rps+(to.rps-from.rps)*k;
 if(to.fall&&S.t>to.at+(to.ramp??5)+to.fall.hold)
  rps=to.rps+(to.fall.to-to.rps)*Math.min(1,(S.t-to.at-(to.ramp??5)-to.fall.hold)/to.fall.dur);
 return{name:'',tip:'',q:1,rps,mix:fc||mix(to).map((x,j)=>mix(from)[j]+(x-mix(from)[j])*k)}}

function storySetup(level=0){
 const L=LEVELS_DEF[level]||LEVEL1;
 if(L.boss){Object.assign(S.L,L.build);
  Object.assign(S,{story:true,level,money:L.money,open:Object.keys(U),spent:0,next:0,reacted:0,est:null,
   hinted:false,crashed:false,ceilPrev:L.ceilPrev,ceil:L.ceilPrev,bossDone:false});return}
 Object.assign(S,{story:true,level,money:L.money,open:[...L.open],spent:0,next:0,reacted:0,hinted:false,crashed:false,
  est:L.beats.some(b=>b.forecast)?{forecast:0,mix:null,beat:null,armed:null,peak:0,peakCap:0,maxPeak:0,maxPeakCap:0,
   failedAt:0,servedAt:0,hpAt:100,bonus:0,upkeep:0,quietUpkeep:0,lastT:0,last:null}:null,
  match:L.beats.some(b=>b.goal)?{score:0,fired:{},goals:{},armed:null}:null})}

/* forecast bookkeeping: measure what the estimate actually did. Upkeep is
   integrated every tick; during a forecast beat’s surge the peak traffic,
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
 if(S.match){ // live-match beats: the clock never stops for a goal
  for(const x of B){
   if(x.goal&&S.t>=x.at&&S.t<x.at+24&&S.match.armed!=x.id){
    S.match.armed=x.id;S.match.goals[x.id]={servedAt:S.served,failedAt:S.failed,peak:0}}
   if(x.goal&&S.match.armed==x.id){
    const g=S.match.goals[x.id];g.peak=Math.max(g.peak,S.m.rps||0);
    if(S.t>=x.at+24){const sv=S.served-g.servedAt,fl=S.failed-g.failedAt;
     Object.assign(g,{served:sv,failed:fl,lostShare:fl/Math.max(1,sv+fl),seen:sv/Math.max(1,sv+fl)});
     S.match.armed=null}}
   if(x.fx&&!S.match.fired[x.id]&&S.t>=x.at){S.match.fired[x.id]=1;
    if(x.fx=='goal')S.match.score++;
    return{type:'fx',fx:x.fx,beat:x}}}}
 if(b&&S.t>=b.talk){S.next++;S.open.push(...b.open||[]);S.money+=b.grant||0;
  if(S.est&&b.forecast){S.est.forecast=b.forecast;S.est.mix=b.mix;S.est.beat=b.id}
  return{type:b.live?'live':'talk',beat:b}}
 if(r&&S.next>S.reacted&&S.t>=r.react){S.reacted++;estScore(r);return{type:'react',beat:r}}
 if(!S.hinted&&S.hp<50){S.hinted=true;return{type:'hint'}}
 if(S.t>=L.duration)return{type:'done'};
 return null}

/* what the match bar shows: clock (87:00 to 90+5 over the level), score,
   the live countdown before the first goal, and how many people saw the
   goals live so far (measured over the goal windows, not estimated) */
function matchInfo(){
 if(!S.match)return null;
 const L=storyLevelDef(),min=87+S.t/L.duration*8,mm=Math.floor(min),ss=Math.floor((min-mm)*60);
 const clock=(mm>90?'90+'+(mm-90):mm)+':'+String(ss).padStart(2,'0');
 const g1=L.beats.find(b=>b.warn),countdown=g1&&S.t>=g1.talk&&S.t<g1.at?Math.ceil(g1.at-S.t):0;
 let sv=0,fl=0;for(const id in S.match.goals){const g=S.match.goals[id];
  if(g.served!=null){sv+=g.served;fl+=g.failed}
  else if(S.match.armed==id){sv+=S.served-g.servedAt;fl+=S.failed-g.failedAt}}
 const phase=[...L.beats].reverse().find(b=>S.t>=b.at)?.id||'calm';
 return{clock,score:S.match.score,countdown,phase,seen:sv+fl>50?sv/(sv+fl):null}}
const goalLine=(id)=>{
 const g=S.match?.goals[id];if(!g||g.seen==null)return null;
 const seen=Math.round(g.seen*100),lost=Math.round(g.lostShare*100);
 return g.lostShare<.05
  ?['گل شد و سایت وایساد. از هر صد نفر، <mark>'+faN(seen)+' نفر</mark> گل رو زنده دیدن.','Goal, and the site held. <mark>'+seen+' of every hundred</mark> saw it live.',()=>elRect('#matchbar')]
  :g.lostShare<.2
  ?['گل شد، ولی از هر صد نفر <mark>'+faN(lost)+' نفر</mark> صفحهٔ خطا دیدن. اون سه ثانیه رو ظرفیتِ قبل از گل تعیین می‌کنه، نه خریدِ بعدش.','Goal, but <mark>'+lost+' of every hundred</mark> got an error page. Those three seconds are decided by the capacity you had before the goal, not what you buy after.',()=>elRect('#matchbar')]
  :['گل شد و سایت کم آورد: از هر صد نفر <mark>'+faN(lost)+' نفر</mark> گل رو ندیدن. موج سه ثانیه‌ای رو نمی‌شه وسطش خرید؛ باید از قبل آماده بود.','Goal, and the site folded: <mark>'+lost+' of every hundred</mark> missed it. A three-second wave can’t be bought mid-flight; you have to be ready before it.',()=>elRect('#matchbar')]};

/* Bit’s comment after the player has (or has not) acted. Level 2 reactions
   quote the measured estimate; level 3 reactions quote the measured goal
   windows — so the lesson is seen in numbers, not just said. */
function storyReact(id){const L=S.L,two=L.h>0&&L.lb>0;
 if(S.level==2){
  if(id=='attack')return L.cache&&L.cdn?['کش و CDN آماده‌ان. همه یه چیز می‌خوان: نتیجه. همون یه جواب رو به همه می‌دن و سرور نفس می‌کشه.','Cache and CDN are ready. Everyone wants one thing: the score. They hand that one answer to everyone, and the server breathes.',onNode('cache')]
   :L.q&&L.wk?['صف و ورکر آماده‌ان: کامنت‌ها چند ثانیه عقب می‌افتن تا پخش و نتیجه زنده بمونه.','Queue and worker are ready: comments wait a few seconds so the stream and the score stay live.',onNode('q')]
   :two?['سرورها آماده‌ان، ولی موج گل خوندنه، نه کار سنگین. ببینیم زور سرور به سه ثانیه می‌رسه یا نه.','Servers are ready, but a goal wave is reading, not heavy work. Let’s see if raw power survives three seconds.',onNode('lb')]
   :['هنوز آماده نیستی. گل که بشه، دیگه وقت خرید نیست.','You’re not ready yet. Once it’s a goal, there’s no time to shop.',onNode('a0')];
  if(id=='goal1'||id=='goal2')return goalLine(id)||['گل شد.','Goal.',()=>elRect('#matchbar')];
  if(id=='var')return['گل قبول شد! ۱–۰. چند دقیقهٔ آخره؛ هرچی داری نگه دار، ضدحمله خبر نمی‌کنه.','Goal stands! 1–0. A few minutes left; keep everything you have, a counter-attack doesn’t send a warning.',()=>elRect('#matchbar')];
  if(id=='final')return['سوت پایان نزدیکه و سایت هنوز سرپاست.','The final whistle is close and the site is still standing.',()=>elRect('#matchbar')];
 }
 if(S.level==1&&S.est?.last&&S.est.last.id==id){const e=S.est.last,fc=faN(e.forecast),pk=faN(e.peak),cp=faN(e.peakCap);
  if(id=='quiet')return e.verdict=='lean'
   ?['ساعت خلوت فقط <mark>'+faN(e.quietUpkeep)+' سکه</mark> خرج نگه‌داری داشت. ظرفیت اضافه نداشتی، پولش رو هم ندادی.','Quiet-hour upkeep: <mark>'+e.quietUpkeep+' coins</mark>. Nothing spare sitting around, nothing to pay for.',()=>elRect('#forecast')]
   :['توی خلوتی <mark>'+faN(e.quietUpkeep)+' سکه</mark> فقط خرج نگه‌داری دادی و هنوز ثانیه‌ای <mark>'+faN(e.upkeep.toFixed(1))+' سکه</mark> می‌دی. سروری که برای اوج خریدی، توی خلوتی هم پول می‌خواد.','You paid <mark>'+e.quietUpkeep+' coins</mark> of upkeep in the quiet, and you’re still paying <mark>'+e.upkeep.toFixed(1)+' coins a second</mark>. Servers bought for the peak don’t stop billing when it passes.',()=>elRect('#forecast')];
  if(e.verdict=='under')return['اوج واقعی <mark>'+pk+'</mark> بود، ظرفیتت <mark>'+cp+'</mark>. <mark>'+faN(e.failed)+' درخواست</mark> گم شد و سلامت <mark>'+faN(Math.max(0,e.hpDelta))+'</mark> تا کم شد. عدد رو داشتی؛ کم خریدی.','Real peak <mark>'+e.peak+'</mark>, your capacity <mark>'+e.peakCap+'</mark>. <mark>'+e.failed+' requests</mark> lost, health down <mark>'+Math.max(0,e.hpDelta)+'</mark>. You had the number and bought under it.',()=>elRect('#forecast')];
  if(e.verdict=='over')return['اوج واقعی <mark>'+pk+'</mark> بود، ظرفیتت <mark>'+cp+'</mark>. رد شد، ولی زیادی خریدی: خرج نگه‌داریت الان ثانیه‌ای <mark>'+faN(e.upkeep.toFixed(1))+' سکه</mark>ست و توی خلوتی هم ادامه داره.','Real peak <mark>'+e.peak+'</mark>, your capacity <mark>'+e.peakCap+'</mark>. It held, but you bought too much: upkeep is <mark>'+e.upkeep.toFixed(1)+' coins a second</mark> now, and it keeps running in the quiet.',()=>elRect('#forecast')];
  return['پیش‌بینی <mark>'+fc+'</mark>، اوج واقعی <mark>'+pk+'</mark>، ظرفیتت <mark>'+cp+'</mark>. فقط <mark>'+faN(e.failed)+' درخواست</mark> گم شد.'+(e.bonus?' <mark>'+faN(e.bonus)+' سکه</mark> پاداش صرفه‌جویی گرفتی.':''),'Forecast <mark>'+e.forecast+'</mark>, real peak <mark>'+e.peak+'</mark>, your capacity <mark>'+e.peakCap+'</mark>. Only <mark>'+e.failed+' requests</mark> lost.'+(e.bonus?' <mark>'+e.bonus+' coins</mark> back for sizing it right.':''),()=>elRect('#forecast')]}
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

const storyHint=()=>S.level==2?['سرنخ: همه یه چیز می‌خوان: نتیجه. کش (cache) و CDN همون یه جواب رو به همه می‌دن. مقیاس‌دهندهٔ خودکار چهار ثانیه طول می‌کشه بیدار بشه؛ موج گل سه ثانیه‌ست.','Hint: everyone wants one thing: the score. A cache and CDN hand that one answer to everyone. The auto-scaler needs four seconds to wake; the goal wave takes three.',onPart('cache')]
 :S.level==1&&S.est?.forecast?['سرنخ: ظرفیتت از اوج پیش‌بینی‌شده، <mark>'+faN(S.est.forecast)+'</mark>، کمتره. تا سبز شدن نوار بخر، نه بیشتر.','Hint: you’re under the forecast peak of <mark>'+S.est.forecast+'</mark>. Buy until the bar’s green, then stop.',()=>elRect('#forecast')]
 :({db:['سرنخ: گره‌ی کار <mark>دیتابیس</mark>ه. کمتر ازش بپرس، یا بزرگ‌ترش کن.','Hint: the <mark>database</mark> is the bottleneck. Ask it less, or make it bigger.',onNode('db')],
 queue:['سرنخ: صف تندتر پر می‌شه تا خالی. یه <mark>worker</mark> دیگه؟','Hint: the queue fills faster than it empties. Another <mark>worker</mark>?',onPart('wk')]})[S.cause]
 ||['سرنخ: <mark>سرور</mark> از پسِ کار برنمیاد. زورشو بیشتر کن، یا کارشو کم کن.','Hint: the <mark>server</mark> can’t keep up. Give it more power, or less to do.',onNode('a0')];

function storyResult(){
 const lost=S.failed/Math.max(1,S.served+S.failed);
 const goalLost=S.match?Object.values(S.match.goals).map(g=>g.lostShare??1):[];
 const stars=S.level==2?1+(S.hp>=70)+(S.hp>=90&&goalLost.length==2&&goalLost.every(x=>x<.05))
  :1+(S.hp>=70)+(S.hp>=90&&lost<.04);
 if(S.level==2&&S.match){const pct=Math.round(lost*100);
  const g1=S.match.goals.goal1,g2=S.match.goals.goal2;
  const seen=g=>g?.seen==null?'—':Math.round(g.seen*100),seenFa=g=>g?.seen==null?'—':faN(Math.round(g.seen*100));
  const both=g1&&g2&&g1.lostShare<.05&&g2.lostShare<.05;
  return{stars,lines:[
   [`سوت پایان! ۲–۰ بردیم و سایت هم برد. ${'⭐'.repeat(stars)}${'☆'.repeat(3-stars)}<br>سلامت ${faN(Math.ceil(S.hp))}، درخواستِ ازدست‌رفته ${faN(pct)}٪، خرج ${faN(S.spent)} سکه.`,
    `Full time! We won 2–0, and so did the site. ${'⭐'.repeat(stars)}${'☆'.repeat(3-stars)}<br>Health ${Math.ceil(S.hp)}, requests lost ${pct}%, ${S.spent} coins spent.`],
   [`گل اول رو از هر صد نفر <mark>${seenFa(g1)} نفر</mark> زنده دیدن، گل دوم رو <mark>${seenFa(g2)} نفر</mark>. اوج‌ها <mark>${faN(Math.round(g1?.peak||0))}</mark> و <mark>${faN(Math.round(g2?.peak||0))} درخواست در ثانیه</mark> بودن و هر دو توی سه ثانیه رسیدن.`,
    `The first goal was seen live by <mark>${seen(g1)} of every hundred</mark>, the second by <mark>${seen(g2)}</mark>. The peaks were <mark>${Math.round(g1?.peak||0)}</mark> and <mark>${Math.round(g2?.peak||0)} requests a second</mark>, and both landed in three seconds.`],
   both?['قبل از هر دو گل آماده بودی. جهش هم‌زمان (thundering herd) رو ظرفیتِ لحظهٔ قبل می‌گیره، نه خریدِ وسط موج.','You were ready before both goals. A thundering herd is caught by the capacity you already had, not by shopping mid-wave.']
    :lost>=.04?['یه جاهایی موج از ظرفیتت رد شد. دفعهٔ بعد قبل از گل آماده باش؛ وسط سه ثانیه هیچ خریدی به دادت نمی‌رسه.','The wave got past your capacity in places. Next time be ready before the goal; no purchase saves you inside three seconds.']
    :['سایت نخوابید، ولی یه عده گل رو از دست دادن. آماده بودن قبل از گل، همون فرق ستارهٔ سومه.','The site stayed up, but some people missed a goal. Being ready before it is exactly what the third star is for.']]}}

 if(S.level==6){const fa=n=>(''+n).replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d]),pct=Math.round(lost*100);
  return{stars,lines:[
   [`باس آخر شکست خورد! ${'⭐'.repeat(stars)}${'☆'.repeat(3-stars)}<br>سلامت ${fa(Math.ceil(S.hp))}، درخواستِ ازدست‌رفته ${fa(pct)}٪، حمله‌ی دفع‌شده ${fa(S.blocked)} تا.`,`The final boss is down! ${'⭐'.repeat(stars)}${'☆'.repeat(3-stars)}<br>Health ${Math.ceil(S.hp)}, requests lost ${pct}%, ${S.blocked} attacks blocked.`],
   ['چه شد و چرا: کش، قفل نوشتن، کلید داغ و افتادن دیتابیس رو یکی‌یکی رد کردی. داده‌ها حالا بین شاردها و ریجن‌ها پخشن و یه دیتابیس تنها دیگه گلوگاه نیست.','What happened: you survived the cache wipe, the write locks, the hot key and the database crash, one by one. The data now lives across shards and regions, so one database is no longer the bottleneck.']]}}

 if(S.level==1&&S.est){const e=S.est,pct=Math.round(lost*100);
  return{stars,lines:[
   [`کافه سرپا موند! ${'⭐'.repeat(stars)}${'☆'.repeat(3-stars)}<br>سلامت ${faN(Math.ceil(S.hp))}، درخواستِ ازدست‌رفته ${faN(pct)}٪، خرج ${faN(S.spent)} سکه.`,`The café stayed standing! ${'⭐'.repeat(stars)}${'☆'.repeat(3-stars)}<br>Health ${Math.ceil(S.hp)}, requests lost ${pct}%, ${S.spent} coins spent.`],
   [`بزرگ‌ترین اوج <mark>${faN(Math.round(e.maxPeak))} درخواست در ثانیه</mark> بود؛ ظرفیتت اون لحظه <mark>${faN(Math.round(e.maxPeakCap))}</mark>. پاداش صرفه‌جویی: <mark>${faN(e.bonus)} سکه</mark>. خرج نگه‌داری کل: <mark>${faN(Math.round(e.upkeep))} سکه</mark>، که <mark>${faN(Math.round(S.est.quietUpkeep))} تاش</mark> توی ساعت خلوت رفت.`,
    `Biggest peak: <mark>${Math.round(e.maxPeak)} requests a second</mark>, against capacity <mark>${Math.round(e.maxPeakCap)}</mark>. Savings bonus: <mark>${e.bonus} coins</mark>. Total upkeep: <mark>${Math.round(e.upkeep)} coins</mark>, <mark>${Math.round(e.quietUpkeep)}</mark> of it in the quiet hour.`],
   e.bonus>=60?['قبل هر موج حساب کردی و به همون اندازه خریدی. نه درخواست گم شد، نه توی خلوتی پول اضافه دادی. تخمین سرانگشتی (back-of-the-envelope) یعنی همین.','You counted before each surge and bought to match. No lost requests, no upkeep wasted in the quiet. That’s back-of-the-envelope estimation.']
    :lost>=.04?['ظرفیتت زیر اوج‌ها موند و درخواست گم شد. دفعهٔ بعد قبل از ادامه دادن نوار رو سبز کن.','Your capacity sat under the peaks and requests were lost. Next time, get the bar green before you continue.']
    :['سایت نخوابید، ولی ظرفیت اضافه‌ات خرج نگه‌داری ساخت. دفعهٔ بعد به اندازهٔ پیش‌بینی بخر و پاداش رو بگیر.','The site stayed up, but spare capacity billed you for it. Next time buy to the forecast and take the bonus.']]}}

 const fa=n=>(''+n).replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d]),pct=Math.round(lost*100),two=S.L.h>0&&S.L.lb>0;
 return{stars,lines:[
  [`حراج تموم شد! ${'⭐'.repeat(stars)}${'☆'.repeat(3-stars)}<br>سلامت ${fa(Math.ceil(S.hp))}، درخواستِ ازدست‌رفته ${fa(pct)}٪، خرج ${fa(S.spent)} سکه.`,`The sale is over! ${'⭐'.repeat(stars)}${'☆'.repeat(3-stars)}<br>Health ${Math.ceil(S.hp)}, requests lost ${pct}%, ${S.spent} coins spent.`],
  two?['چه شد و چرا: کار رو بین دو سرور پخش کردی، برای همین سوختنِ یکی سایت رو نخوابوند.','What happened: you split the work across two servers, so losing one didn’t take the site down.']
     :['چه شد و چرا: همه‌چیز روی یه سرور بود، برای همین وقتی سوخت سایت خوابید. دفعه‌ی بعد دو تا + load balancer رو امتحان کن.','What happened: everything ran on one server, so when it died the site did too. Next time try two and a load balancer.']]}}

export {LEVEL1,LEVEL2,LEVEL3,LEVEL7,LEVELS_DEF,closeInfo,matchInfo,onNode,onPart,onStat,storyHint,storyLevelDef,storyPay,storyReact,storyResult,storySetup,storyTick,storyWave};
