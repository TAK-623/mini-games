// もしもの王様の計算（画面に触らない）
import { CARDS, ENDINGS, TYPES } from "./cards.js?v=__V__";

export const METERS = [["trust", "民の信頼", "🙂"], ["gold", "お金", "🪙"], ["army", "兵力", "🛡️"], ["ally", "隣国", "🤝"]];
export const LAST_YEAR = 30;
const STRENGTH = 1.25; // 札の増減にかける倍率（大きいほど難しい）
const INCOME = 1; // 毎年、金庫に入る分
const byId = Object.fromEntries(CARDS.map((c) => [c.id, c]));

export function create(rand = Math.random) {
  return { year: 1, m: [50, 50, 50, 50], used: [], queue: [], tally: {}, ideas: [], card: null, end: null, rand };
}

/** 次の相談を決める。前の答えの続きがあれば、それを先に出す */
export function draw(g) {
  const due = g.queue.findIndex((q) => q.year <= g.year);
  if (due >= 0) {
    g.card = byId[g.queue.splice(due, 1)[0].id];
  } else {
    const rest = CARDS.filter((c) => !c.later && !g.used.includes(c.id));
    g.card = rest[Math.floor(g.rand() * rest.length)];
  }
  g.used.push(g.card.id);
  return g.card;
}

export function answer(g, yes) {
  const card = g.card;
  const o = yes ? card.yes : card.no;
  g.m = g.m.map((v, i) => Math.max(0, Math.min(100, v + Math.round(o.d[i] * STRENGTH) + (i === 1 ? INCOME : 0))));
  g.tally[o.t] = (g.tally[o.t] || 0) + 1;
  if (!g.ideas.some((i) => i[0] === card.idea[0])) g.ideas.push(card.idea);
  if (o.then) g.queue.push({ year: g.year + o.then[0], id: o.then[1] });
  const i = g.m.findIndex((v) => v <= 0 || v >= 100);
  if (i >= 0) g.end = METERS[i][0] + (g.m[i] <= 0 ? "0" : "100");
  else if (g.year >= LAST_YEAR) g.end = "retire";
  else g.year += 1;
  return o;
}

export const ending = (g) => ENDINGS[g.end];
export function type(g) {
  const key = Object.keys(g.tally).sort((a, b) => g.tally[b] - g.tally[a])[0];
  return TYPES[key];
}
