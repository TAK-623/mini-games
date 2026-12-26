// 部屋の絵。状態 s に合わせて描く
export const W = 390;
export const H = 340;

export const START = { clock: [8, 20], curtain: 0.3, moon: 1, tilt: 0, art: 0, people: 3, lamp: 1, gap: -1, door: 0, chair: 1, cups: 1, leaves: 7, rug: 0, cat: 1, shoes: 1, day: 12, flower: "#e0607e", radio: 0, blanket: 0, slippers: 0 };

// 置き物の場所（タップの判定に使う）
export const PLACES = {
  window: { name: "窓", x: 22, y: 42, w: 92, h: 98 },
  clock: { name: "時計", x: 128, y: 34, w: 46, h: 46 },
  art: { name: "絵", x: 186, y: 38, w: 70, h: 52 },
  calendar: { name: "カレンダー", x: 128, y: 92, w: 40, h: 46 },
  door: { name: "ドア", x: 300, y: 72, w: 76, h: 158 },
  shelf: { name: "本棚", x: 184, y: 106, w: 100, h: 118 },
  photo: { name: "写真", x: 188, y: 78, w: 40, h: 30, z: 1, dy: 0 },
  cat: { name: "猫の置き物", x: 246, y: 78, w: 34, h: 30, z: 1 },
  lamp: { name: "スタンド", x: 10, y: 146, w: 40, h: 110 },
  sofa: { name: "ソファ", x: 52, y: 176, w: 116, h: 66 },
  table: { name: "机の上", x: 146, y: 236, w: 66, h: 34, z: 1 },
  vase: { name: "花", x: 212, y: 222, w: 30, h: 48, z: 1 },
  rug: { name: "敷物", x: 92, y: 286, w: 190, h: 46 },
  chair: { name: "いす", x: 238, y: 224, w: 52, h: 80, z: 1 },
  plant: { name: "鉢植え", x: 8, y: 256, w: 60, h: 76 },
  shoes: { name: "ドアの前", x: 298, y: 232, w: 84, h: 34 },
  radio: { name: "ラジオ", x: 300, y: 284, w: 66, h: 42 },
};

const R = (c, x, y, w, h, color, r = 0) => { c.fillStyle = color; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
const O = (c, x, y, a, b, color, turn = 0) => { c.fillStyle = color; c.beginPath(); c.ellipse(x, y, a, b, turn, 0, 7); c.fill(); };
const L = (c, pts, color, w = 2) => { c.strokeStyle = color; c.lineWidth = w; c.lineCap = "round"; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); };

