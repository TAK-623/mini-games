import { $, ask, beep, bad, fit, good, load, loop, onDrag, save, shareText } from "../../common/kit.js?v=__V__";
import { ERAS, ERA_TIME, GENES, H, KINDS, MAX, W, cost, create, era, maxEnergy, mean, step } from "./game.js?v=__V__";

const KEY = "ikimono";
const data = load(KEY, { genes: [2, 2, 2, 2], best: 0, wins: 0 });
const app = $("#app");
const LINES = ["#e4572e", "#2e86ab", "#f3a712", "#5b8c5a", "#a05195", "#d45087", "#3a5a98", "#7a9e3f", "#c97b3d", "#4aa6a0", "#8c6bb1", "#b33951"];
let g, c, stop, speed = 1, follow = null, flash = 0;
const f1 = (v) => v.toFixed(1);

/** 部品の値から、姿をそのまま絵にする */
function drawBeast(k, x, y, genes, color, turn = 1, size = 1, t = 0) {
  const [sp, sz, fur, eye] = genes;
  const r = (5 + sz * 1.7) * size;
  k.save(); k.translate(x, y); k.scale(turn, 1);
  k.strokeStyle = color; k.lineWidth = Math.max(1.2, r * 0.22); k.lineCap = "round";
  const leg = r * (0.45 + sp * 0.2);
  for (const [d, p] of [[-0.6, 0], [-0.25, 2], [0.25, 1], [0.6, 3]]) { const s = Math.sin(t * (6 + sp * 3) + p * 1.6) * leg * 0.35; k.beginPath(); k.moveTo(r * d, r * 0.4); k.lineTo(r * d + s, r * 0.5 + leg); k.stroke(); }
  if (fur > 0.6) { k.lineWidth = Math.max(0.8, r * 0.1); for (let i = 0; i < 16; i++) { const a = Math.PI + (i / 15) * Math.PI; const m = r * (1 + fur * 0.09); k.beginPath(); k.moveTo(Math.cos(a) * r, Math.sin(a) * r * 0.7); k.lineTo(Math.cos(a - 0.12) * m * 1.05, Math.sin(a) * m * 0.78); k.stroke(); } }
  k.fillStyle = color; k.beginPath(); k.ellipse(0, 0, r, r * 0.68, 0, 0, 7); k.fill();
  k.beginPath(); k.arc(r * 0.95, -r * 0.35, r * 0.52, 0, 7); k.fill();
  const e = r * (0.1 + eye * 0.055);
  k.fillStyle = "#fff"; k.beginPath(); k.arc(r * 1.12, -r * 0.42, e + r * 0.06, 0, 7); k.fill();
  k.fillStyle = "#1c1c1c"; k.beginPath(); k.arc(r * 1.17, -r * 0.42, e * 0.6, 0, 7); k.fill();
  k.restore();
}

function design() {
  stop?.();
  const genes = data.genes;
  app.innerHTML = `<div class="card"><h2>生き物を設計する</h2><p>4つの部品を決めて、世界に放します。<b>放したあとは、手を出せません。</b>子は親と少しだけちがい、世界は何度も変わります。${ERAS}つの時代を、子孫は生きのびるでしょうか。</p></div>
    <canvas id="view" role="img" aria-label="生き物の姿"></canvas>
    <div class="parts">${GENES.map(([id, name, note], i) => `<label><b>${name}</b> <output id="o${i}">${genes[i]}</output><input type="range" min="0" max="${MAX}" step="1" value="${genes[i]}" data-i="${i}" aria-label="${name}"><small>${note}</small></label>`).join("")}</div>
    <p id="need" class="center"></p><button class="primary wide" id="go">この生き物を放す</button><p class="muted center">最長 ${Math.floor(data.best)}年 ・ ${ERAS}つの時代をこえた回数 ${data.wins}</p>`;
  c = fit($("#view"), W, 130);
  const show = () => {
    c.fillStyle = "#cfe8c9"; c.fillRect(0, 0, W, 130); c.fillStyle = "#a9cf9b"; c.fillRect(0, 104, W, 26);
    drawBeast(c, W / 2 - 8, 72, genes, LINES[0], 1, 3);
    genes.forEach((v, i) => { $(`#o${i}`).textContent = v; });
    const n = cost(genes, KINDS.mild);
    $("#need").innerHTML = `1匹が必要とする食べ物：<b>${"🍎".repeat(Math.max(1, Math.round(n * 1.4)))}</b>`;
  };
  app.querySelectorAll("[data-i]").forEach((el) => { el.oninput = () => { genes[+el.dataset.i] = +el.value; show(); }; });
  show();
  $("#go").onclick = () => { save(KEY, data); release(); };
}

