// まちがい探しの部屋の計算（画面に触らない）
import { shuffle } from "../../common/kit.js?v=__V__";
import { PLACES, START } from "./room.js?v=__V__";

export const NIGHTS = 10;
export const LIVES = 3;

// level：1 大きい変化 → 3 小さい変化。to：変化のあとの状態、ok：いま起こせるか
const CHANGES = [
  { at: "window", level: 1, to: { curtain: 1 }, say: "カーテンが、すきまなく閉まっている" },
  { at: "window", level: 3, to: { moon: 0 }, say: "窓から月が消えた" },
  { at: "clock", level: 2, to: { clock: [11, 45] }, say: "時計が、急に進んでいる" },
  { at: "art", level: 1, to: { art: 1 }, say: "絵の中の船が、いなくなった" },
  { at: "art", level: 3, to: { tilt: 0.1 }, say: "絵が少しかたむいた" },
  { at: "calendar", level: 2, to: { day: 13 }, say: "カレンダーが1日めくられた" },
  { at: "shelf", level: 2, to: { gap: 13 }, say: "本棚から、本が1冊ぬけている" },
  { at: "cat", level: 2, to: { cat: -1 }, say: "猫の置き物が、反対を向いた" },
  { at: "lamp", level: 1, to: { lamp: 0 }, say: "スタンドの明かりが消えた" },
  { at: "chair", level: 1, to: { chair: -1 }, say: "いすの向きが変わった" },
  { at: "plant", level: 3, to: { leaves: 6 }, say: "鉢植えの葉が1枚へった" },
  { at: "vase", level: 2, to: { flower: "#f3d14f" }, say: "花が、新しい花にかわった" },
  { at: "rug", level: 1, to: { rug: 1 }, say: "敷物の色が入れかわった" },
  { at: "radio", level: 2, to: { radio: 1 }, say: "ラジオがついている" },
  { at: "rug", level: 2, to: { slippers: 1 }, say: "敷物のわきに、部屋ばきがそろえてある" },
];
// 物語にかかわる変化は、決まった夜に起きる
const STORY = {
  3: { at: "photo", to: { people: 4 }, say: "写真の中の人が、1人ふえている" },
  5: { at: "shoes", to: { shoes: 2 }, say: "ドアの前に、知らないくつがある" },
  7: { at: "sofa", to: { blanket: 1 }, say: "ソファに、毛布がかけてある" },
  9: { at: "table", to: { cups: 2 }, say: "湯気の立つカップが、もう1つある" },
  10: { at: "door", to: { door: 1 }, say: "ドアが少し開いて、廊下の明かりが見える" },
};
export const DIARY = [
  "ひっこし1日目。家具つきで、とても安い部屋だった。",
  "大家さんは「前の人の物が、少し残っていてね」と言った。気にしないことにした。",
  "棚の写真は、3人だったはずだ。数えまちがえたのだろう。",
  "夜になると、何かが1つだけ変わっている。朝には、もう慣れている自分がいる。",
  "見たことのないくつ。小さくて、きれいにみがいてある。",
  "変わった物を、書き出してみた。どれも、こわれてはいない。",
  "うたた寝をした。起きたら、毛布が肩まであった。",
  "大家さんに聞いた。前に住んでいたのは、下宿人の世話をするのが好きな、おばあさんだったそうだ。",
  "カップが2つ。まだ温かい。今夜は、こわくなかった。",
  "ドアの外の明かりに向かって、言ってみた。「もう、だいじょうぶです」。足音が、ゆっくり遠ざかっていった。",
];
export const LAST = "翌朝、カレンダーの余白に、ていねいな字で書いてあった。「戸じまり、忘れずに」";

export function create(rand = Math.random) {
  const levels = [1, 2, 3].map((n) => shuffle(CHANGES.filter((x) => x.level === n), rand));
  const quiet = 4 + 2 * Math.floor(rand() * 3); // 4・6・8 のどれかの夜は、何も変わらない
  const plan = [];
  for (let night = 1; night <= NIGHTS; night++) {
    if (STORY[night]) plan.push(STORY[night]);
    else if (night === quiet) plan.push(null);
    else plan.push(levels[night <= 2 ? 0 : night <= 6 ? 1 : 2].pop());
  }
  return { night: 1, lives: LIVES, state: { ...START }, plan, found: 0 };
}
export const change = (g) => g.plan[g.night - 1];
export const lookTime = (g) => Math.max(3.5, 6.5 - g.night * 0.3);
/** 暗くなっているあいだに変える */
export function turn(g) { if (change(g)) Object.assign(g.state, change(g).to); }

/** その場所にある置き物（重なるときは手前） */
export function hit(x, y) {
  const near = Object.entries(PLACES).filter(([, p]) => x >= p.x - 3 && x <= p.x + p.w + 3 && y >= p.y - 3 && y <= p.y + p.h + 3);
  near.sort((a, b) => (b[1].z || 0) - (a[1].z || 0) || a[1].w * a[1].h - b[1].w * b[1].h);
  return near[0]?.[0] ?? null;
}
/** at：えらんだ置き物（変化なしは null） */
export function answer(g, at) {
  const right = (change(g)?.at ?? null) === at;
  if (right) g.found += 1; else g.lives -= 1;
  return right;
}
