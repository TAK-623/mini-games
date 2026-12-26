// 漢字の部品工場の計算（画面に触らない）
import { pick, shuffle } from "../../common/kit.js?v=__V__";
import { KANJI, NAMES, RECIPES } from "./data.js?v=__V__";

export const TIME = 120;
export const BELT = 12;
export const SPILL = 3; // これだけあふれたら終わり
export const BENCH = 3;

export function create(rand = Math.random) {
  const g = { time: TIME, belt: [], bench: [], score: 0, made: [], spill: 0, combo: 0, supply: [], next: 0, uid: 0, rand, order: null, orderLeft: 0, end: null };
  newOrder(g);
  for (let i = 0; i < 6; i++) push(g);
  return g;
}
export function newOrder(g) {
  const names = Object.keys(NAMES).filter((p) => p !== g.order);
  g.order = pick(names, g.rand);
  g.orderLeft = 24;
}
/** 部品を1つ流す。必ず作れるように、漢字1つ分の部品をまとめて仕入れてから混ぜる */
function push(g) {
  if (g.supply.length < 4) {
    const fresh = KANJI.filter((x) => !g.made.includes(x.k));
    const wanted = fresh.filter((x) => x.parts.includes(g.order));
    const list = [pick(wanted.length ? wanted : fresh, g.rand), pick(fresh, g.rand)];
    g.supply.push(...shuffle(list.flatMap((x) => x.parts), g.rand));
  }
  g.belt.push({ id: ++g.uid, p: g.supply.shift() });
}
/** はじめはゆっくり、だんだん速く */
export const interval = (g) => 2.1 - 0.8 * (1 - g.time / TIME);

export function step(g, dt) {
  const events = [];
  if (g.end) return events;
  g.time -= dt;
  g.orderLeft -= dt;
  g.next -= dt;
  if (g.orderLeft <= 0) { newOrder(g); events.push("order"); }
  if (g.next <= 0) {
    g.next = interval(g);
    if (g.belt.length >= BELT) {
      g.belt.shift(); g.spill += 1; g.combo = 0; events.push("spill");
      if (g.spill >= SPILL) { g.end = "spill"; return events; }
    }
    push(g); events.push("part");
  }
  if (g.time <= 0) { g.time = 0; g.end = "time"; }
  return events;
}
export function take(g, id) {
  if (g.bench.length >= BENCH) return false;
  const i = g.belt.findIndex((b) => b.id === id);
  if (i < 0) return false;
  g.bench.push(...g.belt.splice(i, 1));
  return true;
}
export function back(g, id) {
  const i = g.bench.findIndex((b) => b.id === id);
  if (i >= 0) g.belt.push(...g.bench.splice(i, 1));
}
/** 作業台の部品をまとめて捨てる（1つにつき5点引く） */
export function trash(g) {
  g.score = Math.max(0, g.score - g.bench.length * 5);
  g.bench = []; g.combo = 0;
}
/** 作業台の部品で作れる漢字（なければ空） */
export const makes = (g) => RECIPES[g.bench.map((b) => b.p).sort().join("")] || [];

export function ship(g, x) {
  const ordered = x.parts.includes(g.order);
  const again = g.made.includes(x.k);
  g.combo += 1;
  let points = x.parts.length * 20 + Math.min(5, g.combo - 1) * 5;
  if (ordered) points *= 2;
  if (again) points = 10; // 同じ字は、2回目から安い
  g.score += points;
  g.made.push(x.k);
  g.bench = [];
  if (ordered) newOrder(g);
  return { points, ordered, again };
}
export const rank = (s) => (s >= 1100 ? "伝説の工場長" : s >= 750 ? "名工" : s >= 450 ? "一人前の職人" : s >= 200 ? "見習い" : "まずは部品の名前から");
