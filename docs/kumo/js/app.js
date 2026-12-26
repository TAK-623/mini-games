import { $, ask, beep, clamp, fit, good, load, loop, save, shareText } from "../../common/kit.js?v=__V__";
import { HILL, NX, NY, ORDERS, begin, flow, judge, stars, step, temp } from "./game.js?v=__V__";

const KEY = "kumo";
const data = load(KEY, { stars: {} });
const W = 390, H = 290, S = 10, BASE = 272; // BASE：地面の高さ（画面の縦の位置）
const c = fit($("#stage"), W, H);
let no = Math.min(ORDERS.length - 1, Object.keys(data.stars).length);
let g, stop, carry = 0, over = false;
const mark = (n) => "★".repeat(n) + "☆".repeat(3 - n);
const Y = (y) => BASE - y * S;
const motes = Array.from({ length: 46 }, () => ({ x: Math.random() * NX, y: Math.random() * NY, old: Math.random() * 3 }));

function start(i) {
  no = i; g = begin(i); over = false;
  const o = ORDERS[i];
  $("#order").innerHTML = `<select id="pick" aria-label="注文をえらぶ">${ORDERS.map((v, k) => `<option value="${k}" ${k === i ? "selected" : ""}>${k + 1}. ${v.title} ${mark(data.stars[v.id] || 0)}</option>`).join("")}</select>
    <div class="card"><p class="muted">${o.who}からの注文</p><p>${o.text}</p><p class="goal">めあて：<b>${o.goal}</b></p></div>`;
  $("#pick").onchange = (e) => start(+e.target.value);
  const slider = (id, name, left, right, min) => `<label>${name}<div class="slide"><span>${left}</span><input type="range" id="${id}" min="${min}" max="100" value="${g[id]}"><span>${right}</span></div></label>`;
  $("#panel").innerHTML = `<div class="hold"><span>できばえ</span><div><i id="hold"></i></div></div><p id="now" class="muted"></p>
    ${slider("heat", "地面を温める", "弱く", "強く", 0)}${slider("wet", "海からの湿り気", "乾いた", "湿った", 0)}${slider("wind", "風向き", "← 海へ", "山へ →", -100)}
    <button id="reset">はじめから</button>`;
  for (const id of ["heat", "wet", "wind"]) $(`#${id}`).oninput = (e) => { g[id] = +e.target.value; };
  $("#reset").onclick = () => start(no);
  stop?.();
  stop = loop((dt, t) => {
    if ($("#dialog")?.open) return;
    carry += dt;
    while (carry > 0.05) { step(g, 0.05); judge(g, 0.05); carry -= 0.05; }
    draw(t, dt);
    $("#hold").style.width = `${(g.hold / g.order.keep) * 100}%`;
    $("#now").textContent = words();
    if (g.done && !over) { over = true; setTimeout(finish, 900); }
  });
}
function words() {
  const m = g.m;
  const field = m.field > 0.4 ? "雨" : m.field > 0.05 ? "小雨" : m.sky > 1.2 ? "くもり" : m.sky > 0.25 ? "うす雲" : "晴れ";
  const cold = temp(g, 9) < 1;
  const mount = m.mount > (cold ? 0.02 : 0.2) ? (cold ? "雪" : "雨") : m.mount > 0.01 ? (cold ? "小雪" : "小雨") : "降っていない";
  return `いま　畑：${field}　山：${mount}　となり町：${m.town > 0.12 ? "雨（苦情が来ています）" : "静か"}`;
}

