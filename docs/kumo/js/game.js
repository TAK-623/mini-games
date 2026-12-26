// 雲をつくる人の計算（画面に触らない）。海から山、その向こうの町までを横から見た断面で考える。
// 本物の空より、ずっと簡単にしてある：風は時間で乱れず、奥行きもない。
import { clamp } from "../../common/kit.js?v=__V__";

export const NX = 39;
export const NY = 26;
export const PLAIN = [13, 22]; // 畑
export const MOUNT = [24, 30]; // 山の海側から頂上
export const TOWN = [34, 38]; // となり町
export const HILL = Array.from({ length: NX }, (_, x) => 9 * Math.exp(-(((x - 29) / 2.9) ** 2)));
const LAPSE = 1.05; // 1ます上がるごとに下がる気温
const at = (x, y) => y * NX + x;

export function create(order) {
  const g = { order, heat: 20, wet: 30, wind: 20, q: new Float32Array(NX * NY).fill(4), c: new Float32Array(NX * NY), rain: new Float32Array(NX), m: { sky: 0, field: 0, mount: 0, town: 0, top: 0, dry: 0 }, hold: 0, spoil: 0, done: false, base: order.base };
  for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) g.q[at(x, y)] = capacity(temp(g, y)) * 0.4;
  return g;
}
/** 地面の気温。地面を温めるほど上がる */
export const ground = (g) => g.base + g.heat * 0.12;
export const temp = (g, y) => ground(g) - y * LAPSE;
/** その気温の空気が、水蒸気のままで持てる水の量（冷たいほど少ない） */
export const capacity = (t) => 3.8 * Math.exp(0.065 * t);

/** 空気の流れ。横風が山をのぼる流れと、温まった畑からのぼる流れを足す */
export function flow(g, x, y) {
  const X = clamp(Math.round(x), 0, NX - 1);
  const h = HILL[X];
  const slope = (HILL[Math.min(NX - 1, X + 1)] - HILL[Math.max(0, X - 1)]) / 2;
  const U = g.wind * 0.06;
  const z = Math.max(0, y - h);
  const e = Math.exp(-z / 9);
  let u = U * (1 + (h / 9) * e);
  let w = U * slope * e * (1 + h / 9);
  const A = (Math.max(0, g.heat - 15) / 85) * 3.4;
  const d = (x - 17.5) / 3.4;
  const bell = Math.exp((-d * d) / 2);
  const T = 22;
  if (y < T) {
    w += A * Math.sin((Math.PI * y) / T) * (1 - d * d) * bell;
    u += -A * 3.4 * (Math.PI / T) * Math.cos((Math.PI * y) / T) * d * bell;
  }
  return [u, w];
}
const sample = (f, x, y, edge) => {
  if (x < 0 || x > NX - 1) return edge;
  const Y = clamp(y, 0, NY - 1.001), X = Math.min(x, NX - 1.001);
  const i = Math.floor(X), j = Math.floor(Y), a = X - i, b = Y - j;
  return (f[at(i, j)] * (1 - a) + f[at(i + 1, j)] * a) * (1 - b) + (f[at(i, j + 1)] * (1 - a) + f[at(i + 1, j + 1)] * a) * b;
};

export function step(g, dt) {
  const q = new Float32Array(g.q.length), c = new Float32Array(g.c.length), rain = new Float32Array(NX);
  for (let y = 0; y < NY; y++) {
    const cap = capacity(temp(g, y));
    // 海から来る空気は、「湿った空気」の分だけ水を含む。陸の向こうから来る空気は乾いている
    const sea = capacity(temp(g, y)) * (0.12 + 0.0082 * g.wet) * Math.exp(-y / 26);
    const land = cap * 0.3;
    for (let x = 0; x < NX; x++) {
      const i = at(x, y);
      if (y < HILL[x] - 0.5) { q[i] = 0; continue; }
      const [u, w] = flow(g, x, y);
      const bx = x - u * dt * 2.2, by = y - w * dt * 2.2;
      const edge = bx < 0 ? sea : land;
      let a = sample(g.q, bx, Math.max(by, HILL[clamp(Math.round(bx), 0, NX - 1)]), edge);
      let b = sample(g.c, bx, by, 0);
      if (x < 12) a += (sea - a) * Math.min(1, dt * (y < 5 ? 1.2 : 0.25));
      else a += (cap * 0.34 - a) * dt * 0.05;
      const over = a - cap;
      if (over > 0) { a -= over * Math.min(1, dt * 7); b += over * Math.min(1, dt * 7); } else { const e = Math.min(b, -over * dt * 1.6); a += e; b -= e; }
      const fall = Math.max(0, b - 0.55) * dt * 0.9; // 雲のつぶが増えると、落ちはじめる
      b -= fall;
      // 雨は、落ちるあいだに風で流される（風が強すぎると、となり町まで届く）
      if (fall > 0) rain[clamp(Math.round(x + g.wind * 0.013 * (y - HILL[x])), 0, NX - 1)] += fall / dt;
      q[i] = Math.max(0, a); c[i] = Math.max(0, b);
    }
  }
  // 山の中のますには、すぐ上の空気を写しておく（となりのますが、乾いた値を拾わないように）
  for (let x = 0; x < NX; x++) for (let y = Math.ceil(HILL[x] - 0.5) - 1; y >= 0; y--) { q[at(x, y)] = q[at(x, y + 1)]; c[at(x, y)] = c[at(x, y + 1)]; }
  g.q = q; g.c = c;
  for (let x = 0; x < NX; x++) g.rain[x] += (rain[x] - g.rain[x]) * Math.min(1, dt * 1.5);
  measure(g);
}
const mean = ([a, b], f) => { let s = 0; for (let x = a; x <= b; x++) s += f(x); return s / (b - a + 1); };
const column = (g, x) => { let s = 0; for (let y = 0; y < NY; y++) s += g.c[at(x, y)]; return s; };
function measure(g) {
  g.m.sky = mean(PLAIN, (x) => column(g, x));
  g.m.field = mean(PLAIN, (x) => g.rain[x]);
  g.m.mount = mean(MOUNT, (x) => g.rain[x]);
  g.m.town = mean(TOWN, (x) => g.rain[x]);
  let top = 0;
  for (let y = 0; y < NY; y++) for (let x = PLAIN[0]; x <= PLAIN[1]; x++) if (g.c[at(x, y)] > 0.25) top = y;
  g.m.top = top;
  g.m.dry = mean(TOWN, (x) => g.q[at(x, 1)]) / capacity(temp(g, 1)); // となり町の湿り具合
}