function release() {
  g = create(data.genes); follow = null; flash = 3;
  app.innerHTML = `<div class="row head"><b id="era"></b><span id="count" class="muted"></span><button id="quit">やめる</button></div>
    <div class="eras">${g.eras.map((_, i) => `<i data-e="${i}"></i>`).join("")}</div>
    <canvas id="field" role="img" aria-label="生き物のようす"></canvas>
    <div class="row speeds">${[1, 3, 8].map((v) => `<button data-s="${v}" class="${v === speed ? "on" : ""}">${v === 1 ? "ふつう" : `${v}倍`}</button>`).join("")}</div>
    <p id="one" class="muted">生き物をタップすると、1匹を追いかけます。</p>
    <canvas id="tree" role="img" aria-label="系統図"></canvas><p class="muted center">最初の12匹の子孫の数。色は、だれの子孫かを表します。</p>`;
  c = fit($("#field"), W, H);
  const tree = fit($("#tree"), W, 90);
  $("#quit").onclick = design;
  app.querySelectorAll("[data-s]").forEach((b) => { b.onclick = () => { speed = +b.dataset.s; app.querySelectorAll("[data-s]").forEach((o) => o.classList.toggle("on", o === b)); }; });
  onDrag($("#field"), W, { start(p) { let best = 26; follow = null; for (const b of g.beasts) { const d = Math.hypot(b.x - p.x, b.y - p.y); if (d < best) { best = d; follow = b; } } } });
  stop?.();
  let shown = -1;
  stop = loop((dt, t) => {
    let left = dt * speed;
    while (left > 0 && !g.end) { const d = Math.min(0.05, left); if (step(g, d).includes("era")) { flash = 3; beep(300, 0.4, { type: "triangle", to: 420 }); } left -= d; }
    flash = Math.max(0, flash - dt);
    field(t);
    const sec = Math.floor(g.time * 2);
    if (sec !== shown) { shown = sec; info(tree); }
    if (g.end) { stop(); setTimeout(finish, 700); }
  });
}
function info(tree) {
  $("#era").textContent = `${g.era + 1}. ${era(g).name}`;
  $("#count").textContent = `${Math.floor(g.time)}年目 ・ ${g.beasts.length}匹 ・ ${g.gen}代目`;
  app.querySelectorAll("[data-e]").forEach((el, i) => { el.style.setProperty("--p", `${Math.max(0, Math.min(1, g.time / ERA_TIME - i)) * 100}%`); });
  if (follow) $("#one").innerHTML = follow.e > 0 && g.beasts.includes(follow) ? `<b style="color:${LINES[follow.line]}">●</b> ${follow.gen}代目 ・ ${Math.floor(follow.age)}歳 ・ 子ども${follow.kids}匹<br>${GENES.map(([, n], i) => `${n}${f1(follow.genes[i])}`).join("　")}` : `${follow.gen}代目の1匹は${follow.caught ? "敵につかまった" : follow.age > 30 ? "年をとって、静かに倒れた" : "食べ物が足りず、力つきた"}。子ども${follow.kids}匹。`;
  family(tree, W, 90);
}
function family(k, w, h) {
  const total = ERAS * ERA_TIME;
  const top = Math.max(20, ...g.history.map((p) => p.n));
  k.fillStyle = "#8881"; k.clearRect(0, 0, w, h); k.fillRect(0, 0, w, h);
  g.history.forEach((p) => {
    let y = h;
    p.lines.forEach((n, i) => { if (!n) return; const u = (n / top) * (h - 6); y -= u; k.fillStyle = LINES[i]; k.fillRect((p.t / total) * w, y, w / total + 0.7, u); });
  });
  k.strokeStyle = "#8886"; for (let i = 1; i < ERAS; i++) { k.beginPath(); k.moveTo((i / ERAS) * w, 0); k.lineTo((i / ERAS) * w, h); k.stroke(); }
}
function field(t) {
  const k = era(g);
  c.fillStyle = k.sky; c.fillRect(0, 0, W, H);
  for (let i = 0; i < 26; i++) { c.fillStyle = "#0000000c"; c.beginPath(); c.ellipse((i * 83) % W, (i * 47) % H, 14 + (i % 5) * 4, 5, 0, 0, 7); c.fill(); }
  for (const f of g.food) { c.fillStyle = "#c2352b"; c.beginPath(); c.arc(f.x, f.y, f.e > 10 ? 4.4 : 2.8, 0, 7); c.fill(); c.strokeStyle = "#3f7a35"; c.lineWidth = 1.3; c.beginPath(); c.moveTo(f.x, f.y - 3); c.lineTo(f.x + 2, f.y - 6); c.stroke(); }
  for (const b of g.beasts) {
    drawBeast(c, b.x, b.y, b.genes, LINES[b.line], Math.cos(b.a) < 0 ? -1 : 1, b.age < 3 ? 0.65 : 1, t + b.id);
    if (b.e < maxEnergy(b) * 0.2) { c.fillStyle = "#555"; c.font = "9px sans-serif"; c.textAlign = "center"; c.fillText("…", b.x, b.y - 14); }
  }
  if (follow && g.beasts.includes(follow)) { c.strokeStyle = "#ffdf4d"; c.lineWidth = 2.5; c.beginPath(); c.arc(follow.x, follow.y, 20, 0, 7); c.stroke(); }
  if (k.cold > 0.5) for (let i = 0; i < 34; i++) { c.fillStyle = "#fff"; c.beginPath(); c.arc((i * 71 + 12 * Math.sin(t + i)) % W, (i * 43 + t * 26) % H, 1.8, 0, 7); c.fill(); }
  if (k.danger) { const x = W / 2 + 160 * Math.sin(t * 0.9), y = 70 + 40 * Math.sin(t * 1.7); c.fillStyle = "#0002"; c.beginPath(); c.ellipse(x, y + 70, 26, 6, 0, 0, 7); c.fill(); c.strokeStyle = "#2b2b33"; c.lineWidth = 5; c.beginPath(); c.moveTo(x - 28, y - 8 * Math.sin(t * 7)); c.quadraticCurveTo(x - 10, y - 8, x, y); c.quadraticCurveTo(x + 10, y - 8, x + 28, y - 8 * Math.sin(t * 7)); c.stroke(); }
  if (k.heat > 0.6) { c.fillStyle = `rgba(255,140,40,${0.08 + 0.04 * Math.sin(t * 2)})`; c.fillRect(0, 0, W, H); }
  if (flash > 0) { c.globalAlpha = Math.min(1, flash); c.fillStyle = "#1b2230d9"; c.fillRect(0, 88, W, 62); c.fillStyle = "#fff"; c.textAlign = "center"; c.font = "700 18px sans-serif"; c.fillText(k.name, W / 2, 114); c.font = "12px sans-serif"; c.fillText(k.say, W / 2, 136); c.globalAlpha = 1; }
}

