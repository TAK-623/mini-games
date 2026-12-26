// しおり団の書庫の中身（画面に触らない計算）。
// 流れ：調査でネタが増える → 執筆でネタが本になり床に積まれる → 整理で棚に並び、コインになる。

export const JOBS = [
  { id: "research", name: "調査" },
  { id: "write", name: "執筆" },
  { id: "tidy", name: "整理" },
];

/** 団員。apt は仕事ごとの得意さ */
export const MEMBERS = [
  { id: "tobira", name: "トビラ", color: "#e2574c", cost: 0, job: "research", apt: { research: 1, write: 1, tidy: 1 }, about: "団長。なんでもひと通りこなす", says: ["さあ、開館の時間だよ", "困ったら、いちばん遅い仕事を見るんだ", "扉はいつも開けておこう"] },
  { id: "hanagire", name: "ハナギレ", color: "#e58fb1", cost: 0, job: "write", apt: { research: 0.8, write: 1.6, tidy: 0.6 }, about: "書き出すと止まらない物書き", says: ["書き出しが決まれば、もう勝ちです", "締め切りは友だち。たぶん", "あと1行だけ……"] },
  { id: "koguchi", name: "コグチ", color: "#4aa3a2", cost: 0, job: "tidy", apt: { research: 0.6, write: 0.8, tidy: 1.6 }, about: "背表紙がそろうと機嫌がいい", says: ["背の順、色の順、五十音順。迷います", "床は棚ではありません", "その本、さっきまでここに……"] },
  { id: "mikaeshi", name: "ミカエシ", color: "#7b8ee0", cost: 80, job: "research", apt: { research: 1.8, write: 0.6, tidy: 0.8 }, about: "気になったら最後まで調べる", says: ["出どころを確かめましょう", "調べものの途中で、別の調べものが増えました", "要確認、が3件あります"] },
  { id: "nodo", name: "ノド", color: "#e5a53b", cost: 1500, job: "write", apt: { research: 1.4, write: 1.4, tidy: 0.4 }, about: "話し好き。片づけは苦手", says: ["いい話を聞いちゃった！", "片づけは、明日のぼくがやる", "これ、本になるよ！"] },
  { id: "okuzuke", name: "オクヅケ", color: "#8a6fb0", cost: 25000, job: "tidy", apt: { research: 0.5, write: 1.4, tidy: 1.4 }, about: "最後の仕上げを引き受ける", says: ["日付を入れて、おしまい", "終わり方が大事なのです", "戸締まり、よし"] },
];

/** 設備。cost は最初の値段、grow は1段ごとの値上がり */
export const TOOLS = [
  { id: "lens", name: "大きな虫めがね", job: "research", cost: 20, grow: 1.95, about: "調査が4分の1速くなる" },
  { id: "pen", name: "すべる万年筆", job: "write", cost: 20, grow: 1.95, about: "執筆が4分の1速くなる" },
  { id: "ladder", name: "車輪つきはしご", job: "tidy", cost: 20, grow: 1.95, about: "整理が4分の1速くなる" },
  { id: "desk", name: "広い作業机", cost: 35, grow: 2.1, max: 12, about: "ネタと積み本を置ける数が1.6倍" },
  { id: "lamp", name: "夜なべランプ", cost: 60, grow: 3.2, max: 6, about: "留守番できる時間が1時間のびる" },
];

export const RANKS = [
  { need: 0, name: "みかん箱の本棚" },
  { need: 30, name: "窓ぎわの本棚" },
  { need: 200, name: "町かどの書庫" },
  { need: 1500, name: "石づくりの書庫" },
  { need: 10000, name: "時計塔の書庫" },
  { need: 80000, name: "雲の上の大書庫" },
];

/** 珍本。並べた冊数が増えると、順番はばらばらに見つかる */
export const RARES = [
  ["空白だけの表 全8巻", "開いても開いても、ます目しかない"],
  ["同期を待ちながら", "主人公は最後まで、雲を見上げている"],
  ["写しの写し 2", "1より先に2が出た"],
  ["あとで読む大全", "まだだれも読んでいない"],
  ["最終版の最終版", "続編が3冊ある"],
  ["探しものはその棚です", "その棚がどれかは書いていない"],
  ["消したはずの一行", "索引にだけ残っている"],
  ["重要", "全ページに付せんが貼られている"],
  ["新しいフォルダ", "中には、新しいフォルダが入っている"],
  ["片づけの科学", "机のいちばん下から見つかった"],
  ["三日坊主の歩き方", "4章から白紙"],
  ["名前をつけ忘れた本", "背表紙に「無題」とある"],
  ["目次の目次", "本文にたどり着けない"],
  ["昼寝の技術", "著者は執筆中に眠った"],
  ["だいたい合っている地図", "北はだいたい上"],
  ["猫が踏んだ原稿", "「ｋｋｋｋｋ」の解釈をめぐり学説が割れる"],
  ["深夜のひらめき集", "朝に読むと意味がわからない"],
  ["正しい付せんの剥がし方", "付せんだらけで読めない"],
  ["戻るボタンの歴史", "最後のページから始まる"],
  ["この本の取扱説明書", "本書が先か、説明書が先か"],
];

