import { $, ask, bad, beep, fit, good, load, loop, onDrag, save, shareText } from "../../common/kit.js?v=__V__";
import { H, PLACES, W, draw } from "./room.js?v=__V__";
import { DIARY, LAST, LIVES, NIGHTS, answer, change, create, hit, lookTime, turn } from "./game.js?v=__V__";

const KEY = "heya";
const c = fit($("#stage"), W, H);
const panel = $("#panel");
let g, phase = "title", stop;

function paint(ring) {
  draw(c, g?.state ?? create().state, g?.night ?? 1);
  if (!ring) return;
  const p = PLACES[ring];
  c.strokeStyle = "#ffdf4d"; c.lineWidth = 4;
  c.beginPath(); c.ellipse(p.x + p.w / 2, p.y + p.h / 2, p.w / 2 + 9, p.h / 2 + 9, 0, 0, 7); c.stroke();
}
function title() {
  stop?.(); g = null; phase = "title"; paint();
  const data = load(KEY, { best: 0, clear: 0 });
  panel.innerHTML = `<div class="card"><p>部屋を覚えてください。暗くなって、もう一度明るくなったとき、<b>1か所だけ変わっている</b>かもしれません。</p><p class="muted">変わった物をタップ。何も変わっていない夜もあります。${LIVES}回まちがえると終わり。急に驚かせる仕掛けはありません。</p></div>
    <button class="primary wide" id="go">1日目の夜へ</button>${data.best ? `<p class="muted center">最高 ${data.best}夜目${data.clear ? "（10夜を過ごした）" : ""}</p>` : ""}`;
  $("#go").onclick = () => { g = create(); look(); };
}
const head = () => `<div class="row head"><b>${g.night}夜目</b><span class="center">${"♥".repeat(g.lives)}${"♡".repeat(LIVES - g.lives)}</span><button id="quit">やめる</button></div>`;
const wire = () => { $("#quit").onclick = title; };

function look() {
  phase = "look";
  const time = lookTime(g);
  let left = time, dark = 0;
  panel.innerHTML = `${head()}<p class="center">よく見て、覚えて……</p><div class="timer"><i></i></div>`;
  wire();
  stop?.();
  stop = loop((dt) => {
    if (left > 0) {
      left -= dt;
      paint();
      const bar = panel.querySelector(".timer i");
      if (bar) bar.style.width = `${Math.max(0, left / time) * 100}%`;
      if (left <= 0) beep(130, 0.5, { type: "triangle" });
      return;
    }
    dark += dt;
    if (dark > 0.5 && phase === "look") { phase = "dark"; turn(g); }
    paint();
    const shade = dark < 0.4 ? dark / 0.4 : dark < 1.5 ? 1 : 1 - (dark - 1.5) / 0.4;
    c.fillStyle = `rgba(4,4,10,${Math.max(0, Math.min(1, shade))})`; c.fillRect(0, 0, W, H);
    if (dark > 1.9) { stop(); paint(); choose(); }
  });
}
function choose() {
  phase = "choose";
  panel.innerHTML = `${head()}<p class="center">何が変わった？　変わった物をタップ</p><button class="wide" id="same">何も変わっていない</button>`;
  wire();
  $("#same").onclick = () => reply(null);
}
onDrag($("#stage"), W, { start(p) { if (phase === "choose") { const at = hit(p.x, p.y); if (at) reply(at); } } });

function reply(at) {
  const right = answer(g, at);
  const ch = change(g);
  phase = "result";
  right ? good() : bad();
  paint(ch?.at);
  const over = g.lives <= 0;
  const last = !over && g.night >= NIGHTS;
  panel.innerHTML = `${head()}<div class="card"><h2>${right ? "その通り" : `ちがう……${at ? `（${PLACES[at].name}をえらんだ）` : ""}`}</h2><p>${ch ? `${ch.say}。` : "この夜は、何も変わっていなかった。"}</p><p class="diary">${DIARY[g.night - 1]}</p></div>
    <button class="primary wide" id="next">${over ? "部屋を出る" : last ? "朝をむかえる" : "次の夜へ"}</button>`;
  wire();
  $("#next").onclick = () => { if (over || last) finish(last); else { g.night += 1; look(); } };
}
async function finish(clear) {
  const data = load(KEY, { best: 0, clear: 0 });
  save(KEY, { best: Math.max(data.best, g.night), clear: data.clear + (clear ? 1 : 0) });
  const b = await ask(clear ? `<h2>朝が来た</h2><p>${LAST}</p><p class="big">${g.found} / ${NIGHTS}夜、気づいた</p>` : `<h2>ひっこすことにした</h2><p>まちがいが重なって、部屋がわからなくなった。${g.night}夜目のことだった。</p><p class="muted">10夜を過ごすと、この部屋で何があったかがわかります。</p>`, ["もう一度", "結果を共有", "とじる"]);
  if (b === 1) await shareText(`まちがい探しの部屋\n${clear ? `10夜を過ごした（${g.found}/${NIGHTS}）` : `${g.night}夜目まで`}\nhttps://tak-623.github.io/mini-games/heya/`);
  if (b === 0) { g = create(); look(); } else title();
}
$("#stage").addEventListener("fit", () => paint(phase === "result" ? change(g)?.at : undefined));
title();
