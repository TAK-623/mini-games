// 雪国の除雪車の計算（画面に触らない）
import { dayNumber, rng, shuffle } from "../../common/kit.js?v=__V__";

// [横, 縦, 消す道の数, 坂道の数, 余分な燃料, 種]
export const LEVELS = [
  [2, 2, 0, 0, 1, 3], [3, 2, 1, 0, 2, 5], [3, 3, 3, 0, 2, 11], [3, 3, 1, 0, 2, 21], [4, 3, 4, 0, 2, 8],
  [4, 3, 2, 2, 2, 14], [4, 4, 7, 0, 2, 9], [4, 4, 5, 3, 2, 27], [5, 4, 8, 3, 1, 33], [5, 5, 13, 4, 1, 41],
];
export const level = (i) => town(...LEVELS[i]);
/** 今日の町。日付から作るので、だれが遊んでも同じ */
export const today = (day = dayNumber()) => town(4, 4, 5, 3, 2, 1000 + day);

/** 町を作る。必要な燃料は計算で求めるので、必ず解ける */
export function town(cols, rows, drop, hills, spare, seed) {
  const rand = rng(seed * 101 + 7);
  const nodes = [];
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) nodes.push([x, y]);
  let edges = [];
  nodes.forEach(([x, y], i) => { if (x < cols - 1) edges.push([i, i + 1]); if (y < rows - 1) edges.push([i, i + cols]); });
  for (const e of shuffle(edges, rand)) { // つながりが切れない道だけ消す
    if (!drop) break;
    const rest = edges.filter((o) => o !== e);
    if (connected(nodes.length, rest)) { edges = rest; drop -= 1; }
  }
  const steep = new Set(shuffle([...edges.keys()], rand).slice(0, hills));
  const roads = edges.map(([a, b], i) => ({ a, b, cost: steep.has(i) ? 2 : 1 }));
  const depot = Math.floor(rand() * nodes.length);
  const need = shortest(nodes.length, roads, depot);
  return { cols, rows, nodes, roads, depot, need, fuel: need + spare, seed };
}
function connected(n, edges) {
  const seen = new Set([0]);
  for (let grew = true; grew;) { grew = false; for (const [a, b] of edges) if (seen.has(a) !== seen.has(b)) { seen.add(a); seen.add(b); grew = true; } }
  return seen.size === n;
}
/** 全部の道を通る最短の長さ（終わる場所は自由）。「中国人郵便配達問題」の解き方 */
export function shortest(n, roads, start) {
  const d = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 0 : Infinity)));
  for (const r of roads) d[r.a][r.b] = d[r.b][r.a] = Math.min(d[r.a][r.b], r.cost);
  for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) d[i][j] = Math.min(d[i][j], d[i][k] + d[k][j]);
  const degree = Array(n).fill(0);
  for (const r of roads) { degree[r.a] += 1; degree[r.b] += 1; }
  const sum = roads.reduce((s, r) => s + r.cost, 0);
  let best = Infinity;
  for (let end = 0; end < n; end++) {
    const odd = [...Array(n).keys()].filter((i) => (degree[i] + (i === start) + (i === end)) % 2);
    best = Math.min(best, sum + match(odd, d));
  }
  return best;
}
function match(list, d) {
  const memo = new Map([[0, 0]]);
  const solve = (mask) => {
    if (memo.has(mask)) return memo.get(mask);
    const i = 31 - Math.clz32(mask);
    let best = Infinity;
    for (let j = 0; j < i; j++) if ((mask >> j) & 1) best = Math.min(best, d[list[i]][list[j]] + solve(mask & ~(1 << i) & ~(1 << j)));
    memo.set(mask, best);
    return best;
  };
  return solve((1 << list.length) - 1);
}

export const create = (map) => ({ map, at: map.depot, path: [map.depot], used: 0, count: map.roads.map(() => 0) });
export const roadTo = (g, node) => g.map.roads.findIndex((r) => (r.a === g.at && r.b === node) || (r.b === g.at && r.a === node));
export function move(g, node) {
  const i = roadTo(g, node);
  if (i < 0 || g.used + g.map.roads[i].cost > g.map.fuel) return -1;
  g.used += g.map.roads[i].cost;
  g.count[i] += 1;
  g.at = node;
  g.path.push(node);
  return i;
}
export function undo(g) {
  if (g.path.length < 2) return;
  g.path.pop();
  const back = g.path.at(-1);
  const i = roadTo(g, back);
  g.used -= g.map.roads[i].cost;
  g.count[i] -= 1;
  g.at = back;
}
export const done = (g) => g.count.every((n) => n > 0);
/** 燃料が足りず、どこへも行けない */
export const empty = (g) => !done(g) && !g.map.roads.some((r) => (r.a === g.at || r.b === g.at) && g.used + r.cost <= g.map.fuel);
export const stars = (g) => (g.used <= g.map.need ? 3 : g.used <= g.map.need + 1 ? 2 : 1);
