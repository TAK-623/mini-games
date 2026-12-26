// 損切りサバイバルの画面（描画・操作・音）。ゲームの中身は game.js
import { $, load, save, shareText } from "../../common/ui.js?v=__V__";
import {
  W, H, DURATION, START_CASH, FORCED_CUT, PLAYER, createGame, step, settle, multOf, equityOf, profitOf, titleOf,
} from "./game.js?v=__V__";

const RECORD_KEY = "songiri.record.v1"; // { best, plays, sound }
const FONT = '"Hiragino Sans", "Yu Gothic UI", Meiryo, sans-serif';
const record = load(RECORD_KEY, { best: null, plays: 0, sound: true });

const canvas = $("#stage");
const ctx = canvas.getContext("2d");
const settleButton = $("#settle");
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
let game = null;
let running = false;
let target = W / 2;
let last = 0;
let texts = []; // 浮かぶ文字 { text, color, x, y, left }
let shake = 0;
let colors = {};
const keys = new Set();

/** 「+12.3万円」の形 */
const yen = (v) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v).toFixed(1)}万円`;

// ---- 音 ----

let audio;
/** 短い音を鳴らす */
function beep(freq, length = 0.08, type = "square", volume = 0.05, to = freq) {
  if (!record.sound || !audio) return;
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  const now = audio.currentTime;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  osc.frequency.exponentialRampToValueAtTime(to, now + length);
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + length);
  osc.connect(gain).connect(audio.destination);
  osc.start(now);
  osc.stop(now + length);
}

/** スマホは、指で触ったときでないと音を出せるようにならない */
function wakeAudio() {
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context) return;
  audio ??= new Context();
  if (audio.state === "suspended") audio.resume();
}

const SOUNDS = {
  coin: () => beep(660 + multOf(game) * 130, 0.06),
  hit: () => beep(190, 0.16, "sawtooth", 0.06, 90),
  take: () => { beep(784, 0.09); setTimeout(() => beep(1175, 0.16), 80); },
  cut: () => beep(440, 0.18, "triangle", 0.09, 300),
  forced: () => beep(160, 0.6, "sawtooth", 0.08, 50),
  warning: () => { beep(988, 0.1); setTimeout(() => beep(988, 0.1), 160); setTimeout(() => beep(988, 0.1), 320); },
  crash: () => beep(500, 0.7, "sawtooth", 0.07, 60),
  rally: () => beep(400, 0.4, "square", 0.05, 1200),
};

// ---- 描画 ----

function readColors() {
  const style = getComputedStyle(document.documentElement);
  for (const name of ["bg", "card", "fg", "muted", "line", "up", "down", "gold"]) colors[name] = style.getPropertyValue(`--${name}`).trim();
}

function resize() {
  const ratio = window.devicePixelRatio || 1;
  const box = canvas.getBoundingClientRect();
  canvas.width = Math.round(box.width * ratio);
  canvas.height = Math.round(box.height * ratio);
  ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
  draw();
}

/** 背景：資金の動きを、うすいチャートで描く */
function drawChart() {
  ctx.strokeStyle = colors.line;
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  for (let y = H / 6; y < H; y += H / 6) { ctx.moveTo(0, y); ctx.lineTo(W, y); }
  for (let x = W / 5; x < W; x += W / 5) { ctx.moveTo(x, 0); ctx.lineTo(x, H); }
  ctx.stroke();
  const h = game.history;
  if (h.length < 2) return;
  const lo = Math.min(...h, START_CASH - 30);
  const hi = Math.max(...h, START_CASH + 30);
  ctx.globalAlpha = 0.35;
  ctx.strokeStyle = equityOf(game) >= START_CASH ? colors.up : colors.down;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  h.forEach((v, i) => ctx.lineTo((i / (DURATION * 4)) * W, H - 90 - ((v - lo) / (hi - lo)) * (H - 180)));
  ctx.stroke();
  ctx.globalAlpha = 1;
}

function drawCandle(it) {
  const wick = 7;
  ctx.fillStyle = colors.down;
  ctx.fillRect(it.x - 1, it.y - wick, 2, it.h + wick * 2);
  ctx.beginPath();
  ctx.roundRect(it.x - it.w / 2, it.y, it.w, it.h, 2);
  ctx.fill();
}

function drawCoin(it) {
  const cy = it.y + it.h / 2;
  ctx.fillStyle = colors.gold;
  ctx.beginPath();
  ctx.arc(it.x, cy, it.w / 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#4a3500";
  ctx.font = `700 12px ${FONT}`;
  ctx.fillText("利", it.x, cy + 0.5);
}

/** 自分。含み損益で顔が変わる */
function drawPlayer() {
  const { x } = game;
  const { y, r } = PLAYER;
  const resting = game.rest > 0;
  const mood = game.open <= -8 ? "bad" : game.open < 0 ? "sad" : game.open >= 15 ? "great" : "good";
  ctx.globalAlpha = resting ? 0.5 : game.safe > 0 && Math.floor(game.safe * 14) % 2 ? 0.35 : 1;
  ctx.fillStyle = resting ? colors.muted : game.open < 0 ? "#9db8e8" : "#ffb59e";
  ctx.strokeStyle = colors.fg;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = "#1f2328";
  ctx.fillStyle = "#1f2328";
  for (const side of [-1, 1]) {
    ctx.beginPath();
    if (mood === "bad") { // ＞＜
      ctx.moveTo(x + side * 8, y - 6); ctx.lineTo(x + side * 3, y - 3); ctx.lineTo(x + side * 8, y);
      ctx.stroke();
    } else if (mood === "great") { // ＾＾
      ctx.arc(x + side * 5.5, y - 1, 2.8, Math.PI, 0);
      ctx.stroke();
    } else {
      ctx.arc(x + side * 5, y - 3, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.beginPath();
  if (mood === "good" || mood === "great") ctx.arc(x, y + 2, 5, 0.15 * Math.PI, 0.85 * Math.PI);
  else ctx.arc(x, y + 10, 5, 1.2 * Math.PI, 1.8 * Math.PI);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

function banner(text, color, y = 104) {
  ctx.font = `700 19px ${FONT}`;
  const w = ctx.measureText(text).width + 28;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect((W - w) / 2, y - 18, w, 36, 8);
  ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.fillText(text, W / 2, y + 1);
}

function draw() {
  if (!game) return;
  ctx.save();
  ctx.fillStyle = colors.card;
  ctx.fillRect(0, 0, W, H);
  if (shake > 0 && !reduceMotion.matches) ctx.translate((Math.random() - 0.5) * shake * 20, (Math.random() - 0.5) * shake * 20);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  drawChart();
  game.items.forEach((it) => (it.kind === "coin" ? drawCoin(it) : drawCandle(it)));
  drawPlayer();

  // 含み損益は大きく、いつも見える所に（陰線が重なっても読めるよう、下地を敷く）
  ctx.globalAlpha = 0.88;
  ctx.fillStyle = colors.card;
  ctx.fillRect(-20, -20, W + 40, 96);
  ctx.globalAlpha = 1;
  ctx.font = `700 30px ${FONT}`;
  ctx.fillStyle = game.open > 0.05 ? colors.up : game.open < -0.05 ? colors.down : colors.muted;
  ctx.fillText(game.rest > 0 ? "様子見…" : yen(game.open), W / 2, 34);
  ctx.font = `600 12px ${FONT}`;
  ctx.fillStyle = colors.muted;
  if (game.rest <= 0) ctx.fillText(game.open < -0.05 ? `含み損（放っておくと膨らむ。${Math.abs(FORCED_CUT)}万円で強制ロスカット）` : `含み損益　玉1つ ×${multOf(game).toFixed(1)}`, W / 2, 60);

  const phase = game.event?.phase;
  if (phase === "warning") banner("⚡速報！ 暴落か、急騰か…", "#a85b00");
  if (phase === "crash") banner("暴落！", "#1d4fa8");
  if (phase === "rally") banner("だまし上げ！ 玉が大量発生", "#b92c2c");

  ctx.font = `700 15px ${FONT}`;
  for (const t of texts) {
    ctx.globalAlpha = Math.min(1, t.left * 2);
    ctx.fillStyle = t.color;
    ctx.fillText(t.text, Math.max(50, Math.min(W - 50, t.x)), t.y);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

function updateHud() {
  $("#cash").textContent = `${game.cash.toFixed(1)}万円`;
  $("#time").textContent = Math.ceil(Math.max(0, DURATION - game.time));
  const idle = game.rest > 0 || Math.abs(game.open) < 0.05;
  const text = idle ? "決済" : game.open > 0 ? "利確する" : "損切りする";
  if (settleButton.textContent !== text) settleButton.textContent = text;
  settleButton.className = idle ? "" : game.open > 0 ? "take" : "cut";
}

// ---- 進行 ----

const LABELS = { take: "利確", cut: "損切り", forced: "強制ロスカット" };

function handleLog() {
  for (const e of game.log) {
    SOUNDS[e.kind]?.();
    if (e.kind === "coin" || e.kind === "hit") {
      texts.push({ text: `${e.value > 0 ? "+" : "−"}${Math.abs(e.value).toFixed(1)}`, color: e.value > 0 ? colors.up : colors.down, x: e.x, y: e.y - 6, left: 0.7 });
    } else if (LABELS[e.kind]) {
      texts.push({ text: `${LABELS[e.kind]} ${yen(e.value)}`, color: e.value > 0 ? colors.up : colors.down, x: game.x, y: PLAYER.y - 34, left: 1.3 });
    }
    if (e.kind === "hit") shake = 0.2;
    if (e.kind === "crash" || e.kind === "forced") shake = 0.5;
  }
}

function frame(now) {
  if (!running) return;
  let dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (keys.has("ArrowLeft")) target = game.x - 60;
  if (keys.has("ArrowRight")) target = game.x + 60;
  // 1コマが長いときは刻んで進める（速い陰線がすり抜けないように）
  while (dt > 0 && !game.over) {
    const part = Math.min(dt, 1 / 60);
    step(game, part, target);
    handleLog();
    dt -= part;
    shake = Math.max(0, shake - part);
    texts.forEach((t) => { t.y -= 32 * part; t.left -= part; });
  }
  texts = texts.filter((t) => t.left > 0);
  draw();
  updateHud();
  if (game.over) finish();
  else requestAnimationFrame(frame);
}

function resume() {
  $("#pause").hidden = true;
  running = true;
  last = performance.now();
  requestAnimationFrame(frame);
}

function pause() {
  if (!running) return;
  running = false;
  $("#pause").hidden = false;
}

function start() {
  wakeAudio();
  game = createGame();
  texts = [];
  shake = 0;
  target = W / 2;
  $("#intro").hidden = true;
  $("#result").hidden = true;
  settleButton.disabled = false;
  updateHud();
  resume();
}

function doSettle() {
  if (!running) return;
  game.log = [];
  settle(game);
  handleLog();
  updateHud();
}

function finish() {
  running = false;
  settleButton.disabled = true;
  const profit = profitOf(game);
  const [title, comment] = titleOf(game);
  const s = game.stats;
  const isBest = record.best === null || profit > record.best;
  record.plays += 1;
  if (isBest) record.best = profit;
  save(RECORD_KEY, record);
  $("#r-when").textContent = game.time < DURATION ? "途中で資金が尽きました。称号は" : "大引け。あなたの称号は";
  $("#r-title").textContent = title;
  $("#r-comment").textContent = comment;
  $("#r-profit").textContent = yen(profit);
  $("#r-profit").className = profit >= 0 ? "up" : "down";
  $("#r-best").textContent = isBest && record.plays > 1 ? "自己ベスト更新！" : `自己ベスト ${yen(record.best)}`;
  $("#r-stats").innerHTML = [
    ["利確", `${s.takes}回`], ["損切り", `${s.cuts}回`], ["強制ロスカット", `${s.forced}回`],
    ["最大の含み益", yen(s.bestOpen)], ["暴落で消えた利益", s.wiped > 0 ? yen(-s.wiped) : "なし"], ["含み損を抱えた最長", `${s.longestLoss.toFixed(1)}秒`],
  ].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("");
  $("#share").onclick = () => shareText([
    "損切りサバイバル",
    `1分で ${yen(profit)}　称号：${title}`,
    `利確${s.takes}回・損切り${s.cuts}回・強制ロスカット${s.forced}回`,
    location.origin + location.pathname,
  ].join("\n"));
  // 決済ボタンを連打していても、結果の画面のボタンを押してしまわないように少し待つ
  setTimeout(() => { $("#result").hidden = false; }, 600);
}

// ---- 操作 ----

const toStageX = (e) => {
  const box = canvas.getBoundingClientRect();
  return ((e.clientX - box.left) / box.width) * W;
};
let drag = null; // { id, offset }。指を置いた場所ではなく、動かした分だけ動く（指で自分が隠れないように）
canvas.addEventListener("pointerdown", (e) => {
  if (!running) return;
  // マウスは動かすだけで自分が動くので、クリックは決済に使う（ボタンまで動かすと、自分もずれてしまうため）
  if (e.pointerType === "mouse") { if (e.button === 0) doSettle(); return; }
  drag = { id: e.pointerId, offset: game.x - toStageX(e) };
  target = game.x;
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener("pointermove", (e) => {
  if (!running) return;
  if (drag?.id === e.pointerId) {
    target = toStageX(e) + drag.offset;
    // 端に着いたら基準を取り直し、戻したときにすぐ動くようにする
    if (target < PLAYER.r || target > W - PLAYER.r) {
      target = Math.max(PLAYER.r, Math.min(W - PLAYER.r, target));
      drag.offset = target - toStageX(e);
    }
  } else if (e.pointerType === "mouse" && !drag) {
    target = toStageX(e);
  }
});
for (const type of ["pointerup", "pointercancel"]) canvas.addEventListener(type, (e) => { if (drag?.id === e.pointerId) drag = null; });
settleButton.addEventListener("pointerdown", (e) => { e.preventDefault(); doSettle(); });
settleButton.addEventListener("click", (e) => { if (e.detail === 0) doSettle(); }); // 読み上げ機能などからの操作
addEventListener("keydown", (e) => {
  if (!running) return;
  if (e.key === "ArrowLeft" || e.key === "ArrowRight") { keys.add(e.key); e.preventDefault(); }
  if (e.key === " " || e.key === "Enter") { e.preventDefault(); if (!e.repeat) doSettle(); }
  if (e.key === "Escape") pause();
});
addEventListener("keyup", (e) => {
  if (keys.delete(e.key) && game) target = game.x;
});
document.addEventListener("visibilitychange", () => { if (document.hidden) pause(); });
$("#start").onclick = start;
$("#again").onclick = start;
$("#resume").onclick = () => { wakeAudio(); resume(); };

function showSound() {
  $("#sound").textContent = record.sound ? "🔊" : "🔇";
  $("#sound").setAttribute("aria-label", record.sound ? "音を消す" : "音を出す");
}
$("#sound").onclick = () => { record.sound = !record.sound; save(RECORD_KEY, record); showSound(); };

readColors();
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => { readColors(); draw(); });
addEventListener("resize", resize);
game = createGame();
showSound();
if (record.best !== null) $("#i-best").textContent = `自己ベスト ${yen(record.best)}（${record.plays}回）`;
resize();
updateHud();