const BASE = 0.25; // 得意さ1の団員が1秒にこなす仕事
const TOOL_POWER = 1.25;
const LEVEL_POWER = 0.08;
const RARE_BONUS = 0.03;
export const AWAY_SPEED = 0.3; // 留守番中は、のんびり働く
const EVENT_GAP = [80, 170];

/** 事件。効果は「いまの速さで何秒ぶん」で決まるので、進んでも釣り合いが変わらない */
export const EVENTS = [
  { id: "copies", title: "番号つきの写しが大発生", text: "『料理の本 2』『料理の本 3』……。中身はほとんど同じらしい。", options: [
    { label: "見比べて1冊にまとめる", hint: "床の本がなくなり、半分が棚へ", run: (s) => { const n = s.pile; s.pile = 0; shelve(s, n / 2); return "見比べたら、違いは表紙の汚れだけだった。"; } },
    { label: "ぜんぶ棚に入れる", hint: "床の本がすべて棚へ。調査の速さが1分間だけ半分", run: (s) => { const n = s.pile; s.pile = 0; shelve(s, n); boost(s, "research", 0.5, 60); return "棚は埋まった。探しものは見つからなくなった。"; } }] },
  { id: "cloud", title: "雲の配達便が止まった", text: "本を運ぶ雲が、空の同じところで動かない。", options: [
    { label: "配達員を起こし直す", hint: "コインを使い、1分みんな1.5倍", cost: 25, run: (s) => { boost(s, "all", 1.5, 60); return "「寝てません」と言いながら、雲は動きだした。"; } },
    { label: "気長に待つ", hint: "ネタが増える。執筆の速さが1分間だけ半分", run: (s) => { addIdeas(s, 60); boost(s, "write", 0.5, 60); return "雲を眺めていたら、考えごとがはかどった。"; } }] },
  { id: "blanks", title: "表が空白でふくらんだ", text: "8割が空白の表が、机からはみ出している。", options: [
    { label: "空白だけ抜く", hint: "本が棚へ。整理の速さが1分間だけ半分", run: (s) => { shelve(s, 50 * flow(s)); boost(s, "tidy", 0.5, 60); return "抜いた空白は、袋に入れて裏庭へ。"; } },
    { label: "「余白の美」として展示", hint: "コインが増える", run: (s) => { coins(s, 35); return "評判は上々。だれも意味は聞かなかった。"; } }] },
  { id: "nap", title: "夜の当番が寝ていた", text: "朝までに終わるはずの仕事が、そのまま残っている。", options: [
    { label: "そっと毛布をかける", hint: "1分半、みんな1.3倍", run: (s) => { boost(s, "all", 1.3, 90); return "起きた当番は、いつもの倍はたらいた。"; } },
    { label: "起こして一緒に片づける", hint: "本が棚へ", run: (s) => { shelve(s, 30 * flow(s)); return "「目を閉じて考えていました」とのこと。"; } }] },
  { id: "merchant", title: "旅の本屋が来た", text: "「変わったネタがあれば買いますよ」", options: [
    { label: "ネタをぜんぶ売る", hint: "ネタがなくなり、コインになる", run: (s) => { s.coins += s.ideas * bookValue(s) * 1.2; s.ideas = 0; return "メモ帳がすっかり軽くなった。"; } },
    { label: "旅の話を聞く", hint: "ネタが増える", run: (s) => { addIdeas(s, 90); return "話は長かったが、当たりが多かった。"; } }] },
  { id: "wind", title: "ひらめきの風", text: "窓から、いい風が吹いてきた。", options: [
    { label: "窓を全開にする", hint: "ネタ帳がいっぱいに", run: (s) => { s.ideas = capOf(s); return "書きとめるのが追いつかない。"; } },
    { label: "その勢いで書く", hint: "1分、執筆が2倍", run: (s) => { boost(s, "write", 2, 60); return "ペン先から煙が出ている気がする。"; } }] },
  { id: "picture", title: "大きすぎる絵が届いた", text: "重さで床がきしんでいる。", options: [
    { label: "小さく描き直す", hint: "1分、整理が2倍", run: (s) => { boost(s, "tidy", 2, 60); return "軽くなった。だれも違いに気づかない。"; } },
    { label: "入口に飾る", hint: "コインが増える", run: (s) => { coins(s, 35); return "扉が半分しか開かなくなった。"; } }] },
  { id: "critic", title: "辛口の書評家が来た", text: "「自信作はどれかね」", options: [
    { label: "自信作を見せる", hint: "半々で大当たり。外れると執筆が鈍る", run: (s, rnd) => { if (rnd() < 0.5) { coins(s, 120); return "「……続きはあるのかね」。大当たりだ！"; } boost(s, "write", 0.6, 60); return "赤ペンが止まらない。みんな落ちこんだ。"; } },
    { label: "お茶を出す", hint: "コインが少し増える", run: (s) => { coins(s, 30); return "お茶の評価は星5つだった。"; } }] },
  { id: "cat", title: "積んだ本の上で猫が寝ている", text: "下の本が必要なのに、とても気持ちよさそうだ。", options: [
    { label: "起こさない", hint: "見物客でコイン増。整理の速さが1分間だけ半分", run: (s) => { coins(s, 65); boost(s, "tidy", 0.5, 60); return "猫が目当ての来館者が列を作った。"; } },
    { label: "日なたに寝床を作る", hint: "本が棚へ", run: (s) => { shelve(s, 30 * flow(s)); return "寝床は無視されたが、本からは降りてくれた。"; } }] },
];

