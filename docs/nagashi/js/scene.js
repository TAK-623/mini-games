// 景色と列車の絵。すべてこのゲームのために描いたもの
import { H, W } from "./game.js?v=__V__";

const mod = (a, n) => ((a % n) + n) % n;
const hash = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
const RAIL = 222;

/** 遠くのものほど、カメラを振っても動かない。x：カメラの位置 */
export function sky(c, night) {
  const g = c.createLinearGradient(0, 0, 0, 170);
  if (night) { g.addColorStop(0, "#0b1230"); g.addColorStop(1, "#2a3560"); } else { g.addColorStop(0, "#7fbcec"); g.addColorStop(1, "#e4f3fb"); }
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
}

export function far(c, x, night) {
  const p = x * 0.25;
  c.fillStyle = night ? "#1a2242" : "#8fb3c9";
  c.beginPath();
  c.moveTo(0, 175);
  for (let i = 0; i <= W; i += 6) c.lineTo(i, 125 - 24 * Math.sin((i + p) / 90) - 13 * Math.sin((i + p) / 37));
  c.lineTo(W, 175);
  c.fill();
}

export function near(c, x, night) {
  c.fillStyle = night ? "#17301f" : "#86b95e";
  c.fillRect(0, 165, W, H - 165);
  const each = (gap, k, fn) => { const s = x * k; for (let i = Math.floor(s / gap) - 1; i * gap - s < W + gap; i++) fn(i * gap - s, i); };
  each(74, 0.8, (px, i) => { // 木と家
    if (hash(i) < 0.62) {
      c.fillStyle = night ? "#0f2417" : hash(i + 5) < 0.5 ? "#3f7d3f" : "#5a9444";
      c.beginPath(); c.ellipse(px + 20, 150, 13 + 9 * hash(i + 2), 22 + 14 * hash(i + 3), 0, 0, 7); c.fill();
      c.fillStyle = night ? "#1b140d" : "#6b4a2f"; c.fillRect(px + 18, 166, 5, 16);
    } else {
      c.fillStyle = night ? "#2a2c3a" : "#f1e6d2"; c.fillRect(px, 142, 46, 34);
      c.fillStyle = night ? "#1c1d29" : "#b5533c"; c.beginPath(); c.moveTo(px - 5, 143); c.lineTo(px + 23, 122); c.lineTo(px + 51, 143); c.fill();
      c.fillStyle = night ? "#ffd978" : "#6f93ad"; c.fillRect(px + 9, 152, 10, 10); c.fillRect(px + 27, 152, 10, 10);
    }
  });
  c.fillStyle = night ? "#22231f" : "#9a9080"; c.fillRect(0, RAIL - 6, W, 22); // 線路の砂利
  each(16, 1, (px) => { c.fillStyle = night ? "#151511" : "#6d6457"; c.fillRect(px, RAIL + 1, 7, 6); });
  c.fillStyle = night ? "#6a6f7a" : "#565b61"; c.fillRect(0, RAIL - 2, W, 3);
}

export function front(c, x, night) {
  const each = (gap, k, fn) => { const s = x * k; for (let i = Math.floor(s / gap) - 1; i * gap - s < W + gap; i++) fn(i * gap - s, i); };
  each(26, 1.35, (px, i) => {
    c.fillStyle = night ? "#10261a" : ["#5e9a3c", "#73ad48", "#4f8a38"][mod(i, 3)];
    c.beginPath(); c.moveTo(px, H); c.quadraticCurveTo(px + 8, 250 - 14 * hash(i), px + 15, 246 - 12 * hash(i + 9)); c.quadraticCurveTo(px + 18, 270, px + 27, H); c.fill();
    if (!night && hash(i + 4) > 0.6) { c.fillStyle = "#f7d23e"; c.beginPath(); c.arc(px + 15, 247 - 12 * hash(i + 9), 4, 0, 7); c.fill(); }
  });
}

