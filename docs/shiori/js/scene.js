// 書庫の絵。状態を受け取って canvas に描くだけで、状態は変えない
import { MEMBERS, RANKS, capOf, rankOf } from "./game.js?v=__V__";

export const W = 360;
export const H = 220;
const FLOOR = 186;
const SPOT = { research: 62, write: 172, tidy: 286 };
const SPINES = ["#e2574c", "#e5a53b", "#4aa3a2", "#7b8ee0", "#e58fb1", "#8a6fb0", "#d9d2c0", "#5b8c5a"];
const WALLS = ["#4b5a78", "#46617a", "#4a5878", "#535a72", "#3c5670", "#5a5f8e"];

/** 時刻ごとの空の色 */
function sky(hour) {
  if (hour < 5 || hour >= 19) return "#18213a";
  if (hour < 7) return "#f2b28c";
  if (hour < 17) return "#8fc7e8";
  return "#ee9a62";
}

function box(ctx, x, y, w, h, color) { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); }

function room(ctx, s, hour) {
  const rank = rankOf(s);
  box(ctx, 0, 0, W, H, WALLS[rank]);
  box(ctx, 0, FLOOR, W, H - FLOOR, "#7a4e34");
  for (let x = -20; x < W; x += 46) box(ctx, x, FLOOR + 12, 44, 1, "#66402a");
  // 窓
  box(ctx, 16, 24, 62, 62, "#6b4530");
  box(ctx, 20, 28, 54, 54, sky(hour));
  if (hour < 5 || hour >= 19) {
    ctx.fillStyle = "#f7e9b8";
    ctx.beginPath(); ctx.arc(58, 42, 7, 0, 7); ctx.fill();
    for (const [x, y] of [[28, 38], [38, 56], [64, 64], [30, 72]]) box(ctx, x, y, 2, 2, "#fff");
  } else {
    ctx.fillStyle = "#ffffffb0";
    ctx.beginPath(); ctx.arc(40, 52, 7, 0, 7); ctx.arc(49, 49, 9, 0, 7); ctx.arc(58, 53, 6, 0, 7); ctx.fill();
  }
  box(ctx, 45, 28, 4, 54, "#6b4530"); box(ctx, 20, 53, 54, 4, "#6b4530");
}

/** 奥の本棚。次の段までの進み具合だけ本が並ぶ */
function shelves(ctx, s) {
  const rank = rankOf(s);
  const from = RANKS[rank].need;
  const to = RANKS[rank + 1]?.need;
  const x = 96, y = 16, w = 248, rows = 4, step = 32, slots = 38;
  box(ctx, x - 5, y - 5, w + 10, rows * step + 8, "#6b4530");
  const filled = to ? Math.floor((s.books - from) / (to - from) * rows * slots) : rows * slots;
  for (let r = 0; r < rows; r++) {
    box(ctx, x, y + r * step, w, step - 4, "#3f2a20");
    for (let i = 0; i < slots; i++) {
      if (r * slots + i >= filled) break;
      const k = (r * 53 + i * 31 + rank * 7) % 97;
      const h = 17 + (k % 9);
      box(ctx, x + 2 + i * 6.45, y + r * step + step - 4 - h, 5.4, h, SPINES[k % SPINES.length]);
    }
  }
}

function furniture(ctx, s) {
  // ネタを貼る板
  const notes = Math.ceil(s.ideas / capOf(s) * 12 - 0.01);
  box(ctx, 16, 96, 62, 40, "#b98a5e");
  for (let i = 0; i < notes; i++) box(ctx, 20 + (i % 6) * 9.4, 100 + Math.floor(i / 6) * 17, 7.5, 12, i % 3 ? "#fdf3c4" : "#cfe8f4");
  // 執筆の机
  box(ctx, 140, 158, 74, 6, "#a06a44"); box(ctx, 146, 164, 5, 22, "#8a5a3c"); box(ctx, 203, 164, 5, 22, "#8a5a3c");
  box(ctx, 190, 153, 14, 5, "#fff");
  // はしご
  ctx.strokeStyle = "#c79a63"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(322, FLOOR); ctx.lineTo(334, 18); ctx.moveTo(342, FLOOR); ctx.lineTo(352, 18);
  for (let i = 1; i < 9; i++) { const y = FLOOR - i * 18; const d = i * 1.25; ctx.moveTo(322 + d, y); ctx.lineTo(342 + d, y); }
  ctx.stroke();
}

/** 床に積まれた本 */
function pile(ctx, s) {
  const n = Math.ceil(s.pile / capOf(s) * 30 - 0.01);
  for (let i = 0; i < n; i++) {
    const col = i % 3;
    const row = Math.floor(i / 3);
    box(ctx, 218 + col * 23 + (row * 7 + col * 3) % 4, FLOOR + 14 - row * 5 - 5, 19, 4.4, SPINES[(i * 5 + 2) % 8]);
  }
}

