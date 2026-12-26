// ダイヤの司令室の計算（画面に触らない）
// 線路は単線。駅と駅の間には、1本の列車しか入れない。途中の駅は、線路の本数までしか止まれない。
const NAMES = ["ひので", "かわべ", "もり", "とうげ", "みさき"];
// best：いちばんうまく指示したときの遅れ（solve() で求めた値）
export const LEVELS = [
  { title: "はじめてのすれ違い", hint: "線路が2本ある駅で、向かい合う列車をすれ違わせる。", best: 5, stations: NAMES, tracks: [9, 2, 2, 2, 9], gaps: [4, 2, 5, 4], trains: [{ name: "1", kind: "普通", from: 0, to: 4, start: 0 }, { name: "2", kind: "普通", from: 4, to: 0, start: 2 }] },
  { title: "3本の朝", hint: "同じ向きの列車が続く。間に対向列車を入れるのは、いつ？", best: 10, stations: NAMES, tracks: [9, 2, 2, 2, 9], gaps: [5, 3, 2, 4], trains: [{ name: "2", kind: "普通", from: 4, to: 0, start: 0 }, { name: "1", kind: "普通", from: 0, to: 4, start: 2 }, { name: "3", kind: "普通", from: 0, to: 4, start: 2 }] },
  { title: "特急が来る", hint: "「もり」は線路が1本。止まったままだと、だれも通れない。", best: 11, stations: NAMES, tracks: [9, 2, 1, 2, 9], gaps: [4, 2, 3, 2], trains: [{ name: "1", kind: "特急", from: 0, to: 4, start: 0 }, { name: "2", kind: "普通", from: 4, to: 0, start: 0 }, { name: "3", kind: "普通", from: 0, to: 4, start: 0 }] },
  { title: "追い越し", hint: "後ろから来る速い列車を、2本線の駅で先に行かせる。", best: 10, stations: NAMES, tracks: [9, 2, 2, 1, 9], gaps: [2, 5, 3, 2], trains: [{ name: "1", kind: "特急", from: 0, to: 4, start: 0 }, { name: "3", kind: "普通", from: 0, to: 4, start: 0 }, { name: "2", kind: "普通", from: 4, to: 0, start: 4 }] },
  { title: "4本の夕方", hint: "先を読まずに出すと、行きづまる。", best: 13, stations: NAMES, tracks: [9, 2, 1, 2, 9], gaps: [2, 2, 4, 3], trains: [{ name: "1", kind: "特急", from: 0, to: 4, start: 0 }, { name: "2", kind: "普通", from: 4, to: 0, start: 4 }, { name: "3", kind: "普通", from: 0, to: 4, start: 5 }, { name: "4", kind: "普通", from: 4, to: 0, start: 9 }] },
  { title: "かわべの一本道", hint: "「かわべ」は線路が1本。だれを先に通す？", best: 12, stations: NAMES, tracks: [9, 1, 2, 2, 9], gaps: [3, 3, 2, 3], trains: [{ name: "2", kind: "普通", from: 4, to: 0, start: 0 }, { name: "1", kind: "特急", from: 0, to: 4, start: 3 }, { name: "4", kind: "普通", from: 4, to: 0, start: 6 }, { name: "3", kind: "普通", from: 0, to: 4, start: 6 }] },
  { title: "特急どうし", hint: "特急の遅れは2倍。両方を待たせずに通せるか。", best: 10, stations: NAMES, tracks: [9, 2, 1, 2, 9], gaps: [2, 3, 2, 2], trains: [{ name: "2", kind: "特急", from: 4, to: 0, start: 0 }, { name: "4", kind: "普通", from: 4, to: 0, start: 5 }, { name: "1", kind: "普通", from: 0, to: 4, start: 6 }, { name: "3", kind: "特急", from: 0, to: 4, start: 7 }] },
];

export const isExpress = (t) => t.kind === "特急";

export function create(level) {
  return {
    level, time: 0, log: [],
    trains: level.trains.map((t) => ({ ...t, state: "wait", at: t.from, left: 0, end: null })),
  };
}
export const dir = (t) => Math.sign(t.to - t.from);
/** 駅間 k（k と k+1 の間）を走るのにかかる分 */
export const minutes = (level, k, t) => Math.max(1, level.gaps[k] - (isExpress(t) ? 1 : 0));
export function ideal(level, t) {
  let sum = 0;
  for (let k = Math.min(t.from, t.to); k < Math.max(t.from, t.to); k++) sum += minutes(level, k, t);
  return t.start + sum;
}
const isEnd = (level, s) => s === 0 || s === level.stations.length - 1;
/** 駅 s に、いま止まっている列車と、向かっている列車の数 */
export const crowd = (g, s) => g.trains.filter((t) => (t.state === "stop" && t.at === s) || (t.state === "run" && t.at + dir(t) === s)).length;