export const toolOf = (id) => TOOLS.find((t) => t.id === id);
export const memberOf = (id) => MEMBERS.find((m) => m.id === id);
export const eventOf = (id) => EVENTS.find((e) => e.id === id);
const pow = (s, id) => s.tools[id];

/** 新しい書庫 */
export function createState(now = Date.now(), rnd = Math.random) {
  const order = RARES.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  return {
    ideas: 0, pile: 0, books: 0, coins: 0, born: now, saved: now, played: 0, done: false,
    tools: Object.fromEntries(TOOLS.map((t) => [t.id, 0])),
    crew: Object.fromEntries(MEMBERS.filter((m) => !m.cost).map((m) => [m.id, { job: m.job, exp: 0 }])),
    order, boosts: [], eventIn: 60, event: null, lastEvent: null,
  };
}

/** 保存されていた記録を、欠けや壊れた値を直して使える形にする。使えなければ null */
export function restore(raw, now = Date.now()) {
  if (!raw || typeof raw !== "object" || !raw.crew || !raw.tools) return null;
  const s = createState(now);
  const num = (v, max = 1e15) => (Number.isFinite(v) && v >= 0 ? Math.min(v, max) : 0);
  for (const k of ["ideas", "pile", "books", "coins", "played"]) s[k] = num(raw[k]);
  for (const k of ["born", "saved"]) s[k] = num(raw[k]) || now;
  s.done = raw.done === true;
  for (const t of TOOLS) s.tools[t.id] = Math.floor(num(raw.tools[t.id], t.max ?? 200));
  for (const m of MEMBERS) {
    const c = raw.crew[m.id];
    if (c) s.crew[m.id] = { job: JOBS.some((j) => j.id === c.job) ? c.job : m.job, exp: num(c.exp) };
  }
  if (Array.isArray(raw.order) && raw.order.length === RARES.length && new Set(raw.order).size === RARES.length && raw.order.every((i) => RARES[i])) s.order = raw.order;
  if (eventOf(raw.event)) s.event = raw.event;
  s.eventIn = num(raw.eventIn, EVENT_GAP[1]);
  return s;
}

