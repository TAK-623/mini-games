// 樽の番人の計算（画面に触らない）
export const YEARS = 30;
export const SLOTS = 6;
export const LITERS = 100;
export const KEEP = 3; // 毎年の蔵の維持費（1樽あたり1も足す）

// peak：いちばんよい年数の中心。gain：熟成でのびる味の大きさ。wide：食べごろの長さ
export const CASKS = {
  bourbon: { name: "バーボン樽", cost: 14, peak: 10, wide: 5, gain: 62, flavor: ["バニラ", "はちみつ", "焼いたリンゴ"], note: "早めに食べごろが来る。安い。", color: "#d99a3c" },
  sherry: { name: "シェリー樽", cost: 24, peak: 15, wide: 5, gain: 76, flavor: ["干しぶどう", "チョコレート", "くるみ"], note: "濃くて甘い。寝かせすぎるとしぶい。", color: "#9c4a22" },
  mizunara: { name: "ミズナラ樽", cost: 34, peak: 21, wide: 7, gain: 92, flavor: ["お香", "ココナッツ", "古いお寺の木"], note: "とても遅い。待てる人だけのもの。", color: "#7a5230" },
};
// 天使の分け前：涼しい土地では年に約2%、暑い土地では約3〜6%といわれる
export const PLACES = {
  cool: { name: "海辺の涼しい蔵", loss: 0.02, speed: 1, note: "ゆっくり育つ。1年に2%減る。" },
  warm: { name: "日当たりのよい蔵", loss: 0.045, speed: 1.45, note: "早く育つ。1年に4.5%減る。" },
};

export function create(rand = Math.random) {
  return { year: 0, money: 90, casks: [], shelf: [], id: 0, rand, news: "", over: false };
}
export const price = (kind) => CASKS[kind].cost;

export function buy(g, kind, place) {
  if (g.casks.length >= SLOTS || g.money < price(kind)) return null;
  g.money -= price(kind);
  // 樽ごとの当たり外れ。よさ（luck）と、食べごろの早い遅い（shift）は見えない
  const cask = { id: ++g.id, kind, place, born: g.year, age: 0, aged: 0, liters: LITERS, luck: 0.75 + g.rand() * 0.5, shift: 0.8 + g.rand() * 0.4, tasted: null };
  g.casks.push(cask);
  return cask;
}

/** 0：若い、1：食べごろ、それより上：樽の味が強すぎる */
export const ripeness = (k) => k.aged / (CASKS[k.kind].peak * k.shift);

/** 味の点数（0〜100） */
export function quality(k) {
  const c = CASKS[k.kind];
  const peak = c.peak * k.shift;
  const x = k.aged;
  const curve = x <= peak ? Math.sin((Math.min(1, x / peak) * Math.PI) / 2) ** 1.6 : Math.exp(-(((x - peak) / (c.wide * 1.7)) ** 2));
  return Math.round(Math.min(100, 12 + c.gain * curve * k.luck));
}
/** 1リットルの値段。よい酒ほど、急に高くなる */
export const perLiter = (q) => 0.1 + (q / 100) ** 2.6 * 1.9;
/** 長く待った酒ほど、同じ味でも高く売れる */
export const aging = (age) => 1 + age ** 1.4 / 34;
/** 同じ種類の樽の酒を続けて出すと、飽きられて安くなる */
export const demand = (g, kinds) => {
  const recent = g.shelf.filter((s) => g.year - s.year < 5 && s.kinds.some((k) => kinds.includes(k))).length;
  return Math.max(0.35, 0.8 ** recent);
};
export const worth = (k) => Math.round(k.liters * perLiter(quality(k)) * aging(k.age));

/** 味見の言葉。食べごろかどうかと、樽の当たり外れを、数字を出さずに伝える */
export function taste(g, k) {
  const c = CASKS[k.kind];
  const r = ripeness(k) + (g.rand() - 0.5) * 0.08;
  const [a, b, d] = c.flavor;
  const stage = r < 0.25 ? "とがっている。まだ麦の酒だ。"
    : r < 0.5 ? `奥に、かすかに${a}がいる。`
    : r < 0.75 ? `${a}がはっきりしてきた。角がとれはじめている。`
    : r < 0.93 ? `${a}に、${b}が重なってきた。もう少しで何かが開きそうだ。`
    : r < 1.12 ? `${a}、${b}、そして${d}。長い余韻。言葉が出ない。`
    : r < 1.35 ? `${d}が前に出てきた。木の気配が濃い。`
    : r < 1.65 ? "木のしぶみが舌に残る。待ちすぎたか。"
    : "木をなめているようだ。";
  const luck = k.luck > 1.12 ? "この樽は、何か持っている。" : k.luck > 0.95 ? "素直に育っている。" : k.luck > 0.84 ? "少しおとなしい樽だ。" : "どうも、元気のない樽だ。";
  k.tasted = { year: g.year, text: stage + luck };
  return k.tasted;
}

/** 瓶に詰めて売る。樽を2つ以上えらぶと、混ぜて1つの酒にする */
export function bottle(g, ids, name) {
  const parts = g.casks.filter((k) => ids.includes(k.id));
  if (!parts.length) return null;
  const liters = parts.reduce((s, k) => s + k.liters, 0);
  const kinds = new Set(parts.map((k) => k.kind)).size;
  let q = parts.reduce((s, k) => s + quality(k) * k.liters, 0) / liters;
  if (parts.length > 1) q = Math.min(100, q * (1 + 0.05 * (kinds - 1)) + (Math.max(...parts.map(quality)) - q) * 0.25);
  q = Math.round(q);
  const age = Math.min(...parts.map((k) => k.age)); // 混ぜた酒の年数は、いちばん若い酒の年数で名のる
  const value = Math.round(liters * perLiter(q) * aging(age) * demand(g, parts.map((k) => k.kind)));
  const item = { name, q, value, age, year: g.year, liters: Math.round(liters), kinds: parts.map((k) => k.kind), flavor: [...new Set(parts.map((k) => CASKS[k.kind].flavor[ripeness(k) < 0.9 ? 0 : ripeness(k) < 1.3 ? 1 : 2]))] };
  g.money += value;
  g.shelf.push(item);
  g.casks = g.casks.filter((k) => !ids.includes(k.id));
  return item;
}

export function nextYear(g) {
  g.year += 1;
  g.money -= KEEP + g.casks.length;
  for (const k of g.casks) {
    const p = PLACES[k.place];
    k.age += 1; k.aged += p.speed; k.liters *= 1 - p.loss;
  }
  g.news = "";
  if (g.money < 0) { // お金が足りなければ、いちばん値のつく樽を手放す
    const k = [...g.casks].sort((a, b) => worth(b) - worth(a))[0];
    if (k) { const it = bottle(g, [k.id], "名もない酒"); g.news = `お金が足りず、${CASKS[k.kind].name}（${k.age}年）を ${it.value} で手放した。`; }
    if (g.money < 0) { g.over = true; g.news = "蔵を続けるお金がなくなった。"; }
  }
  if (g.year >= YEARS) g.over = true;
}
export function rank(money) {
  return money >= 1100 ? "伝説の番人" : money >= 750 ? "名の知れた番人" : money >= 450 ? "一人前の番人" : money >= 200 ? "見習い卒業" : "酒より先に、財布が蒸発";
}
export const stars = (q) => "★".repeat(Math.max(1, Math.round(q / 20))) + "☆".repeat(5 - Math.max(1, Math.round(q / 20)));
