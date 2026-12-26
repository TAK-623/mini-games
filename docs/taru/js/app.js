import { $, ask, beep, esc, good, load, save, shareText, toast } from "../../common/kit.js?v=__V__";
import { CASKS, KEEP, PLACES, SLOTS, YEARS, bottle, buy, create, nextYear, price, rank, ripeness, stars, taste } from "./game.js?v=__V__";

const KEY = "taru";
const app = $("#app");
let g = create();
const picked = new Set();

/** 樽の絵。中身の減り具合を、水面の高さで見せる */
function cask(k) {
  const c = CASKS[k.kind];
  const level = 62 - 46 * (k.liters / 100);
  const deep = Math.min(0.95, 0.25 + k.age * 0.035);
  return `<svg viewBox="0 0 72 78" aria-hidden="true"><defs><clipPath id="k${k.id}"><path d="M14 8h44q12 30 0 60H14Q2 38 14 8z"/></clipPath></defs>
    <g clip-path="url(#k${k.id})"><rect width="72" height="78" fill="#e9d3b0"/><rect y="${level + 6}" width="72" height="78" fill="${c.color}" opacity="${deep}"/><path d="M25 0v78M36 0v78M47 0v78" stroke="#0002"/></g>
    <path d="M14 8h44q12 30 0 60H14Q2 38 14 8z" fill="none" stroke="#5a3a20" stroke-width="3"/><path d="M10 20h52M10 56h52" stroke="#4a4a4a" stroke-width="4"/></svg>`;
}

function show() {
  app.innerHTML = `
    <div class="status"><div><b>${g.year}</b><span>/${YEARS}年目</span></div><div><b>${Math.round(g.money)}</b><span>金貨</span></div><div><b>${g.shelf.length}</b><span>本の銘柄</span></div></div>
    <p id="news" aria-live="polite">${esc(g.news || (g.casks.length ? "静かな蔵に、甘い香りがしている。" : "蔵はまだ空。まずは樽を仕込もう。"))}</p>
    <div class="cellar">${g.casks.map((k) => `<div class="cask ${picked.has(k.id) ? "on" : ""}">
      <button class="face" data-pick="${k.id}" aria-pressed="${picked.has(k.id)}">${cask(k)}<b>${CASKS[k.kind].name}</b><span>${k.age}年 ・ 残り${Math.round(k.liters)}%</span><small>${PLACES[k.place].name}</small></button>
      <button data-taste="${k.id}" ${k.tasted?.year === g.year ? "disabled" : ""}>味見</button>${k.tasted ? `<p class="note">${k.tasted.year === g.year ? "" : `${g.year - k.tasted.year}年前：`}${esc(k.tasted.text)}</p>` : ""}</div>`).join("")}
      ${g.casks.length < SLOTS ? `<button class="empty" id="buy">＋<br>樽を仕込む</button>` : ""}</div>
    <div class="row"><button id="bottle" ${picked.size ? "" : "disabled"}>${picked.size > 1 ? `${picked.size}樽を混ぜて瓶に` : "選んだ樽を瓶に"}</button><button id="year" class="primary">1年待つ</button></div>
    <p class="muted center">蔵の維持費は1年に${KEEP}＋樽の数。樽をタップして選びます。<br>同じ種類の樽の酒を続けて出すと、飽きられて値が下がります。</p>
    ${g.shelf.length ? `<details class="card" ${g.shelf.length < 4 ? "open" : ""}><summary>これまでの銘柄</summary>${g.shelf.map(label).reverse().join("")}</details>` : ""}`;
  app.querySelectorAll("[data-pick]").forEach((b) => { b.onclick = () => { const id = +b.dataset.pick; picked.has(id) ? picked.delete(id) : picked.add(id); show(); }; });
  app.querySelectorAll("[data-taste]").forEach((b) => { b.onclick = () => { taste(g, g.casks.find((k) => k.id === +b.dataset.taste)); beep(520, 0.25, { to: 660 }); show(); }; });
  if ($("#buy")) $("#buy").onclick = shop;
  $("#bottle").onclick = fill;
  $("#year").onclick = pass;
}
const label = (s) => `<div class="label" style="--c:${CASKS[s.kinds[0]].color}"><b>${esc(s.name)}</b><span>${s.age}年 ・ ${[...new Set(s.kinds)].map((k) => CASKS[k].name).join("＋")}</span><span>${stars(s.q)} ${s.q}点 ・ 金貨${s.value}</span><small>${s.flavor.join("、")}の香り</small></div>`;