const box = (c, x, y, w, h, r, color) => { c.fillStyle = color; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
const wheels = (c, x, w, night) => {
  c.fillStyle = night ? "#0c0c10" : "#33363b";
  for (const d of [16, 32, w - 34, w - 18]) { c.beginPath(); c.arc(x + d, RAIL - 6, 6, 0, 7); c.fill(); }
  c.fillRect(x + 8, RAIL - 14, w - 16, 5);
};

/** 列車を描く。nose：先頭の位置（右向きに走る） */
export function train(c, id, nose) {
  const top = RAIL - 68;
  if (id === "local") {
    const x = nose - 205;
    wheels(c, x, 205);
    box(c, x, top, 205, 56, 8, "#f3ead6"); box(c, x, top + 34, 205, 16, 0, "#d9682b"); c.fillStyle = "#8c8f94"; c.fillRect(x + 6, top - 4, 193, 6);
    for (let i = 0; i < 6; i++) box(c, x + 34 + i * 23, top + 11, 17, 17, 2, "#34495c");
    for (const d of [10, 178]) box(c, x + d, top + 9, 15, 41, 2, "#b9c1c6");
    box(c, x + 197, top + 10, 8, 19, 2, "#22313d"); box(c, x + 200, top + 38, 5, 6, 2, "#fff6c4");
  } else if (id === "freight") {
    const x = nose - 120;
    wheels(c, x, 120);
    box(c, x, top + 2, 120, 54, 5, "#1f4e8c"); box(c, x, top + 38, 120, 7, 0, "#f2f2f2"); box(c, x + 98, top + 10, 19, 17, 2, "#1b2836"); box(c, x + 6, top + 10, 14, 17, 2, "#1b2836");
    for (let i = 0; i < 4; i++) box(c, x + 30 + i * 16, top + 14, 9, 15, 1, "#143a6b");
    for (let k = 0; k < 2; k++) {
      const y = x - 108 - k * 108;
      wheels(c, y, 102);
      c.fillStyle = "#4a4d52"; c.fillRect(y, RAIL - 18, 104, 6);
      box(c, y + 3, top + 8, 47, 43, 1, ["#b3392f", "#2f7d5b"][k]); box(c, y + 53, top + 8, 47, 43, 1, ["#d8a02c", "#6c5a94"][k]);
      c.strokeStyle = "#0003"; for (let j = 0; j < 12; j++) { c.beginPath(); c.moveTo(y + 8 + j * 8, top + 10); c.lineTo(y + 8 + j * 8, top + 49); c.stroke(); }
    }
  } else if (id === "bullet") {
    for (let k = 0; k < 2; k++) {
      const w = k ? 160 : 200;
      const x = k ? nose - 362 : nose - 200;
      wheels(c, x, k ? w : 140);
      c.fillStyle = "#f7f9fb"; c.beginPath();
      if (k) c.roundRect(x, top + 4, w, 52, 4);
      else { c.moveTo(x, top + 4); c.lineTo(x + 96, top + 4); c.bezierCurveTo(x + 140, top + 6, x + 196, top + 34, x + 200, top + 49); c.quadraticCurveTo(x + 198, top + 56, x + 186, top + 56); c.lineTo(x, top + 56); }
      c.fill();
      c.fillStyle = "#14746f"; c.fillRect(x, top + 34, k ? w : 148, 7); c.fillStyle = "#f0a83c"; c.fillRect(x, top + 43, k ? w : 166, 2.5);
      for (let i = 0; i < (k ? 9 : 5); i++) box(c, x + 10 + i * 16, top + 16, 9, 10, 3, "#2b3b49");
      if (!k) { c.fillStyle = "#22313d"; c.beginPath(); c.moveTo(x + 108, top + 9); c.quadraticCurveTo(x + 136, top + 13, x + 152, top + 25); c.lineTo(x + 116, top + 23); c.fill(); }
    }
  } else {
    const night = id === "night";
    const [body, line, glass] = night ? ["#223a78", "#e8dfc4", "#ffe08a"] : ["#eef0f2", "#c22f56", "#2c3c4b"];
    for (let k = 0; k < 2; k++) {
      const x = nose - 158 - k * 164;
      wheels(c, x, 158, night);
      c.fillStyle = body; c.beginPath();
      if (k) c.roundRect(x, top, 158, 56, 3);
      else { c.moveTo(x, top); c.lineTo(x + 128, top); c.quadraticCurveTo(x + 150, top + 12, x + 158, top + 40); c.lineTo(x + 158, top + 56); c.lineTo(x, top + 56); }
      c.fill();
      c.fillStyle = line; c.fillRect(x, top + 35, k ? 158 : 156, 5); if (!night) c.fillRect(x, top + 44, k ? 158 : 158, 9);
      for (let i = 0; i < (k ? 7 : 5); i++) box(c, x + 12 + i * 20, top + 12, 14, 15, 2, glass);
      if (!k) { c.fillStyle = "#1b2632"; c.beginPath(); c.moveTo(x + 122, top + 8); c.lineTo(x + 133, top + 8); c.quadraticCurveTo(x + 146, top + 17, x + 150, top + 29); c.lineTo(x + 122, top + 29); c.fill(); box(c, x + 150, top + 44, 7, 5, 2, "#fff3b0"); }
    }
  }
}

/** 撮れた写真を作る。少しずつずらした絵を重ねて、ぶれと流れを出す */
export function develop(c, photo) {
  const night = photo.id === "night";
  const n = Math.max(1, Math.min(40, Math.ceil(Math.max(Math.abs(photo.flow) * 1.35, Math.abs(photo.trainBlur)) * 1.2)));
  const k = c.canvas.width / W;
  const layer = document.createElement("canvas");
  layer.width = c.canvas.width; layer.height = c.canvas.height;
  const d = layer.getContext("2d");
  d.setTransform(k, 0, 0, k, 0, 0);
  for (let i = 0; i < n; i++) {
    const s = n === 1 ? 0 : i / (n - 1) - 0.5;
    sky(d, night);
    const x = photo.x + photo.flow * s * BOOST;
    far(d, x, night); near(d, x, night);
    train(d, photo.id, photo.noseAt + photo.trainBlur * s * BOOST);
    front(d, x, night);
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha = 1 / (i + 1);
    c.drawImage(layer, 0, 0);
    c.restore();
  }
}
const BOOST = 3; // 小さな画面でも流れが見えるように、ぶれを強めに描く