/** 発車できない理由（できるなら null） */
export function blocked(g, i) {
  const t = g.trains[i];
  if (t.state !== "stop") return "いまは指示できません";
  const next = t.at + dir(t);
  const gap = Math.min(t.at, next);
  if (g.trains.some((o) => o.state === "run" && Math.min(o.at, o.at + dir(o)) === gap)) return "この先の線路を、別の列車が走っています";
  if (!isEnd(g.level, next) && crowd(g, next) >= g.level.tracks[next]) return `${g.level.stations[next]}駅の線路がいっぱいです`;
  return null;
}
export function depart(g, i) {
  if (blocked(g, i)) return false;
  const t = g.trains[i];
  t.state = "run";
  t.left = t.total = minutes(g.level, Math.min(t.at, t.at + dir(t)), t);
  g.log.push({ i, time: g.time, s: t.at });
  return true;
}
/** 出発の時刻になった列車を、始発の駅に出す */
export function appear(g) {
  g.trains.forEach((t, i) => {
    if (t.state === "wait" && t.start <= g.time) { t.state = "stop"; g.log.push({ i, time: g.time, s: t.at }); }
  });
}
/** 1分進める。着いた列車があれば true */
export function minute(g) {
  g.time += 1;
  let arrived = false;
  g.trains.forEach((t, i) => {
    if (t.state !== "run") return;
    t.left -= 1;
    if (t.left > 0) return;
    t.at += dir(t);
    arrived = true;
    g.log.push({ i, time: g.time, s: t.at });
    if (t.at === t.to) { t.state = "done"; t.end = g.time; } else t.state = "stop";
  });
  appear(g);
  return arrived;
}
export const finished = (g) => g.trains.every((t) => t.state === "done");
/** もう何も動かせない（走っている列車も、これから来る列車も、出せる列車もない） */
export const stuck = (g) => !finished(g) && !g.trains.some((t, i) => t.state === "run" || t.state === "wait" || (t.state === "stop" && !blocked(g, i)));
/** 遅れの点。特急の遅れは2倍に数える */
export const delay = (g) => g.trains.reduce((s, t) => s + (t.end - ideal(g.level, t)) * (isExpress(t) ? 2 : 1), 0);

/** いちばん遅れの少ない指示を探す（面を作るときの確認と、星の基準に使う） */
export function solve(level) {
  const n = level.trains.length;
  const weight = level.trains.map((t) => (isExpress(t) ? 2 : 1));
  const fresh = create(level);
  appear(fresh);
  const key = (g) => g.trains.map((t) => `${t.state[0]}${t.at}${t.left}`).join() + (g.trains.some((t) => t.state === "wait") ? g.time : "");
  const copy = (g) => ({ level, time: g.time, log: [], trains: g.trains.map((t) => ({ ...t })) });
  // 1分たつごとに、終点に着いていない列車の重みだけ費用がかかる
  const buckets = [[fresh]];
  const seen = new Set();
  let expanded = 0;
  for (let cost = 0; cost < buckets.length; cost++) {
    for (const g of buckets[cost] || []) {
      if (finished(g)) return { best: cost - level.trains.reduce((s, t, i) => s + (ideal(level, t) - t.start) * weight[i], 0), expanded };
      const k = key(g);
      if (seen.has(k) || g.time > 150) continue;
      seen.add(k); expanded += 1;
      for (let order = 0; order < 1 << n; order++) {
        const h = copy(g);
        let ok = true;
        for (let i = 0; i < n && ok; i++) if (order >> i & 1) ok = depart(h, i);
        if (!ok) continue;
        const step = h.trains.reduce((s, t, i) => s + (t.state === "run" || t.state === "stop" ? weight[i] : 0), 0);
        minute(h);
        (buckets[cost + step] ??= []).push(h);
      }
    }
  }
  return { best: null, expanded };
}
/** 何も考えず、出せる列車をすぐ出したときの遅れ（行きづまったら null） */
export function greedy(level) {
  const g = create(level);
  appear(g);
  for (let k = 0; k < 200 && !finished(g); k++) {
    g.trains.forEach((t, i) => { if (t.state === "stop") depart(g, i); });
    if (stuck(g)) return null;
    minute(g);
  }
  return finished(g) ? delay(g) : null;
}
