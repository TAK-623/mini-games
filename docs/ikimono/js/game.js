// 生き物の設計図の計算（画面に触らない）
export const W = 390;
export const H = 250;
export const GENES = [["speed", "足の速さ", "食べ物に先に着ける。速いほど、腹がへる"], ["size", "体の大きさ", "寒さと敵に強い。たくさん食べる"], ["fur", "毛の厚さ", "寒さに強い。暑いと苦しい"], ["eye", "目のよさ", "遠くの食べ物が見える。脳も食べ物を使う"]];
export const MAX = 5;
export const ERA_TIME = 16;
export const ERAS = 6;
const FOUNDERS = 12;
const CAP = 110;
let FOOD = 6.5; // 1秒に落ちる食べ物の数（多いほど、やさしい）
export const setFood = (v) => { FOOD = v; };

export const KINDS = {
  mild: { name: "おだやかな時代", cold: 0.1, heat: 0, food: 1.05, danger: 0, sky: "#cfe8c9", say: "気候はおだやか。食べ物も、ほどほど。" },
  ice: { name: "氷河期", cold: 1, heat: 0, food: 0.5, danger: 0, sky: "#dbe9f3", say: "寒い。体の熱が、どんどん逃げていく。" },
  dry: { name: "干ばつ", cold: 0, heat: 0.45, food: 0.2, danger: 0, sky: "#eadcb0", say: "食べ物が少ない。大食らいには、つらい時代。" },
  hot: { name: "暑い時代", cold: 0, heat: 1, food: 0.55, danger: 0, sky: "#f5d9b8", say: "厚い毛が、暑さで重荷になる。" },
  hunter: { name: "敵が来た", cold: 0.1, heat: 0, food: 0.6, danger: 1, sky: "#d9d3c2", say: "大きな鳥が空にいる。小さくて遅いものから、ねらわれる。" },
  sparse: { name: "まばらな森", cold: 0.2, heat: 0, food: 0.34, danger: 0, big: true, sky: "#c5dcc0", say: "食べ物は大きいけれど、遠くに散らばっている。" },
};

export function create(genes, rand = Math.random) {
  const keys = Object.keys(KINDS).filter((k) => k !== "mild");
  const eras = ["mild"]; // はじめの時代は、いつもおだやか
  while (eras.length < ERAS) { const k = keys[Math.floor(rand() * keys.length)]; if (k !== eras.at(-1)) eras.push(k); }
  const g = { rand, start: [...genes], eras, era: 0, time: 0, food: [], beasts: [], id: 0, gen: 1, history: [], end: null, ate: 0, born: FOUNDERS, meanAt: [], mark: 0 };
  for (let i = 0; i < FOUNDERS; i++) g.beasts.push(beast(g, genes.map((v) => vary(g, v, 0.5)), i, 1, rand() * W, rand() * H, 26));
  for (let i = 0; i < 40; i++) drop(g);
  note(g);
  return g;
}
const vary = (g, v, by) => Math.max(0, Math.min(MAX, v + (g.rand() + g.rand() - 1) * by));
function beast(g, genes, line, gen, x, y, e) {
  g.gen = Math.max(g.gen, gen);
  return { id: ++g.id, genes, line, gen, x, y, a: g.rand() * 6.28, e, age: 0, target: null, kids: 0 };
}
export const era = (g) => KINDS[g.eras[g.era]];
function drop(g) { const big = era(g).big; g.food.push({ x: g.rand() * W, y: 8 + g.rand() * (H - 16), e: big ? 17 : 9 }); }

/** 1秒に使う力。よい部品ほど、たくさん食べなければならない */
export function cost([speed, size, fur, eye], k) {
  const base = 0.55 + 0.082 * speed * speed * (0.8 + 0.12 * size) + 0.24 * size + 0.07 * fur + 0.13 * eye;
  const chill = k.cold * Math.max(0, 3.6 - fur - 0.45 * size) * 1.15;
  const swelter = k.heat * (0.62 * fur + 0.15 * size);
  return base + chill + swelter;
}
export const maxEnergy = (b) => 30 + 7 * b.genes[1];

export function step(g, dt) {
  if (g.end) return [];
  const k = era(g);
  const events = [];
  g.time += dt;
  let n = k.food * FOOD * (k.big ? 0.6 : 1) * dt;
  while (g.rand() < n && g.food.length < 130) { drop(g); n -= 1; }
  const babies = [];
  for (const b of g.beasts) {
    const [speed, size, , eye] = b.genes;
    b.age += dt;
    b.e -= cost(b.genes, k) * dt;
    if (k.danger && g.rand() < 0.4 * dt * Math.max(0, 1 - 0.15 * speed - 0.13 * size)) { b.e = -1; b.caught = true; }
    if (b.e <= 0 || b.age > 34 + b.id % 9) continue;
    const see = 20 + 15 * eye;
    if (!b.target || b.target.gone || g.rand() < dt * 2) {
      b.target = null;
      let best = see * see;
      for (const f of g.food) { const d = (f.x - b.x) ** 2 + (f.y - b.y) ** 2; if (d < best) { best = d; b.target = f; } }
    }
    if (b.target) b.a = Math.atan2(b.target.y - b.y, b.target.x - b.x);
    else b.a += (g.rand() - 0.5) * dt * 5;
    const v = (16 + 13 * speed) * dt;
    b.x += Math.cos(b.a) * v; b.y += Math.sin(b.a) * v;
    if (b.x < 5 || b.x > W - 5) { b.a = Math.PI - b.a; b.x = Math.max(5, Math.min(W - 5, b.x)); }
    if (b.y < 8 || b.y > H - 5) { b.a = -b.a; b.y = Math.max(8, Math.min(H - 5, b.y)); }
    if (b.target && Math.hypot(b.target.x - b.x, b.target.y - b.y) < 6 + size && !b.target.gone) {
      b.target.gone = true; b.e = Math.min(maxEnergy(b), b.e + b.target.e); b.target = null; g.ate += 1;
    }
    if (b.e > maxEnergy(b) * 0.82 && b.age > 4 && g.beasts.length + babies.length < CAP) {
      b.e *= 0.5; b.kids += 1; g.born += 1;
      babies.push(beast(g, b.genes.map((q) => vary(g, q, 0.75)), b.line, b.gen + 1, b.x, b.y, b.e * 0.9));
    }
  }
  g.beasts = g.beasts.filter((b) => b.e > 0 && b.age <= 34 + (b.id % 9)).concat(babies);
  g.food = g.food.filter((f) => !f.gone);
  if (g.time >= g.mark) note(g);
  if (!g.beasts.length) { g.end = "lost"; events.push("lost"); } else if (g.time >= (g.era + 1) * ERA_TIME) {
    g.meanAt.push(mean(g));
    if (g.era + 1 >= ERAS) { g.end = "alive"; events.push("alive"); } else { g.era += 1; events.push("era"); }
  }
  return events;
}
export const mean = (g) => GENES.map((_, i) => g.beasts.reduce((s, b) => s + b.genes[i], 0) / (g.beasts.length || 1));
/** 系統図のための記録（1秒に1回） */
function note(g) {
  const lines = Array(FOUNDERS).fill(0);
  for (const b of g.beasts) lines[b.line] += 1;
  g.history.push({ t: g.time, n: g.beasts.length, lines, mean: mean(g), era: g.era });
  g.mark = g.time + 1;
}