/** 注文の様子を1コマ進める。条件を満たし続けると完成 */
export function judge(g, dt) {
  if (g.done) return;
  const ok = g.order.ok(g.m, g);
  g.hold = clamp(g.hold + (ok ? dt : -dt * 0.6), 0, g.order.keep);
  if (g.m.town > 0.12 && !g.order.townOk) g.spoil = Math.min(100, g.spoil + dt * 6);
  if (g.hold >= g.order.keep) g.done = true;
}
export const stars = (g) => (g.spoil < 5 ? 3 : g.spoil < 40 ? 2 : 1);

// 注文。ok：条件（m は measure の値）、keep：続ける秒数、start：はじめの空、warm：先に進めておく秒数
export const ORDERS = [
  { id: "sun", title: "運動会を晴れに", who: "小学校", text: "畑のとなりの校庭で運動会です。頭の上の雲を、消してください。", goal: "畑の上の雲をなくす", base: 16, keep: 5, start: { heat: 90, wet: 92, wind: 0 }, warm: 18,
    ok: (m) => m.sky < 0.15 && m.field < 0.02,
    learn: "雲は、空気がのぼって冷え、水蒸気が水のつぶに戻ったもの。地面が熱いほど空気はのぼり、湿っているほど早く雲になる。どちらかを弱めれば、雲は育たない。" },
  { id: "field", title: "畑に雨を", who: "農家", text: "ひと月も雨がなくて、キャベツがしおれています。畑に降らせてください。", goal: "畑にしっかり雨を降らせる", base: 16, keep: 5, start: { heat: 20, wet: 30, wind: 30 },
    ok: (m) => m.field > 0.35,
    learn: "温められた地面の上では、空気が泡のようにのぼる。そこへ海の湿った空気が流れこむと、上空で冷えて雲になり、つぶが大きくなると雨になって落ちる。夏の夕立と同じしくみ。" },
  { id: "tower", title: "入道雲が見たい", who: "写真家", text: "見上げるような入道雲を撮りたいのです。てっぺんが高い、どっしりしたやつを。", goal: "畑の上に、高くて厚い雲を育てる", base: 18, keep: 6, start: { heat: 30, wet: 60, wind: 20 },
    ok: (m) => m.top >= 18 && m.sky > 3.2,
    learn: "強くのぼる空気が、雲を高く押し上げる。風が強いと雲は横に流され、背が伸びない。入道雲の下では、急な強い雨や雷に気をつけて。" },
  { id: "snow", title: "スキー場に雪を", who: "スキー場", text: "もうすぐ開くのに、山が茶色いままです。山にだけ、雪をください。畑は晴れのままで。", goal: "山に雪、畑は晴れ", base: 5, keep: 6, start: { heat: 40, wet: 20, wind: -30 },
    ok: (m, g) => m.mount > 0.02 && m.sky < 0.4 && temp(g, 9) < 1,
    learn: "湿った風が山にぶつかると、斜面にそってのぼり、冷えて雲になる。気温が低ければ雪になる。日本海側の山に雪が多いのも、冬の風が海で湿り、山にぶつかるから。" },
  { id: "rainbow", title: "帰り道に虹を", who: "下校中の子ども", text: "畑の道から、虹を見たいな。いま夕方で、お日さまは海のほう。背中から照らしてくれるよ。", goal: "畑は晴れ、山には雨", base: 15, keep: 5, start: { heat: 85, wet: 90, wind: 0 }, warm: 14, evening: true,
    ok: (m) => m.mount > 0.35 && m.sky < 0.3 && m.field < 0.05,
    learn: "虹は、太陽を背にして、前のほうで雨が降っているときに見える。光が雨つぶの中で折れ曲がり、はね返って、色に分かれる。朝なら西、夕方なら東の空に出る。" },
  { id: "foehn", title: "となり町に乾いた風を", who: "となり町の洗たく屋", text: "洗たく物が乾きません。山のこちらへ、からっとした風を。雨は、まっぴらごめんです。", goal: "強い海風を山で乾かし、となり町に雨を落とさない", base: 17, keep: 7, start: { heat: 20, wet: 45, wind: -40 },
    ok: (m, g) => g.wind >= 45 && g.wet >= 70 && m.mount > 0.25 && m.town < 0.05,
    learn: "湿った空気は、山をのぼるときに雨を落として水を失い、反対側へ下るときには乾いて暖かくなる。これが「フェーン現象」。山の向こうが、急に暑くなることもある。" },
];
export function begin(i) {
  const o = ORDERS[i];
  const g = create(o);
  Object.assign(g, o.start);
  for (let t = 0; t < (o.warm || 0); t += 0.05) step(g, 0.05);
  return g;
}