async function shop() {
  let kind = "bourbon";
  let place = "cool";
  const p = ask(`<h2>樽を仕込む</h2><p class="muted">持っている金貨 ${Math.round(g.money)}</p><div id="kinds"></div><p><b>置き場所</b></p><div id="places"></div>`, ["仕込む", "やめる"]);
  const draw = () => {
    $("#kinds").innerHTML = Object.entries(CASKS).map(([id, c]) => `<button class="option ${id === kind ? "on" : ""}" data-k="${id}" ${g.money < price(id) ? "disabled" : ""}><b>${c.name}</b><span>金貨${c.cost}</span><small>${c.note}</small></button>`).join("");
    $("#places").innerHTML = Object.entries(PLACES).map(([id, c]) => `<button class="option ${id === place ? "on" : ""}" data-p="${id}"><b>${c.name}</b><span></span><small>${c.note}</small></button>`).join("");
    document.querySelectorAll("[data-k]").forEach((b) => { b.onclick = () => { kind = b.dataset.k; draw(); }; });
    document.querySelectorAll("[data-p]").forEach((b) => { b.onclick = () => { place = b.dataset.p; draw(); }; });
  };
  draw();
  if ((await p) !== 0) return;
  if (!buy(g, kind, place)) toast("金貨が足りません");
  else beep(180, 0.2, { type: "triangle" });
  show();
}

const NAMES = ["朝もや", "遠い灯", "ねむり猫", "山の返事", "三日月坂", "雨やどり", "古時計", "帰り道", "秋の椅子", "波の手紙"];
async function fill() {
  const ids = [...picked];
  const parts = g.casks.filter((k) => ids.includes(k.id));
  const p = ask(`<h2>瓶に詰める</h2><p>${parts.map((k) => `${CASKS[k.kind].name} ${k.age}年`).join("、")}</p><label>銘柄の名前<input type="text" id="name" maxlength="12" value="${NAMES[(g.shelf.length + g.year) % NAMES.length]}"></label>${ids.length > 1 ? '<p class="muted">ちがう種類の樽を混ぜると、味に奥行きが出ます。年数は、いちばん若い樽の年数になります。</p>' : ""}`, ["詰める", "まだ待つ"]);
  const input = $("#name");
  if ((await p) !== 0) return;
  const item = bottle(g, ids, input.value.trim() || "無名");
  picked.clear();
  good();
  const early = parts.some((k) => ripeness(k) < 0.8), late = parts.some((k) => ripeness(k) > 1.25);
  show();
  await ask(`<h2>できあがり</h2>${label(item)}<p>${late ? "天使が飲みすぎたか、木の味が勝っている。もう少し早くてもよかった。" : early ? "若々しい。もう少し待てば、別の顔を見せたかもしれない。" : "待ったかいがあった。いちばんよい時に、栓が開いた。"}</p>`, ["棚に並べる"]);
}

async function pass() {
  nextYear(g);
  for (const id of [...picked]) if (!g.casks.some((k) => k.id === id)) picked.delete(id);
  beep(330, 0.12, { type: "triangle" });
  show();
  if (!g.over) return;
  const left = g.casks.map((k) => k.id);
  for (const id of left) bottle(g, [id], "最後の樽");
  picked.clear();
  const money = Math.max(0, Math.round(g.money));
  const data = load(KEY, { best: 0, top: 0 });
  const top = Math.max(0, ...g.shelf.map((s) => s.q));
  save(KEY, { best: Math.max(data.best, money), top: Math.max(data.top, top) });
  const star = [...g.shelf].sort((a, b) => b.q - a.q)[0];
  const b = await ask(`<h2>${rank(money)}</h2><p>${g.year >= YEARS ? "30年がすぎた。" : g.news}${left.length ? "残った樽も、すべて瓶に詰めた。" : ""}</p><p class="big">金貨 ${money}</p><p class="muted">最高記録 ${Math.max(data.best, money)}</p>${star ? `<p>いちばんの一本</p>${label(star)}` : ""}`, ["もう一度、蔵を開く", "結果を共有"]);
  if (b === 1) await shareText(`樽の番人\n${rank(money)}（金貨${money}）\n${star ? `いちばんの一本「${star.name}」${star.age}年 ${star.q}点\n` : ""}https://tak-623.github.io/mini-games/taru/`);
  g = create();
  show();
}
show();
if (!load(KEY, { best: 0 }).best) ask(`<h2>30年、蔵を守る</h2><p>樽に酒を入れて待ちます。待つほど味は深まりますが、中身は毎年少しずつ減ります。これを<b>「天使の分け前」</b>と呼びます。</p><p>食べごろは樽ごとにちがい、数字では見えません。<b>味見の言葉</b>から読み取ってください。</p><p class="muted">若い酒は安いけれど、当座の金になります。</p>`, ["蔵を開ける"]);
