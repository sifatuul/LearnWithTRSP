# Learn with TRSP Reels — গাইডলাইন (v2: Telegram + Google Sheet)

ভিডিও থাকে **Telegram চ্যানেলে** আর তালিকা থাকে **Google Sheet-এ** (Date | Title | Video link)। সাইট Sheet থেকে তারিখ ধরে রিল দেখায় (#1, #2…)। রিভিউ, কারেকশন, অ্যাপ্রুভ, পোস্টেড — সবকিছু সাথে সাথে Sheet-এর সেই লাইনে লেখা হয়ে যায়।

| ফাইল | কাজ |
|---|---|
| `index.html` | পুরো ওয়েবসাইট (একটাই ফাইল), GitHub Pages-এ রাখবেন |
| `Code.gs` | Google Sheet → Extensions → Apps Script-এ পেস্ট করবেন (সাইটের Guide → Backend code-এও আছে) |

**আগের ভার্সন চালু করে থাকলে:** Apps Script-এর পুরো কোড নতুন `Code.gs` দিয়ে বদলান, `setup` আবার Run করুন, তারপর Manage deployments → New version → Deploy। আগের ডেটা থেকে যাবে, কলামগুলো নিজে থেকে নতুন নামে যোগ হবে।

**Videos শিটের কলাম:** Date · Title · Video link · Preview link · Series · Caption · Status · Version · Open corrections · Approved by · Posted by · Posted on · Facebook link · Views (total) · Views updated · Creator · Note for supervisor · Last update · Added by। এরপরের কলামগুলো সিস্টেমের, লুকানো থাকে; হাত দেবেন না। আপনি শুধু প্রথম তিনটা (চাইলে Series/Caption) লিখবেন, বাকিগুলো সাইট নিজে ভরে দেবে।

---

## সেটআপ (একবার)

> নিচের কাজগুলো একবারই করতে হবে (প্রায় ১৫ মিনিট, পুরো ফ্রি)। এর আগে সাইটে ঢোকা যাবে না।

### ধাপ ১ — Google Sheet ও ব্যাকএন্ড

1. [sheets.new](https://sheets.new) খুলে নতুন Sheet বানান, নাম দিন `TRSP Reels Database`।
2. **Extensions → Apps Script**। যা কোড আছে মুছে দিন, তারপর **Backend code** ট্যাবের কোড পেস্ট করে 💾 Save।
3. ⚙️ **Project Settings → Time zone** → `(GMT+06:00) Dhaka`।
4. ফাংশন লিস্ট থেকে `setup` বেছে **Run** চাপুন। পারমিশন চাইলে: Review permissions → আপনার অ্যাকাউন্ট → Advanced → Go to project → Allow।
5. Sheet-এ **Videos, Comments, Activity, Users** শিট তৈরি হবে। **Users** শিটে প্রত্যেকের Name, Role, PIN (৬ সংখ্যা) দিন। নমুনা PIN অবশ্যই বদলাবেন।

### ধাপ ২ — Web App চালু করা

1. **Deploy → New deployment** → ⚙️ → **Web app** → **Execute as: Me** · **Who has access: Anyone** → Deploy।
2. যে URL পাবেন (`https://script.google.com/macros/s/…/exec`) সেটা `index.html`-এর উপরের দিকে `API_URL: ''` লাইনে কোটেশনের মাঝে বসান।
3. কোড পরে বদলালে: **Manage deployments → ✏️ → Version: New version → Deploy**। তাহলে URL একই থাকবে।

### ধাপ ৩ — GitHub Pages

1. Repository-তে `index.html` রাখুন (GitHub Desktop → Commit → Push)।
2. **Settings → Pages** → Deploy from a branch → `main` / root → Save। লিংক পাবেন: `https://ইউজারনেম.github.io/repo-নাম/`

### ধাপ ৪ — Telegram নোটিফিকেশন

সব নোটিফিকেশন আসবে **শুধু Telegram-এ**, ইমেইলে কিছু যাবে না।

1. Telegram-এ `@BotFather` খুলে লিখুন `/newbot` → বটের নাম দিন (যেমন `TRSP Reels Bot`)। যে **token** দেবে সেটা কপি করুন।
2. Apps Script → ⚙️ **Project Settings → Script properties → Add script property**: নাম `TELEGRAM_BOT_TOKEN`, মান ওই token।
3. একই জায়গায় `SITE_URL` = আপনার GitHub Pages লিংক। তাহলে প্রতিটা নোটিফিকেশনে **“🔎 সাইটে খুলুন”** বাটন থাকবে, চাপলে সরাসরি ওই রিলটা খুলবে।
4. **প্রত্যেকের নিজের ফোনে:** প্রত্যেকে আপনার বট খুঁজে **Start** চাপবেন। তারপর `@userinfobot`-এ গিয়ে Start দিলে একটা **Id** নম্বর দেখাবে। সেটা Users শিটের **Telegram chat ID** কলামে বসান।
5. **অথবা পুরো টিমের একটা গ্রুপে:** একটা Telegram গ্রুপ বানিয়ে বটকে সেখানে যোগ করুন। গ্রুপে `@userinfobot`-কেও একবার যোগ করলে গ্রুপের ID দেখাবে (মাইনাস দিয়ে শুরু, যেমন `-1001234567890`)। সেটা Script property `TELEGRAM_GROUP_ID`-তে রাখুন, তারপর `@userinfobot`-কে গ্রুপ থেকে সরিয়ে দিন।
6. ঠিক আছে কিনা দেখতে Apps Script-এ `testTelegram` বেছে **Run** চাপুন। সবার কাছে একটা টেস্ট মেসেজ যাবে।

| মেসেজ | কে পাবেন |
|---|---|
| 🆕 নতুন রিল / 🔁 সংশোধিত রিল | Supervisor |
| ✏️ কারেকশন লাগবে (কী আর কোন সময়ে) | Creator |
| ✅ অ্যাপ্রুভ হয়েছে, পোস্টের জন্য রেডি | Social Media Manager ও Creator |
| 📢 পাবলিশ হয়েছে (কোথায়, লিংকসহ) | Creator ও Supervisor |
| 💬 কমেন্ট | বাকি দুজন |

প্রতিটা মেসেজে **▶️ ভিডিও** আর **🔎 সাইটে খুলুন** বাটন থাকে। কেউ মেসেজ না চাইলে Users শিটের **Notify** কলামে `no` লিখুন। গ্রুপ সেট করা থাকলে গ্রুপে সব মেসেজ যায়।

### ধাপ ৫ — চ্যানেল থেকে অটো-ইমপোর্ট (ঐচ্ছিক)

1. একই বটকে আপনার ভিডিওর চ্যানেলে **Admin** বানান।
2. Apps Script-এ `setupTelegramAutoImport` একবার Run করুন।
3. এরপর চ্যানেলে ভিডিও পোস্ট করলে ৫ মিনিটের মধ্যে Sheet-এ নতুন লাইন হবে (সাথে সাথে চাইলে সাইটে **Sync now**)। ক্যাপশনের **প্রথম লাইন হবে টাইটেল**, বাকিটা Caption।

### ⚡ গতি নিয়ে

- সাইট শেষবার দেখা ডেটা সাথে সাথে দেখায়, তারপর পেছনে আপডেট নেয়। তাই খোলার সাথে সাথেই দেখা যায়।
- Approve, কমেন্ট, Posted চাপলে স্ক্রিনে সাথে সাথে বদলায়। সেভ হয় পেছনে (উপরে “Saving…” দেখায়)। সেভ না হলে লাল নোটিশ দেখাবে আর আগের অবস্থায় ফিরে যাবে।
- প্রতি ২০ সেকেন্ডে সাইট শুধু ছোট্ট একটা “কিছু বদলেছে?” প্রশ্ন পাঠায়। বদলালে তবেই পুরো ডেটা আনে, আর সেটাও Google-এর ক্যাশ থেকে আসে।
- শুধু গত ৪৫ দিনের রিল আর এখনো পোস্ট না হওয়া রিল লোড হয়। পুরোনো পোস্ট করা রিল নিচে **Show older** বাটনে।
- সাইট Sheet-এ শুধু বদলানো ঘরগুলো লেখে। তাই আপনি Sheet-এ টাইপ করার সময় সাইট আপনার লেখা মুছে দেবে না।

> **নিরাপত্তা:** PIN ছাড়া সাইটের কোনো ডেটা পাওয়া যায় না, সব চেক Google-এর সার্ভারে হয়। Google Sheet নিজে শুধু আপনার কাছে থাকে, অন্য কারো সাথে শেয়ার করার দরকার নেই। তবে public Telegram চ্যানেলের ভিডিও যে কেউ চ্যানেলে গিয়ে দেখতে পারবে। এটা না চাইলে private চ্যানেল ব্যবহার করুন (তখন ভিডিও Telegram অ্যাপে দেখতে হবে)।


## সাইটের ভেতরে ভিডিও চালানো (Preview link)

Telegram শুধু **public চ্যানেলের ছোট ভিডিও** অন্য ওয়েবসাইটে চালাতে দেয়। Private চ্যানেলের (`t.me/c/…`) ভিডিও বা বড় ফাইল সাইটে চলবে না। এটা Telegram-এর নিয়ম, সাইট থেকে এড়ানো যায় না।

তাই Videos শিটের **Preview link** কলামে একই ভিডিওর একটা Google Drive বা YouTube লিংক দিন। তাহলে সাইটে সেটাই চলবে, আর Telegram লিংকটা থাকবে ডাউনলোডের জন্য। সাইট থেকেও দেওয়া যায়: রিল খুলে **Edit details → Preview link**।

- **Google Drive:** ভিডিও Drive-এ আপলোড → রাইট-ক্লিক → Share → General access: **Anyone with the link** → Copy link। আপলোডের পর Drive কয়েক মিনিট ভিডিও প্রসেস করে, তারপর চলবে।
- **YouTube:** Upload → Visibility: **Unlisted** → লিংক কপি। Unlisted ভিডিও লিংক ছাড়া কেউ খুঁজে পায় না। Shorts লিংকও চলে।

আগের Sheet-এ নতুন `Code.gs` বসালে **Preview link** কলাম নিজে থেকে একদম ডানে যোগ হবে। চাইলে টেনে Video link-এর পাশে আনতে পারেন; কলামের জায়গা বদলালেও সমস্যা নেই, সাইট কলামের নাম দেখে কাজ করে।


## Telegram ক্যাপশনে Drive লিংক → “ভিডিও দেখুন” বাটন

ভিডিও Telegram চ্যানেলে **ফাইল হিসেবে** পোস্ট করুন, আর ক্যাপশনের যেকোনো জায়গায় একই ভিডিওর Google Drive লিংক দিন। যেমন:

```
আপেক্ষিকতা ও বাস্তব জীবনে এর প্রয়োগ          ← প্রথম লাইন = Title
আমরা দৈনন্দিন জীবনে... #LearnWithTRSP       ← Caption
ভিডিও দেখুন: https://drive.google.com/file/d/…/view
```

- সাইট লিংকটা আলাদা করে **Preview link**-এ রাখে আর ক্যাপশন থেকে সরিয়ে দেয়, তাই পোস্ট করার ক্যাপশনে Drive লিংক থাকে না।
- রিলের কার্ডে সবুজ **“দেখুন”** চিপ, আর রিল খুললে **“ভিডিও দেখুন”** বাটন আসে। চাপলে Drive-এ ভিডিও নতুন ট্যাবে খোলে। সাইটের প্লেয়ারেও চলে।
- Telegram নোটিফিকেশনের **▶️ ভিডিও দেখুন** বাটনও এই Drive লিংক খোলে।
- লিংক দিতে ভুলে গেলে পরে পোস্টটা **Edit** করে লিংক যোগ করলেও চলবে, ৫ মিনিটের মধ্যে সাইটে আসবে।
- লিংকটা কোনো শব্দের পেছনে (hyperlink) দিলেও কাজ করবে।
- এটা চলে অটো-ইমপোর্ট (`setupTelegramAutoImport`) চালু থাকলে। হাতে Sheet-এ লাইন লিখলে Drive লিংক **Preview link** কলামে দিন, অথবা Caption-এ রাখুন, সাইট সেখান থেকেও নিয়ে নেবে।
- Drive ফাইলের শেয়ার অবশ্যই **Anyone with the link** হতে হবে।

## লগইন

লগইন পেজে আগে নিজের রোল বেছে নিন (**Creator / Supervisor / Social Media Manager**), তারপর PIN। রোল আর PIN না মিললে ঢোকা যাবে না। Users শিটে Social Media Manager-এর Role ঘরে `poster` বা `Social Media Manager` যেকোনোটা লিখলেই চলবে।


## বেতন (Salary) ট্র্যাকিং

**হিসাবের নিয়ম**

- **রিলের টাকা:** যে মাসে রিল **প্রথমবার Approve** হয়, সেই মাসে একবার। পরে Reopen করে আবার Approve করলেও দ্বিতীয়বার গোনা হয় না।
- **ভিউয়ের টাকা:** Creator-এর এ যাবৎ পোস্ট হওয়া সব রিল **ওই মাসে** যত নতুন ভিউ পেয়েছে, তার যোগফল ÷ ১০০০ × রেট। কোনো রিল নভেম্বরে ২০,০০০ আর ডিসেম্বরে আরও ১০,০০০ ভিউ পেলে নভেম্বরে ২০,০০০, ডিসেম্বরে ১০,০০০ গোনা হয়।
- মোট = Approve হওয়া রিল × রিলের রেট + মাসের ভিউ ÷ ১০০০ × ভিউয়ের রেট।

**কে কী দেখে**

| | Salary দেখা | রেট বদলানো | Excel ডাউনলোড |
|---|---|---|---|
| Supervisor | সবার | হ্যাঁ | হ্যাঁ |
| Creator | শুধু নিজের | না | নিজের |
| Social Media Manager | না | না | না |

**Social Media Manager-এর জন্য নিয়ম:** Mark as posted করার সময় **Facebook রিলের লিংক বাধ্যতামূলক**। লিংক না দিলে বা অন্য কোনো লিংক দিলে সাবমিট হবে না। এই লিংক থেকেই ভিউ গোনা হয়। `facebook.com/reel/…`, `facebook.com/…/videos/…`, `fb.watch/…` আর share লিংক চলবে।

**ভিউ কীভাবে গোনা হয় — দুটো পদ্ধতি**

Supervisor **Salary → How views are counted** থেকে বেছে নেবেন। শুরুতে **Monthly file upload** চালু থাকে।

**১. Monthly file upload (ডিফল্ট)** — পেজে অ্যাক্সেস না থাকলেও চলে।

1. মাস শেষ হলে (১–৩ তারিখে) Social Media Manager **business.facebook.com → TRSP পেজ → Insights → Content** খুলবেন।
2. তারিখ **Custom** দেবেন: শুরু = প্রথম রিল পোস্টের দিন, শেষ = মাসের শেষ দিন। এতে আগের মাসের রিলগুলোও আসবে।
3. **Export data → CSV বা Excel** চেপে ফাইল নামিয়ে Supervisor-কে পাঠাবেন।
4. Supervisor **Salary → সঠিক মাস → Choose CSV / Excel** দিয়ে ফাইলটা দেবেন। সাইট নিজে লিংক বা Post ID দেখে প্রতিটা লাইন রিলের সাথে মিলিয়ে দেখাবে। না মিললে হাতে বেছে দিন।
5. ফাইলের সংখ্যা Facebook-এ দেখানো মোট ভিউয়ের সমান হলে **Total so far**, শুধু ওই মাসের হলে **This month only** → **Save views**।

Facebook-এর ফাইল না পেলে **Template** নামিয়ে প্রতিটা রিলের মোট ভিউ হাতে লিখে আপলোড করা যায়। আগের মাসের ফাইল আপলোড না হলে Supervisor-এর পাতার উপরে লাল লেখায় মনে করিয়ে দেবে। Meta Business Suite-এর মেনুর নাম একটু ভিন্ন হতে পারে; দরকার শুধু রিলের **লিংক বা Post ID** আর **Views/Plays** কলামওয়ালা একটা ফাইল।

**২. Automatic** — পেজের Insights অনুমতি লাগে।

1. পেজ অ্যাডমিন **Meta Business Suite → Settings → People / Business assets → Pages** থেকে Creator (বা Social Media Manager)-কে **Insights / View performance** অনুমতি দেবেন।
2. যিনি অনুমতি পেলেন: developers.facebook.com/apps → **Create app** (Business) → **Graph API Explorer** → permission `pages_show_list`, `pages_read_engagement`, `read_insights` → **Generate Access Token** → **Extend Access Token** → Explorer-এ `me/accounts` → TRSP পেজের `access_token` কপি।
3. **Creator-কে পাঠাবেন শুধু এই Page access token**, প্রাইভেট মেসেজে। Creator নিজে অনুমতি পেলে কাউকে কিছু পাঠাতে হবে না।
4. Creator: Apps Script → Script properties → `FB_PAGE_TOKEN` = token।
5. Supervisor: Salary → **Automatic** → **Update views now** → কয়েকটা সংখ্যা Facebook-এর সাথে মিলিয়ে নিন। এরপর প্রতি ৩ দিনে আর মাসের ১ তারিখে ভিউ নিজে থেকে আপডেট হবে।

যেকোনো সময় আবার Monthly file upload-এ ফিরে আসা যায়, কোনো ডেটা হারায় না। পোস্ট করা রিলে **Save views** দিয়ে হাতে ভিউ লেখার উপায়ও দুই পদ্ধতিতেই থাকে। সব গণনা জমা থাকে Sheet-এর **Views** শিটে।

**সেটআপ**

1. Apps Script-এর কোড নতুন `Code.gs` দিয়ে বদলান → Save।
2. **`setup` আবার একবার Run করুন।** এতে Views শিট আর রাতের টাইমার তৈরি হবে। আগের ডেটা থাকবে।
3. **Manage deployments → ✏️ → New version → Deploy।**
4. Supervisor হিসেবে ঢুকে **Salary → রেট দিন → Save rates।**

**মাস শেষে:** Salary → মাস বেছে নিন → **Download Excel**। ফাইলে তিনটা শিট থাকে: **Payment** (সূত্রসহ; B5/B6-এ রেট বদলালে সব যোগফল বদলায়), **Approved reels**, **Views**।

**একাধিক Creator:** রিল খুলে **Edit details → Creator** থেকে Supervisor ঠিক করে দেবেন। Creator একজন হলে সব রিল নিজে থেকেই তাঁর নামে যায়।

---

## প্রতিদিনের ব্যবহার

> তিন ধরনের মানুষ এই সাইটে কাজ করবেন: **Creator** (ভিডিও বানান), **Supervisor** (রিভিউ করেন) আর **Social Media Manager** (পেজে পোস্ট করেন)। প্রত্যেকের আলাদা PIN; PIN দিয়ে ঢুকলেই সাইট বুঝে যায় কে কী করতে পারবে।

### 🎬 Creator — ভিডিও জমা দেওয়া (Telegram + Google Sheet)

1. ভিডিও Telegram চ্যানেলে পোস্ট করুন।
2. পোস্টে রাইট-ক্লিক (মোবাইলে চেপে ধরে) → **Copy Post Link**। লিংক দেখতে হবে এমন: `https://t.me/channel/123`
3. Google Sheet-এর **Videos** শিটে নতুন লাইনে লিখুন: **Date** (যেমন `2026-12-14`), **Title**, **Video link**। চাইলে Series, Caption, Note-ও দিন।
4. ব্যস। কয়েক সেকেন্ডের মধ্যে সাইটে সেই তারিখের নিচে #1, #2… হিসেবে চলে আসবে, আর Sheet-এ Status নিজে থেকে “In review” হয়ে যাবে।
5. সাইট থেকেও যোগ করা যায়: **Submit reel** → লিংক পেস্ট। এটাও Sheet-এ নতুন লাইন হিসেবে উঠে যায়।
6. কারেকশন এলে সাইটে লাল (**Needs correction**) দেখাবে। Sheet-এর **Open corrections** কলামেও লেখাগুলো দেখা যাবে, সময়সহ (যেমন `1) [0:12–0:18] বানান ভুল`)।
7. ঠিক করে নতুন ভিডিও চ্যানেলে পোস্ট করুন। তারপর রিল খুলে **Fix & re-upload**-এ নতুন লিংক দিন → **Send v2 for review**। Sheet-এর লিংক আর Version নিজে থেকে বদলে যাবে।

### ✅ Supervisor — রিভিউ করা

1. **My queue**-তে হলুদ (**In review**) রিলগুলো দেখাবে। রিল খুললে Telegram প্লেয়ারে ভিডিও চলবে।
2. ঠিক থাকলে **Approve this reel** দিন।
3. কারেকশন লাগলে লিখুন কী বদলাতে হবে। কোন অংশে সমস্যা, সেটা প্লেয়ারে যে সময় দেখায় তা From/To ঘরে লিখুন (যেমন `0:12`)। তারপর **Send correction**।
4. কিবোর্ডে ← → দিয়ে আগের বা পরের রিলে যাওয়া যায়। প্রতিদিনের পাশে **Summary** চাপলে দিনের রিপোর্ট কপি হয়।

### 📢 Social Media Manager — পোস্ট করা

1. **My queue**-তে সবুজ (**Approved**) রিল দেখাবে।
2. **Download from Telegram** চাপলে পোস্টটা Telegram-এ খুলবে, সেখান থেকে ডাউনলোড করুন। **Copy caption** দিয়ে ক্যাপশন কপি করুন।
3. কোথায় পোস্ট করলেন টিক দিন → **Mark as posted**। Sheet-এ Status “Posted”, Posted by আর Posted on লেখা হয়ে যাবে।

### 🎨 রঙের মানে

- হলুদ In review · লাল Needs correction · সবুজ Approved · নীল Posted

> **Sheet থেকেও কাজ করা যায়:** Status কলামের ড্রপডাউন থেকে হাতে বদলালে সাইটেও বদলে যাবে। টাইটেল বা ক্যাপশন Sheet-এ ঠিক করলে সাইটেও আপডেট হবে।

> **Telegram প্লেয়ার নিয়ে:** ভিডিও দেখা যাবে শুধু **public চ্যানেলের** পোস্টে। Private চ্যানেলের (`t.me/c/…`) ভিডিও সাইটের ভেতরে চলবে না, “Watch in Telegram” বাটনে চেপে Telegram অ্যাপে দেখতে হবে। খুব বড় ভিডিও হলে Telegram-এর ওয়েব প্লেয়ারও কখনো কখনো “View in Telegram” দেখায়। তখন রিভিউয়ের জন্য ছোট কপি (৭২০p) পোস্ট করলে সাইটেই চলবে।

---

## সমস্যা হলে
| সমস্যা | সমাধান |
|---|---|
| Sheet-এ লাইন লিখলাম, সাইটে আসছে না | Video link ঘরে লিংক আছে কিনা দেখুন। সাইটে Refresh (⟳) চাপুন। |
| “Cannot reach the server” | `API_URL` ঠিক আছে কিনা দেখুন, আর Deployment-এর access **Anyone** কিনা দেখুন। |
| “Wrong PIN” | Users শিটে PIN আর Role-এর বানান মিলিয়ে দেখুন (`creator` / `supervisor` / `poster`)। |
| Telegram-এ মেসেজ আসছে না | `testTelegram` Run করুন। সবাই বটে **Start** চেপেছেন কিনা আর chat ID ঠিক আছে কিনা দেখুন। গ্রুপ হলে বট গ্রুপের সদস্য কিনা দেখুন। |
| ভিডিও সাইটে চলে না | **Preview link**-এ Drive বা YouTube লিংক দিন। Drive হলে শেয়ার “Anyone with the link” কিনা আর ভিডিও প্রসেস শেষ হয়েছে কিনা দেখুন। |
| তারিখ ভুল দেখাচ্ছে | Date ঘরে `2026-12-14` লিখুন, অথবা ঘরে ডাবল-ক্লিক করে ক্যালেন্ডার থেকে বেছে নিন। Apps Script-এর Time zone Dhaka কিনা দেখুন। |
| কোড বদলালাম, কাজ করছে না | Manage deployments → New version → Deploy করুন। |