function lesson(alive, now) {
  if (!alive) {
    const k = era(g);
    const why = { ice: "寒さに耐える毛か体があれば、結果はちがったかもしれない。", dry: "食べ物の少ない時代には、「よい部品」がそのまま重荷になる。", hot: "暑さの中では、厚い毛が命取りになる。", hunter: "速さか大きさのどちらかがないと、敵からは逃げきれない。", sparse: "遠くの食べ物を見つける目か、たどり着く足が足りなかった。", mild: "食べる量に、集める力が追いつかなかった。" };
    return why[g.eras[g.era]] + `「${k.name}」で途絶えた。`;
  }
  const d = now.map((v, i) => v - g.start[i]);
  const i = d.reduce((m, v, k) => (Math.abs(v) > Math.abs(d[m]) ? k : m), 0);
  if (Math.abs(d[i]) < 0.6) return "姿はあまり変わらなかった。設計が、はじめからこの世界に合っていた。";
  return `いちばん変わったのは「${GENES[i][1]}」。${d[i] > 0 ? "高い" : "低い"}ものが多く生き残り、多くの子を残したので、全体の平均が動いた。`;
}
async function finish() {
  const alive = g.end === "alive";
  const now = alive ? mean(g) : g.history.at(-2)?.mean ?? g.start;
  const fresh = g.time > data.best;
  data.best = Math.max(data.best, g.time); if (alive) data.wins += 1;
  save(KEY, data);
  alive ? good() : bad();
  const last = [...new Set(g.beasts.map((b) => b.line))].length;
  const p = ask(`<h2>${alive ? "子孫は、生きのびた" : `${Math.floor(g.time)}年目、最後の1匹が倒れた`}${fresh ? ' <span class="muted">最長記録</span>' : ""}</h2>
    <p>${g.gen}代 ・ 生まれた数 ${g.born}匹${alive ? ` ・ いま${g.beasts.length}匹（最初の12匹のうち${last}匹の子孫）` : ""}</p><canvas id="before"></canvas>
    <div class="table">${GENES.map(([, n], i) => `<span>${n}</span><b>${g.start[i]}</b><span>→</span><b>${f1(now[i])}</b>`).join("")}</div>
    <p>${lesson(alive, now)}</p><p>通った時代：${g.eras.slice(0, g.era + 1).map((k) => KINDS[k].name).join(" → ")}</p>
    <details><summary>進化は「強くなること」ではない</summary><p class="muted">生き物は、がんばって姿を変えたわけではありません。少しずつちがう子のうち、そのときの世界にたまたま合ったものが、多くの子を残しただけです。だから、世界が変わると「よい姿」も変わります。</p></details>`, ["設計しなおす", "同じ設計でもう一度", "結果を共有"]);
  const k = fit($("#before"), 380, 90);
  k.fillStyle = "#cfe8c9"; k.fillRect(0, 0, 380, 90); k.fillStyle = "#333"; k.font = "12px sans-serif"; k.textAlign = "center"; k.fillText("設計", 100, 84); k.fillText(alive ? "最後の平均" : "途絶える前の平均", 280, 84);
  drawBeast(k, 92, 42, g.start, LINES[0], 1, 1.9); drawBeast(k, 272, 42, now, LINES[1], 1, 1.9);
  const b = await p;
  if (b === 2) await shareText(`生き物の設計図\n${alive ? `${ERAS}つの時代を生きのびた（${g.gen}代）` : `${Math.floor(g.time)}年で途絶えた（${era(g).name}）`}\n${GENES.map(([, n], i) => `${n}${g.start[i]}→${f1(now[i])}`).join(" ")}\nhttps://tak-623.github.io/mini-games/ikimono/`);
  b === 1 ? release() : design();
}
design();