function draw(t, dt) {
  const eve = g.order.evening;
  const sky = c.createLinearGradient(0, 0, 0, BASE);
  const winter = g.order.base < 10;
  sky.addColorStop(0, eve ? "#7a8fc9" : winter ? "#8fb0cc" : "#4f9fdc"); sky.addColorStop(1, eve ? "#ffd9a8" : winter ? "#e6eef4" : "#d5eefb");
  c.fillStyle = sky; c.fillRect(0, 0, W, H);
  c.fillStyle = eve ? "#ffb35c" : "#fff3b8"; c.beginPath(); c.arc(eve ? 26 : 340, eve ? 196 : 34, 17, 0, 7); c.fill();

  if (g.order.id === "rainbow" && g.hold > 1) { // 虹（太陽の反対側、雨の上に）
    const a = clamp((g.hold - 1) / 3, 0, 0.75);
    ["#e4483b", "#f28c28", "#f7d038", "#4fb05a", "#3d7edb", "#6a4fb3"].forEach((color, i) => { c.globalAlpha = a; c.strokeStyle = color; c.lineWidth = 4.5; c.beginPath(); c.arc(292, BASE + 6, 158 - i * 4.2, Math.PI, Math.PI * 1.72); c.stroke(); });
    c.globalAlpha = 1;
  }
  // 風のすじ
  c.strokeStyle = "#ffffff88"; c.lineWidth = 1.3;
  for (const p of motes) {
    const [u, w] = flow(g, p.x, p.y);
    const nx = p.x + u * dt * 2.2, ny = p.y + w * dt * 2.2;
    c.beginPath(); c.moveTo(p.x * S + 5, Y(p.y)); c.lineTo((p.x + u * 0.35) * S + 5, Y(p.y + w * 0.35)); c.stroke();
    p.x = nx; p.y = ny; p.old += dt;
    if (p.old > 4 || nx < 0 || nx > NX || ny > NY || ny < HILL[clamp(Math.round(nx), 0, NX - 1)]) { p.x = Math.random() * NX; p.y = HILL[Math.floor(p.x)] + Math.random() * (NY - 10); p.old = 0; }
  }
  // 雨・雪
  for (let x = 0; x < NX; x++) {
    const r = Math.min(1.4, g.rain[x]);
    if (r < 0.03) continue;
    const h = HILL[x];
    const snow = temp(g, h) < 1 || (g.order.id === "snow" && h > 3 && temp(g, 9) < 1);
    const n = Math.ceil(r * 5);
    for (let k = 0; k < n; k++) {
      const s = ((t * (snow ? 0.35 : 1.5) + k * 0.37 + x * 0.61) % 1);
      const py = Y(h + (1 - s) * (12 - h * 0.3));
      const px = x * S + 5 + ((k * 3.7) % 9) - 4 - (1 - s) * g.wind * 0.16;
      if (snow) { c.fillStyle = "#fff"; c.beginPath(); c.arc(px + 2 * Math.sin(t * 2 + k + x), py, 1.7, 0, 7); c.fill(); } else { c.strokeStyle = "#2f6fb5bb"; c.lineWidth = 1.4; c.beginPath(); c.moveTo(px, py); c.lineTo(px + g.wind * 0.03, py + 8); c.stroke(); }
    }
  }
  // 雲
  for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) {
    const v = g.c[y * NX + x];
    if (v < 0.04 || y < HILL[x]) continue;
    const dark = Math.round(255 - clamp((v - 0.5) * 60, 0, 90));
    c.fillStyle = `rgba(${dark},${dark},${Math.min(255, dark + 6)},${clamp(v * 0.85, 0.1, 0.8)})`;
    c.beginPath(); c.arc(x * S + 5 + 2 * Math.sin(x * 7 + y), Y(y) + 2 * Math.cos(y * 5 + x), 7 + clamp(v * 7, 0, 7), 0, 7); c.fill();
  }
  // 地面
  const cold = ground(0);
  c.fillStyle = "#2f77b0"; c.fillRect(0, BASE - 2, 122, H); c.strokeStyle = "#ffffff66"; c.lineWidth = 1.5;
  for (let i = 0; i < 4; i++) { c.beginPath(); for (let x = 0; x <= 118; x += 6) c.lineTo(x, BASE + 3 + i * 4 + Math.sin(x / 9 + t * 2 + i)); c.stroke(); }
  c.fillStyle = winter ? "#a08e6c" : "#7bb04e"; c.beginPath(); c.moveTo(118, H); c.lineTo(122, BASE - 1);
  for (let x = 12; x < NX; x++) c.lineTo(x * S + 5, Y(HILL[x]) - (HILL[x] < 0.3 ? 1 : 0)); c.lineTo(W, BASE - 1); c.lineTo(W, H); c.fill();
  if (cold) { c.fillStyle = "#fff"; c.globalAlpha = snowed; c.beginPath(); c.moveTo(262, Y(HILL[26])); for (let x = 26; x <= 32; x++) c.lineTo(x * S + 5, Y(HILL[x]) - 1); c.lineTo(312, Y(4)); c.lineTo(295, Y(5.5)); c.lineTo(280, Y(3.6)); c.fill(); c.globalAlpha = 1; snowed = clamp(snowed + (g.m.mount > 0.02 ? dt * 0.12 : 0), 0, 1); }
  const hot = clamp((g.heat - 30) / 70, 0, 1);
  if (hot) { c.strokeStyle = `rgba(255,110,60,${0.55 * hot})`; c.lineWidth = 2; for (let i = 0; i < 5; i++) { const x = 146 + i * 16; c.beginPath(); for (let k = 0; k < 5; k++) c.lineTo(x + 3 * Math.sin(k * 1.6 + t * 5), BASE - 5 - k * 5); c.stroke(); } }
  for (let i = 0; i < 8; i++) { c.fillStyle = "#3f7d35"; c.beginPath(); c.arc(136 + i * 12, BASE + 2, 4, 0, 7); c.fill(); }
  for (const [x, color] of [[338, "#b5533c"], [356, "#4b6f94"], [374, "#8a5a86"]]) { c.fillStyle = "#f4ead6"; c.fillRect(x - 6, BASE - 11, 13, 11); c.fillStyle = color; c.beginPath(); c.moveTo(x - 9, BASE - 10); c.lineTo(x + 0.5, BASE - 19); c.lineTo(x + 10, BASE - 10); c.fill(); }
  c.font = "600 11px sans-serif"; c.textAlign = "center"; c.fillStyle = "#fff"; c.fillText("海", 60, H - 5); c.fillText("畑", 178, H - 4); c.fillText("山", 292, H - 4); c.fillText("となり町", 358, H - 4);
}
let snowed = 0;
const ground = () => g.order.id === "snow";

async function finish() {
  const o = ORDERS[no];
  const n = stars(g);
  data.stars[o.id] = Math.max(n, data.stars[o.id] || 0);
  save(KEY, data);
  good();
  const last = no + 1 >= ORDERS.length;
  const here = no;
  const b = await ask(`<h2>注文どおり！ ${mark(n)}</h2>${g.spoil >= 5 ? '<p>ただ、となり町から「急に雨が降ってきた」と苦情が。</p>' : ""}<p>${o.learn}</p>
    <details><summary>このゲームで簡単にした所</summary><p class="muted">本物の空気はもっと乱れ、奥行きもあり、雨つぶの育ち方も複雑です。ここでは「のぼると冷える」「冷えると雲になる」「山を越えると乾く」の3つだけを計算しています。</p></details>`, [last ? "はじめの注文へ" : "次の注文へ", "このまま空をながめる", "結果を共有"]);
  if (b === 0) { snowed = 0; start(last ? 0 : here + 1); }
  if (b === 2) shareText(`雲をつくる人\n「${o.title}」${mark(n)}\nhttps://tak-623.github.io/mini-games/kumo/`);
}
start(no);
