// 流し撮りの計算（画面に触らない）。速さは画面上の 1秒あたりの幅（ファインダーの幅が 390）
import { clamp } from "../../common/kit.js?v=__V__";

export const W = 390;
export const H = 300;
export const GAIN = 2; // 指を1動かすと、カメラは2振れる
export const SHUTTERS = [500, 125, 60, 30, 15];

export const TRAINS = [
  { id: "local", name: "ローカル線の気動車", speed: 230, length: 210, note: "1両でのんびり。まずはこれから。" },
  { id: "freight", name: "貨物列車", speed: 300, length: 330, note: "長いので、先頭の機関車をねらう。" },
  { id: "express", name: "特急", speed: 430, length: 320, note: "指を先に動かしはじめるのがコツ。" },
  { id: "night", name: "夜行列車", speed: 340, length: 320, night: true, note: "夜は窓の明かりが線になる。" },
  { id: "bullet", name: "超特急", speed: 700, length: 360, note: "一瞬で通りすぎる。" },
];

export const NOSE_IDEAL = 0.74; // 先頭が、画面の左から 74% の位置だとよい構図

/** 撮った瞬間の速さから、ぶれの長さと点数を決める */
export function judge({ train, shutter, camSpeed, noseAt }) {
  const t = 1 / shutter;
  const trainBlur = (train.speed - camSpeed) * t;
  const flow = camSpeed * t;
  const sharp = Math.round(40 * clamp(1 - (Math.abs(trainBlur) - 1.2) / 9, 0, 1));
  const wind = Math.round(35 * clamp((Math.abs(flow) - 0.8) / 9, 0, 1));
  const off = Math.abs(noseAt / W - NOSE_IDEAL);
  const frame = noseAt < 40 || noseAt - train.length > W - 40 ? 0 : Math.round(25 * clamp(1 - (off - 0.06) / 0.5, 0, 1));
  return { trainBlur, flow, sharp, wind, frame, total: sharp + wind + frame, noseAt };
}

export function advice(r, shutter, train, camSpeed) {
  if (r.frame === 0) return "列車が画面に入っていない。先頭が右寄りに来たところで指を離そう。";
  const ratio = camSpeed / train.speed;
  if (r.sharp < 20) {
    if (ratio < 0.4) return "カメラがほとんど動いていない。列車を追いかけて指を動かし、動かしたまま離そう。";
    return ratio < 1 ? "カメラの振りが、列車より少し遅い。指を離す直前まで、速さをゆるめないで。" : "カメラの振りが、列車より速い。先頭の位置が動かないように、少しゆっくり。";
  }
  if (r.wind < 18) return shutter >= 125 ? "列車はくっきり。シャッターをもっと遅く（数字を小さく）すると、背景が流れる。" : "列車は止まった。もう一段遅いシャッターに挑戦しよう。";
  if (r.frame < 15) return "ぶれと流れは上出来。先頭の前に少し空きを作ると、走っていく感じが出る。";
  if (r.total >= 95) return "文句なしの一枚。列車だけが止まり、世界が流れている。";
  return "いい一枚。シャッターを遅くするほど背景は流れるが、列車もぶれやすくなる。";
}

export const rank = (n) => (n >= 90 ? "金" : n >= 75 ? "銀" : n >= 55 ? "銅" : "");
