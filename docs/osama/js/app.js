import { $, ask, beep, clamp, esc, good, bad, load, save, shareText } from "../../common/kit.js?v=__V__";
import { ENDINGS } from "./cards.js?v=__V__";
import { LAST_YEAR, METERS, answer, create, draw, ending, type } from "./game.js?v=__V__";

const KEY = "osama";
let g;
let busy = false;

function meters(option) {
  $("#meters").innerHTML = METERS.map(([, name, icon], i) => {
    const v = g.m[i];
    const size = option ? Math.abs(option.d[i]) : 0;
    const dot = size >= 10 ? "●●" : size > 0 ? "●" : "";
    return `<div class="${v < 20 || v > 80 ? "risk" : ""}"><span class="dot">${dot}</span><span>${icon}</span><div class="bar" role="meter" aria-label="${name}" aria-valuenow="${v}" aria-valuemin="0" aria-valuemax="100"><i style="width:${v}%"></i></div><small>${name}</small></div>`;
  }).join("");
}

function next() {
  const c = draw(g);
  $("#year").textContent = `在位 ${g.year}年目`;
  $("#deck").innerHTML = `<div class="card tale" id="tale"><p class="who">${esc(c.who)}</p><p class="say">${esc(c.text)}</p><b class="stamp yes">${esc(c.yes.a)}</b><b class="stamp no">${esc(c.no.a)}</b></div>`;
  $("#yes").textContent = `${c.yes.a} →`;
  $("#no").textContent = `← ${c.no.a}`;
  $("#yes").disabled = $("#no").disabled = false;
  meters();
  drag($("#tale"));
  busy = false;
}

/** 札を指で動かす。左右のどちらかに大きく動かして離すと答えになる */
function drag(el) {
  let from = null;
  const set = (dx) => {
    el.style.transform = `translateX(${dx}px) rotate(${dx / 22}deg)`;
    $(".stamp.yes", el).style.opacity = clamp(dx / 80, 0, 1);
    $(".stamp.no", el).style.opacity = clamp(-dx / 80, 0, 1);
    meters(dx > 25 ? g.card.yes : dx < -25 ? g.card.no : null);
  };
  el.onpointerdown = (e) => { if (busy) return; from = e.clientX; el.setPointerCapture(e.pointerId); el.style.transition = "none"; };
  el.onpointermove = (e) => { if (from !== null) set(e.clientX - from); };
  el.onpointerup = el.onpointercancel = (e) => {
    if (from === null) return;
    const dx = e.type === "pointercancel" ? 0 : e.clientX - from;
    from = null;
    el.style.transition = "";
    if (Math.abs(dx) > 80) decide(dx > 0);
    else set(0);
  };
}

function decide(yes) {
  if (busy) return;
  busy = true;
  const before = [...g.m];
  const card = g.card;
  const o = answer(g, yes);
  beep(yes ? 620 : 420, 0.1);
  const el = $("#tale");
  el.style.transform = `translateX(${yes ? 130 : -130}%) rotate(${yes ? 20 : -20}deg)`;
  $("#yes").disabled = $("#no").disabled = true;
  meters();
  setTimeout(() => {
    const change = METERS.map(([, name], i) => {
      const d = g.m[i] - before[i];
      return d ? `<span class="${d > 0 ? "plus" : "minus"}">${name} ${d > 0 ? "+" : "−"}${Math.abs(d)}</span>` : "";
    }).join("");
    $("#deck").innerHTML = `<div class="card tale after"><p class="say">${esc(o.say)}</p><p class="change">${change}</p><details><summary>${esc(card.idea[0])}</summary><p class="muted">${esc(card.idea[1])}</p></details><button class="primary" id="go">${g.end ? "治世の終わり" : "次の年へ"}</button></div>`;
    $("#go").onclick = () => (g.end ? finish() : next());
    $("#go").focus({ preventScroll: true });
  }, 260);
}

async function finish() {
  const data = load(KEY, { best: 0, ends: [] });
  const isNew = !data.ends.includes(g.end);
  const best = Math.max(data.best, g.year);
  const ends = [...new Set([...data.ends, g.end])];
  save(KEY, { best, ends });
  g.end === "retire" ? good() : bad();
  const [name, text] = ending(g);
  const [kind, about] = type(g);
  const b = await ask(`<h2>${name}${isNew ? '<span class="new">はじめて見た終わり方</span>' : ""}</h2><p>${text}</p>
    <p class="big">在位 ${g.year}年</p><p class="muted">最長 ${best}年 ／ 見た終わり方 ${ends.length}/${Object.keys(ENDINGS).length}</p>
    <div class="card"><b>${kind}</b><p>${about}</p></div>
    <details><summary>この治世で出会った考え方（${g.ideas.length}）</summary>${g.ideas.map(([t, s]) => `<p><b>${t}</b><br><span class="muted">${s}</span></p>`).join("")}</details>`, ["もう一度、王になる", "結果を共有"]);
  if (b === 1) {
    await shareText(`もしもの王様\n在位${g.year}年「${name}」\n${kind}でした。\nhttps://tak-623.github.io/mini-games/osama/`);
  }
  start();
}

function start() { g = create(); next(); }

$("#yes").onclick = () => decide(true);
$("#no").onclick = () => decide(false);
addEventListener("keydown", (e) => {
  if ($("#dialog")?.open || busy) return;
  if (e.key === "ArrowRight") decide(true);
  if (e.key === "ArrowLeft") decide(false);
});

g = create();
next();
if (!load(KEY, { best: 0 }).best) {
  ask(`<h2>今日からあなたが王様</h2><p>相談に「はい」か「いいえ」で答えます。どちらにも、得と損があります。</p><p>4つの目盛りのどれかが<b>空になるか、いっぱいになると</b>退位です。${LAST_YEAR}年続けば、めでたく引退。</p><p class="muted">前の答えが、何年かあとに戻ってくることがあります。</p>`, ["玉座につく"]);
}
