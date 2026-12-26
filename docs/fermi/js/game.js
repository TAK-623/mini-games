// 桁あてフェルミの計算（画面に触らない）
import { rng, shuffle } from "../../common/kit.js?v=__V__";

export const ROUND = 5;
export const HINT_COST = 20;

/** 大きな数を「約3.2万」のように読む */
export function read(n) {
  const units = [[1e12, "兆"], [1e8, "億"], [1e4, "万"]];
  for (const [size, name] of units) {
    if (n >= size * 0.9995) return trim(n / size) + name;
  }
  return n >= 100 ? Math.round(Number(n.toPrecision(2))).toLocaleString("ja-JP") : trim(n);
}
const trim = (v) => (v >= 100 ? Math.round(Number(v.toPrecision(2))).toLocaleString("ja-JP") : String(Number(v.toPrecision(2))));

/** ずれを桁で数える（10倍ちがえば1桁） */
export const miss = (guess, answer) => Math.abs(Math.log10(guess) - Math.log10(answer));

/** 半桁（約3倍）までは満点。そこから1桁ずれるごとに50点減る */
export function score(guess, answer, hinted) {
  const base = Math.max(0, 100 - 50 * Math.max(0, miss(guess, answer) - 0.5));
  return Math.max(0, Math.round(base - (hinted ? HINT_COST : 0)));
}

/** 今日の5問。全問を1回ずつ出し終えるまで、同じ問題は出ない */
export function daily(day, count) {
  const rounds = Math.floor(count / ROUND);
  const lap = Math.floor(day / rounds);
  const order = shuffle([...Array(count).keys()], rng(lap * 7919 + 31));
  const at = (((day % rounds) + rounds) % rounds) * ROUND;
  return order.slice(at, at + ROUND);
}

export const title = (total) =>
  total >= 480 ? "見積もりの達人" : total >= 400 ? "数字に強い人" : total >= 300 ? "なかなかの勘" : total >= 180 ? "のびざかり" : "これからが楽しみ";
