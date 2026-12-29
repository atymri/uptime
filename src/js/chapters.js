/* chapters.js: story structure based on System Design Interview, volumes 1-2.
   Only chapter 1 is playable. Later chapters stay locked until every level in
   them is actually built; listing a chapter here never opens unfinished work. */
const CHAPTERS=[
 {id:'first-shift',volume:1,book:[1,3],levels:7,open:true,art:'scale'},
 {id:'numbers',volume:1,book:[4,8],levels:5,open:false,art:'hash',catalog:[
  {book:4,title:['ربات‌ها صف رو دور زدن','Bots skipped the line'],mechanic:['محدودکنندهٔ نرخ: سطل توکن و پنجرهٔ لغزان','Rate limiter: token bucket and sliding window']},
  {book:5,title:['یه سرور رفت، همه‌چیز جابه‌جا شد','One server left, everything moved'],mechanic:['هش سازگار و گره مجازی','Consistent hashing and virtual nodes']},
  {book:6,title:['سه نسخه، سه جواب مختلف','Three copies, three answers'],mechanic:['ذخیرهٔ کلید-مقدار، Quorum و تکثیر','Key-value store, quorum and replication']},
  {book:7,title:['دو سفارش، یه شماره','Two orders, one number'],mechanic:['شناسهٔ Snowflake و انحراف ساعت','Snowflake IDs and clock skew']},
  {book:8,title:['لینک کوتاه شد، دردسر بلند','Short link, long trouble'],mechanic:['کوتاه‌کنندهٔ URL و کش خواندن','URL shortener and read cache']}]},
 {id:'one-post',volume:1,book:[9,13],levels:5,open:false,art:'fanout',catalog:[
  {book:9,title:['خزنده اومد، سایت خوابید','The crawler came, the site slept'],mechanic:['مرز خزش و ادب خزنده','Crawler frontier and politeness']},
  {book:10,title:['پیامک رسید، سه بار رسید','The text arrived, three times'],mechanic:['کانال اعلان و صف پیام مرده','Notification channels and dead-letter queue']},
  {book:11,title:['سلبریتی پست گذاشت','A celebrity posted'],mechanic:['Fan-out هنگام نوشتن، خواندن و ترکیبی','Write, read and hybrid fan-out']},
  {book:12,title:['آنلاین بود، ولی جواب نداد','Online, but not answering'],mechanic:['حضور کاربر و همگام‌سازی آفلاین','Presence and offline sync']},
  {book:13,title:['تایپ کردی «س»، سرور لرزید','You typed “s”, the server shook'],mechanic:['Trie و پیشنهادهای Top-K','Trie and top-K suggestions']}]},
 {id:'big-file',volume:1,book:[14,16],levels:4,open:false,art:'video',catalog:[
  {book:14,title:['ویدیو آپلود شد، صف رندر ترکید','Video uploaded, render queue burst'],mechanic:['خط لولهٔ تبدیل ویدیو و صف کار','Transcoding pipeline and job queue']},
  {book:14,title:['همه همزمان پلی زدن','Everyone pressed play'],mechanic:['CDN، سپر مبدأ و پخش تکه‌ای','CDN, origin shield and chunked playback']},
  {book:15,title:['فایل رو دو جا ویرایش کردی','You edited the file in two places'],mechanic:['تکه‌بندی، حذف تکراری و حل تعارض نسخه','Chunking, deduplication and version conflicts']},
  {book:16,title:['مصاحبه‌گر گفت: از اول طراحی کن','The interviewer said: design it again'],mechanic:['باس جمع‌بندی جلد ۱','Volume 1 synthesis boss']}]},
 {id:'location',volume:2,book:[1,3],levels:3,open:false,art:'map',catalog:[
  {book:1,title:['نزدیک‌ترین پیتزا، دورترین سرور','Nearest pizza, farthest server'],mechanic:['Geohash، Quadtree و نمایهٔ مکانی','Geohash, quadtree and spatial index']},
  {book:2,title:['دوستت نزدیکه، لوکیشنش قدیمیه','Your friend is near, their location is old'],mechanic:['نمونه‌برداری لوکیشن و Pub/Sub مکانی','Location sampling and spatial pub/sub']},
  {book:3,title:['ترافیک عوض شد، نقشه نفهمید','Traffic changed, the map missed it'],mechanic:['کش کاشی نقشه و مسیریابی','Map tile cache and routing']}]},
 {id:'queue-alarm',volume:2,book:[4,6],levels:3,open:false,art:'queue',catalog:[
  {book:4,title:['پیام رفت، ولی نرسید','The message left, but never arrived'],mechanic:['پارتیشن لاگ و گروه مصرف‌کننده','Log partitions and consumer groups']},
  {book:5,title:['داشبورد سبز بود، سایت خوابیده بود','Dashboard green, site down'],mechanic:['متریک، کاهش نمونه و هشدار','Metrics, downsampling and alerting']},
  {book:6,title:['یه کلیک، هزار بار شمرده شد','One click, counted a thousand times'],mechanic:['تجمیع جریانی و رویداد دیررس','Stream aggregation and late events']}]},
 {id:'saved',volume:2,book:[7,10],levels:4,open:false,art:'storage',catalog:[
  {book:7,title:['اتاق آخر رو دو نفر گرفتن','Two people took the last room'],mechanic:['قفل موجودی با TTL و Idempotency','Inventory holds with TTL and idempotency']},
  {book:8,title:['ایمیل رفت توی اسپم','The email landed in spam'],mechanic:['اعتبار فرستنده و Failover ایمیل','Sender reputation and email failover']},
  {book:9,title:['فایل هست، تکه‌اش نیست','The file exists, a chunk does not'],mechanic:['آپلود چندتکه و Erasure Coding','Multipart upload and erasure coding']},
  {book:10,title:['رتبه اول عوض شد، جدول نه','First place changed, the table did not'],mechanic:['Sorted Set و شارد رتبه‌بندی','Sorted sets and leaderboard shards']}]},
 {id:'money',volume:2,book:[11,13],levels:3,open:false,art:'exchange',catalog:[
  {book:11,title:['پول کم شد، سفارش ثبت نشد','Money taken, order missing'],mechanic:['دفترکل دوطرفه و Idempotency پرداخت','Double-entry ledger and payment idempotency']},
  {book:12,title:['موجودی دو جا، حقیقت یه جا','Balance in two places, truth in one'],mechanic:['سازگاری موجودی کیف پول','Wallet balance consistency']},
  {book:13,title:['بازار باز شد، سفارش‌ها ریختن','Market opened, orders poured in'],mechanic:['دفتر سفارش، موتور تطبیق و کنترل ریسک','Order book, matching engine and risk control']}]},
];
const chapterLevels=()=>CHAPTERS.reduce((n,c)=>n+c.levels,0);
export {CHAPTERS,chapterLevels};
