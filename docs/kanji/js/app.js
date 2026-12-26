import { $, ask, beep, bad, esc, good, load, loop, save, shareText, tick } from "../../common/kit.js?v=__V__";
import { KANJI, NAMES } from "./data.js?v=__V__";
import { BELT, BENCH, SPILL, TIME, back, create, makes, rank, ship, step, take, trash } from "./game.js?v=__V__";

const KEY = "kanji";
const app = $("#app");
let g, stop;

function home() {
  stop?.();
  const data = load(KEY, { best: 0, seen: [] });
  app.innerHTML = `<div class="card"><h2>部品を組んで、漢字を出荷</h2><p>流れてくる部品をタップして作業台へ。漢字ができたら出荷します。</p><p>「注文」の部品が入った漢字は<b>点が2倍</b>。コンベアから部品が${SPILL}回あふれると終わりです。</p><p class="muted">氵は水、亻は人、宀は屋根、艹は草の形です。</p></div>
    <button class="primary wide" id="go">操業開始（2分）</button><p class="muted center">最高 ${data.best}点</p>
    <details class="card"><summary>漢字図鑑 ${data.seen.length} / ${KANJI.length}</summary><div class="book">${KANJI.map((x) => (data.seen.includes(x.k) ? `<button data-k="${x.k}">${x.k}</button>` : "<span>？</span>")).join("")}</div></details>`;
  $("#go").onclick = start;
  app.querySelectorAll("[data-k]").forEach((b) => { b.onclick = () => { const x = KANJI.find((v) => v.k === b.dataset.k); ask(`<p class="huge">${x.k}</p><p class="center">${x.yomi}</p><p class="center">${x.mean}</p><p class="center muted">${x.parts.join(" ＋ ")}</p>`); }; });
}

function start() {
  g = create();
  app.innerHTML = `<div class="status"><b id="score">0</b><span>点</span><div class="timer"><i id="time"></i></div><span id="spill"></span></div>
    <div id="order"></div><p id="said" aria-live="polite"></p><div id="belt" aria-label="コンベア"></div>
    <div id="bench" aria-label="作業台"></div><div id="ship"></div><div class="row"><button id="trash">捨てる（1つ −5点）</button><button id="quit">やめる</button></div>`;
  $("#trash").onclick = () => { if (g.bench.length) { trash(g); beep(200, 0.1); draw(); } };
  $("#quit").onclick = home;
  // 作り直しのあいだに押しても取りこぼさないよう、離したときでなく、触れたときに反応させる
  $("#belt").onpointerdown = (e) => { const b = e.target.closest("[data-id]"); if (b && take(g, +b.dataset.id)) { tick(); draw(); } };
  $("#belt").onclick = (e) => { if (e.detail === 0) $("#belt").onpointerdown(e); }; // キーボード用
  $("#bench").onclick = (e) => { const b = e.target.closest("[data-id]"); if (b) { back(g, +b.dataset.id); draw(); } };
  draw();
  stop = loop((dt) => {
    if ($("#dialog")?.open) return;
    const ev = step(g, dt);
    $("#time").style.width = `${(g.time / TIME) * 100}%`;
    if (ev.includes("spill")) bad();
    if (ev.length) draw();
    if (g.end) { stop(); finish(); }
  });
}

function draw() {
  $("#score").textContent = g.score;
  $("#spill").textContent = `あふれ ${"●".repeat(g.spill)}${"○".repeat(SPILL - g.spill)}`;
  $("#order").innerHTML = `注文：<b>${g.order}</b>（${NAMES[g.order]}）の入った漢字 <span class="muted">点2倍</span>`;
  $("#belt").innerHTML = Array.from({ length: BELT }, (_, i) => { const b = g.belt[i]; return b ? `<button data-id="${b.id}" class="${b.p === g.order ? "hot" : ""}">${b.p}</button>` : "<span></span>"; }).join("");
  $("#belt").classList.toggle("full", g.belt.length >= BELT - 1);
  $("#bench").innerHTML = Array.from({ length: BENCH }, (_, i) => (g.bench[i] ? `<button data-id="${g.bench[i].id}">${g.bench[i].p}</button>` : "<span></span>")).join("<em>＋</em>");
  const list = makes(g);
  $("#ship").innerHTML = list.length ? list.map((x) => `<button class="primary" data-k="${x.k}"><b>${x.k}</b>${esc(x.yomi)}を出荷</button>`).join("") : `<p class="muted">${g.bench.length < 2 ? "部品を2つか3つ、選んでください" : "この組み合わせの漢字は、図鑑にありません"}</p>`;
  $("#ship").querySelectorAll("button").forEach((b) => {
    b.onclick = () => {
      const x = list.find((v) => v.k === b.dataset.k);
      const r = ship(g, x);
      $("#said").innerHTML = `<b>${x.k}</b> ${x.yomi}：${x.mean} <b class="plus">+${r.points}</b>${r.ordered ? " 注文どおり！" : r.again ? " （2回目）" : ""}`;
      r.ordered ? good() : beep(780, 0.15);
      draw();
    };
  });
}

async function finish() {
  const data = load(KEY, { best: 0, seen: [] });
  const fresh = [...new Set(g.made)].filter((k) => !data.seen.includes(k));
  const best = g.score > data.best;
  save(KEY, { best: Math.max(g.score, data.best), seen: [...data.seen, ...fresh] });
  const b = await ask(`<h2>${g.end === "time" ? "本日の操業、終了" : "コンベアがあふれた！"}</h2><p class="big">${g.score}点${best ? ' <span class="muted">自己ベスト</span>' : ""}</p><p>${rank(g.score)}</p><p class="made">${g.made.join(" ") || "―"}</p><p class="muted">${g.made.length}字を出荷。図鑑に新しく${fresh.length}字のりました。</p>`, ["もう一度", "結果を共有", "最初の画面へ"]);
  if (b === 1) await shareText(`漢字の部品工場\n${g.score}点（${rank(g.score)}）\n${g.made.join("")}\nhttps://tak-623.github.io/mini-games/kanji/`);
  b === 0 ? start() : home();
}
home();