export function draw(c, s, night = 1) {
  R(c, 0, 0, W, H, "#d9ccb4"); // 壁
  for (let x = 10; x < W; x += 26) R(c, x, 0, 10, 236, "#d3c5ab");
  R(c, 0, 236, W, H - 236, "#a9805a");
  for (let y = 252; y < H; y += 20) L(c, [[0, y], [W, y]], "#97704c", 1);
  R(c, 0, 230, W, 8, "#efe6d4");

  // 窓
  R(c, 24, 44, 88, 92, "#7a5a3c", 3); R(c, 30, 50, 76, 80, "#1c2748");
  for (const [x, y] of [[42, 62], [60, 80], [96, 100], [52, 112], [82, 58]]) R(c, x, y, 2, 2, "#fff");
  if (s.moon) O(c, 84, 74, 10, 10, "#fdf3c4");
  L(c, [[68, 50], [68, 130]], "#7a5a3c", 3); L(c, [[30, 90], [106, 90]], "#7a5a3c", 3);
  const cw = 10 + 32 * s.curtain;
  R(c, 22, 42, cw, 100, "#7f9f8d", 3); R(c, 114 - cw, 42, cw, 100, "#7f9f8d", 3);
  for (let i = 8; i < cw; i += 9) { L(c, [[22 + i, 46], [22 + i, 138]], "#6b8a79", 1); L(c, [[114 - i, 46], [114 - i, 138]], "#6b8a79", 1); }
  R(c, 16, 38, 104, 5, "#5d4329", 2);

  // 時計
  O(c, 151, 57, 21, 21, "#5b4330"); O(c, 151, 57, 17, 17, "#fffaf0");
  for (let i = 0; i < 12; i++) { const a = (i / 6) * Math.PI; R(c, 150.3 + 13.5 * Math.sin(a), 56.3 - 13.5 * Math.cos(a), 1.6, 1.6, "#333"); }
  const [h, m] = s.clock;
  const hand = (turn, len, w) => L(c, [[151, 57], [151 + len * Math.sin(turn * 2 * Math.PI), 57 - len * Math.cos(turn * 2 * Math.PI)]], "#222", w);
  hand((h + m / 60) / 12, 8, 2.6); hand(m / 60, 13, 1.6);

  // カレンダー
  R(c, 130, 94, 36, 42, "#fff", 2); R(c, 130, 94, 36, 10, "#b8433a", 2);
  c.fillStyle = "#333"; c.font = "700 20px sans-serif"; c.textAlign = "center"; c.fillText(s.day, 148, 127);

  // 絵
  c.save(); c.translate(221, 60); c.rotate(s.tilt);
  R(c, -32, -20, 64, 40, "#6b4a2a"); R(c, -28, -16, 56, 32, s.art === 2 ? "#26304f" : "#a9d3e8");
  if (s.art === 0) { R(c, -28, 2, 56, 14, "#3f7fae"); c.fillStyle = "#fff"; c.beginPath(); c.moveTo(-4, 2); c.lineTo(-4, -12); c.lineTo(9, 2); c.fill(); R(c, -10, 3, 22, 4, "#8a4b2a", 2); }
  if (s.art === 1) { R(c, -28, 2, 56, 14, "#3f7fae"); }
  if (s.art === 2) { R(c, -28, 2, 56, 14, "#1c2c4c"); c.fillStyle = "#cdd6e6"; c.beginPath(); c.moveTo(-4, 2); c.lineTo(-4, -12); c.lineTo(9, 2); c.fill(); O(c, 16, -9, 4, 4, "#fdf3c4"); }
  c.restore();

  // ドア
  R(c, 304, 74, 68, 158, "#5a4028", 2); R(c, 309, 80, 58, 152, s.door ? "#120f14" : "#8a6240");
  if (s.door) { c.fillStyle = "#8a6240"; c.beginPath(); c.moveTo(367, 80); c.lineTo(367 - 58 + 26 * s.door, 88); c.lineTo(367 - 58 + 26 * s.door, 226); c.lineTo(367, 232); c.fill(); c.fillStyle = "#ffdf9a55"; c.fillRect(309, 80, 26 * s.door, 152); O(c, 346, 160, 3, 3, "#e3c15b"); } else { R(c, 316, 90, 44, 54, "#7a5536", 2); R(c, 316, 154, 44, 66, "#7a5536", 2); O(c, 314, 152, 3, 3, "#e3c15b"); }

  // 本棚・上の置き物
  R(c, 186, 108, 96, 118, "#6e4e30", 2);
  const colors = ["#a8453c", "#3f6c8f", "#d8a64a", "#5b7d52", "#7d5a86", "#c98b5e", "#40525e"];
  for (let row = 0; row < 3; row++) {
    R(c, 191, 113 + row * 37, 86, 31, "#4b3420");
    for (let i = 0; i < 9; i++) { const n = row * 9 + i; if (n === s.gap) continue; const hh = 22 + ((n * 7) % 8); R(c, 193 + i * 9, 144 + row * 37 - hh, 8, hh, colors[(n * 3) % 7]); }
  }
  R(c, 192, 84, 32, 24, "#caa24f", 1); R(c, 195, 87, 26, 18, "#efe9dc");
  for (let i = 0; i < s.people; i++) { const x = 208 + (i - (s.people - 1) / 2) * 7; O(c, x, 94, 2.3, 2.6, "#5b4636"); R(c, x - 2.8, 97, 5.6, 8, ["#7a8fb0", "#b07a7a", "#7ab08a", "#333"][i], 2); }
  c.save(); c.translate(263, 108); c.scale(s.cat, 1); O(c, 0, -8, 9, 9, "#efe7da"); O(c, 6, -19, 6.5, 6, "#efe7da"); c.fillStyle = "#efe7da"; c.beginPath(); c.moveTo(1, -23); c.lineTo(3, -30); c.lineTo(7, -24); c.lineTo(11, -29); c.lineTo(12, -21); c.fill(); O(c, 8, -19, 1, 1.3, "#333"); L(c, [[-8, -4], [-14, -9], [-13, -16]], "#efe7da", 3); c.restore();

  // スタンド
  if (s.lamp) { const g = c.createRadialGradient(30, 172, 4, 30, 172, 96); g.addColorStop(0, "#fff0b8aa"); g.addColorStop(1, "#fff0b800"); c.fillStyle = g; c.fillRect(0, 80, 140, 190); }
  L(c, [[30, 172], [30, 250]], "#4b3b2c", 4); O(c, 30, 252, 15, 4, "#4b3b2c");
  c.fillStyle = s.lamp ? "#ffe9a6" : "#a79a84"; c.beginPath(); c.moveTo(19, 150); c.lineTo(41, 150); c.lineTo(49, 178); c.lineTo(11, 178); c.fill();

  // ソファ
  R(c, 54, 178, 112, 44, "#59708c", 10); R(c, 52, 198, 18, 40, "#4d627b", 7); R(c, 150, 198, 18, 40, "#4d627b", 7); R(c, 68, 206, 84, 28, "#6a82a0", 6); L(c, [[110, 208], [110, 232]], "#59708c", 2);
  if (s.blanket) { R(c, 116, 176, 34, 50, "#d9a35b", 4); for (let i = 0; i < 4; i++) L(c, [[118, 186 + i * 10], [148, 186 + i * 10]], "#b9793a", 2); }

  // 敷物
  O(c, 187, 309, 94, 21, "#8f3f45"); O(c, 187, 309, 78, 16, s.rug ? "#d8c08a" : "#c9756c"); O(c, 187, 309, 50, 10, s.rug ? "#c9756c" : "#d8c08a");
  if (s.slippers) for (const x of [112, 126]) { O(c, x, 294, 5, 8, "#e8dcc4", 0.2); O(c, x, 290, 5, 4, "#c26d5c", 0.2); }

  // 机・カップ・花
  L(c, [[150, 272], [146, 308]], "#5f4128", 5); L(c, [[236, 272], [240, 308]], "#5f4128", 5); R(c, 138, 264, 110, 9, "#7c5738", 3);
  for (let i = 0; i < s.cups; i++) { const x = 168 + i * 24; R(c, x - 7, 251, 14, 13, "#f7f3ea", 3); c.strokeStyle = "#f7f3ea"; c.lineWidth = 2; c.beginPath(); c.arc(x + 8, 257, 4, -1.4, 1.4); c.stroke(); if (i) { L(c, [[x - 2, 247], [x, 242], [x - 2, 237]], "#ffffffaa", 1.5); } }
  R(c, 221, 246, 13, 19, "#6c97a5", 4); for (const [x, y] of [[219, 236], [228, 230], [236, 238]]) { L(c, [[228, 250], [x, y]], "#4d7a48", 1.6); O(c, x, y, 5, 5, s.flower); O(c, x, y, 1.8, 1.8, "#ffe48a"); }

  // いす
  c.save(); c.translate(265, 0); c.scale(s.chair, 1); R(c, -21, 228, 7, 72, "#8a5a36", 2); R(c, -21, 262, 40, 8, "#9c6a42", 2); L(c, [[15, 270], [17, 300]], "#8a5a36", 5); R(c, -18, 236, 5, 22, "#9c6a42"); c.restore();

  // 鉢植え
  c.fillStyle = "#b8643f"; c.beginPath(); c.moveTo(22, 302); c.lineTo(56, 302); c.lineTo(50, 330); c.lineTo(28, 330); c.fill(); R(c, 19, 297, 40, 8, "#c97850", 2);
  for (let i = 0; i < s.leaves; i++) { const a = -1.15 + i * 0.38; const x = 39 + 23 * Math.sin(a), y = 296 - 27 * Math.cos(a); L(c, [[39, 298], [x, y]], "#3f6b3b", 2); O(c, x, y, 5, 10, "#4f8648", a); }

  // くつ・ラジオ
  for (let i = 0; i < s.shoes; i++) for (const d of [0, 13]) { const x = 312 + i * 34 + d; O(c, x, 250, 5, 9, i ? "#a5525a" : "#3b3631"); O(c, x, 254, 3, 4, "#0005"); }
  R(c, 304, 292, 58, 32, "#7b4f35", 5); O(c, 319, 308, 10, 10, "#3a2a20"); R(c, 334, 299, 23, 8, s.radio ? "#ffd86b" : "#c8bda6", 1); O(c, 339, 315, 3, 3, "#e3c15b"); O(c, 351, 315, 3, 3, "#e3c15b"); L(c, [[354, 292], [s.radio ? 372 : 364, 272]], "#999", 1.6);

  c.fillStyle = `rgba(14,16,44,${0.1 + night * 0.018})`; c.fillRect(0, 0, W, H); // 夜が進むほど少し暗い
}