function member(ctx, m, job, x, y, t, reduce) {
  const hop = reduce ? 0 : Math.abs(Math.sin(t * 4 + x)) * 3;
  ctx.save();
  ctx.translate(x, y - hop);
  ctx.fillStyle = "#00000033";
  ctx.beginPath(); ctx.ellipse(0, hop + 1, 11, 3, 0, 0, 7); ctx.fill();
  // 房と体
  ctx.strokeStyle = "#f2d27a"; ctx.lineWidth = 2; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(0, -40); ctx.quadraticCurveTo(1, -48, 8 + (reduce ? 0 : Math.sin(t * 3 + x) * 2), -47); ctx.stroke();
  ctx.fillStyle = m.color;
  ctx.beginPath(); ctx.moveTo(-11, -34); ctx.quadraticCurveTo(-11, -40, -5, -40); ctx.lineTo(5, -40); ctx.quadraticCurveTo(11, -40, 11, -34);
  ctx.lineTo(11, 0); ctx.lineTo(0, -8); ctx.lineTo(-11, 0); ctx.closePath(); ctx.fill();
  // 顔
  ctx.fillStyle = "#2a1d1b";
  if (!reduce && (t + x) % 4 < 0.14) { ctx.fillRect(-6, -27, 4, 1.5); ctx.fillRect(2, -27, 4, 1.5); } else { ctx.beginPath(); ctx.arc(-4, -27, 1.9, 0, 7); ctx.arc(4, -27, 1.9, 0, 7); ctx.fill(); }
  ctx.strokeStyle = "#2a1d1b"; ctx.lineWidth = 1.3;
  ctx.beginPath(); ctx.arc(0, -23.5, 2.4, 0.3, 2.84); ctx.stroke();
  // 手に持つもの
  if (job === "research") {
    ctx.strokeStyle = "#f4f1e6"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(14, -20, 4.5, 0, 7); ctx.moveTo(11, -16); ctx.lineTo(7, -11); ctx.stroke();
  } else if (job === "write") {
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 2.4;
    const d = reduce ? 0 : Math.sin(t * 9 + x) * 2;
    ctx.beginPath(); ctx.moveTo(9 + d, -10); ctx.lineTo(16 + d, -22); ctx.stroke();
  } else {
    box(ctx, 7, -20, 12, 9, "#d9d2c0"); box(ctx, 7, -20, 3, 9, "#5b8c5a");
  }
  ctx.restore();
}

/** 団員の立ち位置。同じ仕事の団員は横に並ぶ */
export function places(s) {
  const out = {};
  for (const job of Object.keys(SPOT)) {
    const here = MEMBERS.filter((m) => s.crew[m.id]?.job === job);
    const gap = Math.min(27, 96 / Math.max(1, here.length));
    here.forEach((m, i) => { out[m.id] = { x: SPOT[job] + (i - (here.length - 1) / 2) * gap, y: FLOOR + 14 + (i % 2) * 11 }; });
  }
  return out;
}

/** 1枚描く。view は表示用の位置と、飛んでいる紙・吹き出し */
export function draw(ctx, s, view, t, reduce) {
  const now = new Date();
  room(ctx, s, now.getHours());
  shelves(ctx, s);
  furniture(ctx, s);
  pile(ctx, s);
  const crew = MEMBERS.filter((m) => s.crew[m.id]).sort((a, b) => view.at[a.id].y - view.at[b.id].y);
  for (const m of crew) member(ctx, m, s.crew[m.id].job, view.at[m.id].x, view.at[m.id].y, t, reduce);
  if (view.paper) {
    const { x, y } = view.paper;
    ctx.save(); ctx.translate(x, y); ctx.rotate(reduce ? 0 : Math.sin(t * 3) * 0.2);
    ctx.shadowColor = "#fff3b0"; ctx.shadowBlur = 12;
    ctx.fillStyle = "#fffdf0"; ctx.beginPath(); ctx.moveTo(-15, 0); ctx.lineTo(15, -9); ctx.lineTo(3, 11); ctx.closePath(); ctx.fill();
    ctx.shadowBlur = 0; ctx.fillStyle = "#d9cfa6"; ctx.beginPath(); ctx.moveTo(-3, 3); ctx.lineTo(15, -9); ctx.lineTo(3, 11); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  if (view.talk) {
    const p = view.at[view.talk.id];
    ctx.font = '12px "Hiragino Sans", "Yu Gothic UI", Meiryo, sans-serif';
    const w = ctx.measureText(view.talk.text).width + 16;
    const x = Math.max(4, Math.min(W - w - 4, p.x - w / 2));
    const y = p.y - 78;
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.roundRect(x, y, w, 22, 8); ctx.moveTo(p.x - 5, y + 21); ctx.lineTo(p.x, y + 28); ctx.lineTo(p.x + 5, y + 21); ctx.fill();
    ctx.fillStyle = "#1f2328"; ctx.textBaseline = "middle"; ctx.fillText(view.talk.text, x + 8, y + 11.5);
  }
}