export const levelOf = (exp) => 1 + Math.floor(Math.pow(exp / 90, 0.55)); // 働いた秒数で育つ
export const capOf = (s) => 25 * Math.pow(1.6, pow(s, "desk"));
export const awayLimit = (s) => (2 + pow(s, "lamp")) * 3600;
export const rankOf = (s) => RANKS.findLastIndex((r) => s.books >= r.need);
/** n 番目（0から）の珍本が見つかる冊数 */
const rareAt = (n) => 12 * Math.pow(1.55, n);
export const raresOf = (s) => s.order.filter((_, n) => s.books >= rareAt(n));
export const nextRare = (s) => { const n = raresOf(s).length; return n < RARES.length ? Math.ceil(rareAt(n)) : null; };
export const bookValue = (s) => 2 * Math.pow(1.35, rankOf(s)) * (1 + RARE_BONUS * raresOf(s).length);
export const costOf = (s, id) => { const t = toolOf(id); return t.max && s.tools[id] >= t.max ? Infinity : Math.ceil(t.cost * Math.pow(t.grow, s.tools[id])); };

/** 仕事ごとの、1秒あたりの速さ */
export function rates(s) {
  const out = { research: 0, write: 0, tidy: 0 };
  for (const [id, c] of Object.entries(s.crew)) out[c.job] += memberOf(id).apt[c.job] * (1 + LEVEL_POWER * (levelOf(c.exp) - 1));
  for (const t of TOOLS) if (t.job) out[t.job] *= BASE * Math.pow(TOOL_POWER, s.tools[t.id]);
  for (const b of s.boosts) for (const j of JOBS) if (b.job === "all" || b.job === j.id) out[j.id] *= b.mult;
  return out;
}
/** 流れ全体の速さ（いちばん遅い仕事で決まる）。事件の影響は数えない */
export const flow = (s) => Math.max(0.1, Math.min(...Object.values(rates({ ...s, boosts: [] }))));

function shelve(s, n) { s.books += n; s.coins += n * bookValue(s); }
function coins(s, seconds) { s.coins += seconds * flow(s) * bookValue(s); }
function boost(s, job, mult, left) { s.boosts.push({ job, mult, left }); }
export function addIdeas(s, seconds) { s.ideas = Math.min(capOf(s), s.ideas + seconds * flow(s)); }

/** dt 秒進める。留守番中は事件が起きない */
export function step(s, dt, { away = false, rnd = Math.random } = {}) {
  const r = rates(s);
  const cap = capOf(s);
  s.ideas = Math.min(cap, s.ideas + r.research * dt);
  const written = Math.min(r.write * dt, s.ideas, Math.max(0, cap - s.pile));
  s.ideas -= written;
  s.pile += written;
  const tidied = Math.min(r.tidy * dt, s.pile);
  s.pile -= tidied;
  shelve(s, tidied);
  for (const c of Object.values(s.crew)) c.exp += dt;
  for (const b of s.boosts) b.left -= dt;
  s.boosts = s.boosts.filter((b) => b.left > 0);
  if (away) return;
  s.played += dt;
  if (s.event) return;
  s.eventIn -= dt;
  if (s.eventIn > 0) return;
  const pool = EVENTS.filter((e) => e.id !== s.lastEvent);
  s.event = pool[Math.floor(rnd() * pool.length)].id;
  s.lastEvent = s.event;
  s.eventIn = EVENT_GAP[0] + rnd() * (EVENT_GAP[1] - EVENT_GAP[0]);
}

/** 留守のあいだの仕事をまとめて進め、増えたものを返す */
export function catchUp(s, seconds) {
  const worked = Math.max(0, Math.min(seconds, awayLimit(s)));
  const before = { books: s.books, coins: s.coins, rares: raresOf(s).length };
  for (let left = worked * AWAY_SPEED; left > 0; left -= 5) step(s, Math.min(5, left), { away: true });
  return { worked, full: seconds > worked, books: s.books - before.books, coins: s.coins - before.coins, rares: raresOf(s).slice(before.rares) };
}

export function assign(s, id, job) { if (s.crew[id]) s.crew[id].job = job; }

export function hire(s, id) {
  const m = memberOf(id);
  if (s.crew[id] || s.coins < m.cost) return false;
  s.coins -= m.cost;
  s.crew[id] = { job: m.job, exp: 0 };
  return true;
}

export function buy(s, id) {
  const cost = costOf(s, id);
  if (s.coins < cost) return false;
  s.coins -= cost;
  s.tools[id]++;
  return true;
}

/** 事件の選択肢の値段（コインを使うものだけ） */
export const optionCost = (s, option) => (option.cost ? Math.min(Math.ceil(option.cost * flow(s) * bookValue(s)), Math.floor(s.coins)) : 0);

/** 事件に答えて、結果の文を返す */
export function answer(s, index, rnd = Math.random) {
  const option = eventOf(s.event).options[index];
  s.coins -= optionCost(s, option);
  s.event = null;
  return option.run(s, rnd);
}
