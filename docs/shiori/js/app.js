// しおり団の書庫の画面（操作・表示・音・保存）。計算は game.js、絵は scene.js
import { $, save, shareText, toast } from "../../common/ui.js?v=__V__";
import {
  JOBS, MEMBERS, TOOLS, RANKS, RARES, createState, restore, step, catchUp, rates, capOf, rankOf, raresOf, nextRare,
  costOf, levelOf, awayLimit, assign, hire, buy, answer, eventOf, optionCost, memberOf, addIdeas,
} from "./game.js?v=__V__";
import { W, H, draw, places } from "./scene.js?v=__V__";

const KEY = "shiori.save.v1";
const SETTING_KEY = "shiori.setting.v1";
const URL_HERE = "https://tak-623.github.io/mini-games/shiori/";
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
const canvas = $("#stage");
const ctx = canvas.getContext("2d");
const dialog = $("#dialog");

const read = (key) => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
const setting = { sound: true, ...read(SETTING_KEY) };
let state = restore(read(KEY));
const isNew = !state;
state ??= createState();
let lastTick = Date.now();
let lastSave = 0;
let shownRank = rankOf(state);
let shownRares = raresOf(state).length;
let shownEvent = null;
let newsTimer;
const view = { at: places(state), paper: null, talk: null, paperIn: 12 };

/** 大きな数を「1.2万」の形にする */
function num(v) {
  if (v < 1e4) return Math.floor(v).toLocaleString();
  const [unit, name] = v >= 1e12 ? [1e12, "兆"] : v >= 1e8 ? [1e8, "億"] : [1e4, "万"];
  const n = Math.floor(v / unit * 10) / 10;
  return (n >= 100 ? Math.floor(n).toLocaleString() : n.toFixed(1)) + name;
}
const cost = (v) => num(Math.ceil(v));
const rate = (v) => (v < 10 ? v.toFixed(2) : v < 100 ? v.toFixed(1) : num(v));
const span = (sec) => { const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60); return h ? `${h}時間${m ? m + "分" : ""}` : `${Math.max(1, m)}分`; };

// ---- 音 ----
let audio;
function beep(notes, type = "triangle") {
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!setting.sound || !Context || !navigator.userActivation?.hasBeenActive && !audio) return;
  audio ??= new Context();
  if (audio.state === "suspended") audio.resume();
  notes.forEach((f, i) => {
    const at = audio.currentTime + i * 0.09;
    const osc = audio.createOscillator(), gain = audio.createGain();
    osc.type = type; osc.frequency.value = f;
    gain.gain.setValueAtTime(0.06, at); gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.16);
    osc.connect(gain).connect(audio.destination); osc.start(at); osc.stop(at + 0.17);
  });
}

// ---- 保存 ----
let stopped = false; // ほかのタブで開かれたら、こちらは保存しない
function store() {
  if (stopped) return;
  state.saved = Date.now();
  save(KEY, state);
  lastSave = state.saved;
}

function news(text) {
  $("#news").textContent = text;
  clearTimeout(newsTimer);
  newsTimer = setTimeout(() => { $("#news").textContent = ""; }, 9000);
}

// ---- 画面の部品（一度だけ作り、あとは数字だけ書き換える） ----
const el = (html) => { const t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstChild; };
const flowCells = {};
for (const [id, label] of [["research", "ネタ"], ["write", "床に積まれた本"], ["tidy", "棚に並んだ本"]]) {
  flowCells[id] = $("#flow").appendChild(el(`<div>${label}<b></b><i></i></div>`));
}
const fit = (v) => (v >= 1.3 ? "◎" : v >= 0.8 ? "○" : "△");
const crewRows = {};
for (const m of MEMBERS) {
  const row = $("#crew").appendChild(el(`<div class="row"><span class="mark" style="background:${m.color}"></span><div><b>${m.name}</b><small></small><p>${m.about}</p></div>
    <div class="jobs" role="group" aria-label="${m.name}の仕事">${JOBS.map((j) => `<button data-job="${j.id}">${j.name}<span>${fit(m.apt[j.id])}</span></button>`).join("")}</div><button class="buy"></button></div>`));
  row.querySelectorAll(".jobs button").forEach((b) => { b.onclick = () => { assign(state, m.id, b.dataset.job); beep([440]); refresh(); }; });
  $(".buy", row).onclick = () => { if (hire(state, m.id)) { view.at[m.id] = { x: -20, y: 200 }; talk(m.id); beep([523, 659, 784]); news(`${m.name}が仲間になった。`); store(); refresh(); } };
  crewRows[m.id] = row;
}
$("#crew").append(el('<p class="muted">◎得意　○ふつう　△苦手。働いた時間で育ち、少しずつ速くなる。</p>'));
const toolRows = {};
for (const t of TOOLS) {
  const row = $("#tools").appendChild(el(`<div class="row"><div><b>${t.name}</b><small></small><p>${t.about}</p></div><button class="buy"></button></div>`));
  $(".buy", row).onclick = () => { if (buy(state, t.id)) { beep([587, 784]); store(); refresh(); } };
  toolRows[t.id] = row;
}

function drawRares() {
  const found = raresOf(state), next = nextRare(state);
  $("#rares").innerHTML = `<p class="muted">${found.length} / ${RARES.length} 冊。1冊見つけるごとに、本の値打ちが3%上がる。${next ? `次は${num(next)}冊並べたころ。` : "すべて見つけた。"}</p>`
    + found.map((i) => `<div class="row"><div><b>『${RARES[i][0]}』</b><p>${RARES[i][1]}</p></div></div>`).join("");
}

/** 数字とボタンを今の状態に合わせる */
function refresh() {
  const rank = rankOf(state), next = RANKS[rank + 1], r = rates(state), cap = capOf(state);
  $("#rank").textContent = RANKS[rank].name;
  $("#goal").textContent = next ? `あと${num(Math.ceil(next.need - state.books))}冊で「${next.name}」` : "書庫はいちばん大きくなった";
  $("#coins b").textContent = num(state.coins);
  const slow = JOBS.reduce((a, j) => (r[j.id] < r[a.id] ? j : a)).id;
  const amount = { research: `${num(state.ideas)}<small> / ${num(cap)}</small>`, write: `${num(state.pile)}<small> / ${num(cap)}</small>`, tidy: num(state.books) };
  for (const j of JOBS) {
    const cell = flowCells[j.id];
    cell.classList.toggle("slow", j.id === slow);
    $("b", cell).innerHTML = amount[j.id];
    $("i", cell).textContent = `${j.name} ${rate(r[j.id])}/秒${j.id === slow ? " 遅い" : ""}`;
  }
  const waiting = MEMBERS.find((m) => !state.crew[m.id]);
  for (const m of MEMBERS) {
    const row = crewRows[m.id], c = state.crew[m.id];
    row.hidden = !c && m !== waiting;
    row.classList.toggle("locked", !c);
    $(".jobs", row).hidden = !c;
    $(".buy", row).hidden = !!c;
    $("small", row).textContent = c ? `Lv${levelOf(c.exp)}` : "入団希望";
    if (c) row.querySelectorAll(".jobs button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.job === c.job));
    else { $(".buy", row).disabled = state.coins < m.cost; $(".buy", row).textContent = `${cost(m.cost)}コイン`; }
  }
  for (const t of TOOLS) {
    const c = costOf(state, t.id), b = $(".buy", toolRows[t.id]);
    $("small", toolRows[t.id]).textContent = `${state.tools[t.id]}段${t.id === "lamp" ? `・いま${span(awayLimit(state))}` : ""}`;
    b.disabled = state.coins < c;
    b.textContent = c === Infinity ? "最大" : `${cost(c)}コイン`;
  }
  drawEvent();
}

function drawEvent() {
  const e = eventOf(state.event);
  if (e?.id === shownEvent) return;
  shownEvent = e?.id ?? null;
  const shownAt = Date.now();
  const box = $("#event");
  box.hidden = !e;
  if (!e) return;
  $("h2", box).textContent = e.title;
  $("p", box).textContent = e.text;
  $(".options", box).replaceChildren(...e.options.map((o, i) => {
    const price = optionCost(state, o);
    const b = el(`<button><b>${o.label}</b><span>${o.hint}${o.cost ? `（約${cost(price)}コイン）` : ""}</span></button>`);
    b.onclick = () => { if (state.event !== e.id || Date.now() - shownAt < 500) return; // 出た瞬間の押しまちがいを防ぐ
      news(answer(state, i)); beep([523, 698]); store(); refresh(); };
    return b;
  }));
}

for (const b of document.querySelectorAll("#tabs button")) {
  b.onclick = () => {
    for (const x of document.querySelectorAll("#tabs button")) { x.setAttribute("aria-selected", x === b); $("#" + x.dataset.tab).hidden = x !== b; }
    if (b.dataset.tab === "rares") { drawRares(); b.textContent = "珍本"; }
  };
}
$("#tabs button").click();

// ---- お知らせの窓 ----
function show(html, buttons = [["閉じる"]]) {
  dialog.innerHTML = html;
  buttons.forEach(([label, action, kind], i) => {
    const b = el(`<button class="${kind ?? (i ? "" : "primary")}">${label}</button>`);
    b.onclick = () => { dialog.close(); action?.(); };
    dialog.append(b);
  });
  if (!dialog.open) dialog.showModal();
}
const shareResult = () => shareText(`しおり団の書庫：「${RANKS[rankOf(state)].name}」まで育てた（${num(state.books)}冊・珍本${raresOf(state).length}/${RARES.length}）\n${URL_HERE}`);
const howto = () => show(`<h2>しおり団の書庫</h2><p>しおりの団員に仕事を任せて、みかん箱の本棚を大書庫に育てよう。</p>
  <ol><li><b>調査</b>でネタを集め、<b>執筆</b>で本にし、<b>整理</b>で棚に並べる。並べた本がコインになる</li>
  <li>「遅い」と出た仕事が、全体の流れを止めている。団員を回すか、設備を買おう</li>
  <li>窓から飛んでくる紙飛行機は、押すとネタになる</li>
  <li>閉じているあいだも、団員はのんびり働く（はじめは2時間まで）</li></ol>`, [["はじめる"]]);

$("#menu").onclick = () => show(`<h2>メニュー</h2><p class="muted">記録はこの端末のブラウザの中だけに保存されます。</p>`, [
  ["書庫にもどる"], ["遊び方", howto], ["書庫のようすを共有", shareResult],
  [`音：${setting.sound ? "あり" : "なし"}`, () => { setting.sound = !setting.sound; save(SETTING_KEY, setting); toast(`音を${setting.sound ? "出します" : "消しました"}`); }],
  ["ほかのゲーム", () => { location.href = "../"; }],
  ["最初からやり直す", () => show("<h2>最初からやり直しますか？</h2><p>団員も本も、すべてなくなります。元にはもどせません。</p>", [["やめておく"], ["やり直す", reset, "danger"]]), "danger"],
]);

function reset() {
  state = createState();
  shownRank = 0; shownRares = 0;
  Object.assign(view, { at: places(state), paper: null, talk: null });
  store(); refresh(); drawRares();
}

function report(r) {
  if (r.worked < 300 || r.books < 1) return;
  show(`<h2>留守番の報告</h2><p>${span(r.worked)}、みんなで働いた。</p><p class="gain">本 +${num(r.books)}冊<br>コイン +${num(r.coins)}</p>
    ${r.rares.length ? `<p>珍本も見つかった：${r.rares.map((i) => `『${RARES[i][0]}』`).join("")}</p>` : ""}
    ${r.full ? '<p class="muted">途中でランプの油が切れた。「夜なべランプ」を買うと、もっと長く働ける。</p>' : ""}`, [["おつかれさま"]]);
}

/** 書庫が大きくなった・珍本が見つかったときのお祝い */
function celebrate(quiet) {
  const rank = rankOf(state), rares = raresOf(state);
  if (rares.length > shownRares) {
    if (!quiet) { news(`珍本『${RARES[rares.at(-1)][0]}』を見つけた！`); beep([659, 880]); }
    $('[data-tab="rares"]').textContent = "珍本 ●";
    shownRares = rares.length;
    if (!$("#rares").hidden) drawRares();
  }
  if (rank > shownRank && !dialog.open) {
    shownRank = rank;
    beep([523, 659, 784, 1047]);
    if (rank === RANKS.length - 1 && !state.done) {
      state.done = true;
      show(`<h2>雲の上の大書庫が完成！</h2><p>みかん箱から始まった本棚が、とうとう雲を越えた。</p><p class="gain">${num(state.books)}冊</p><p>始めてから${span((Date.now() - state.born) / 1000)}。ここからは、好きなだけ並べよう。</p>`, [["続ける"], ["共有する", shareResult, ""]]);
    } else if (rank < RANKS.length - 1) show(`<h2>「${RANKS[rank].name}」になった！</h2><p>本1冊の値打ちが上がった。次は${num(RANKS[rank + 1].need)}冊で「${RANKS[rank + 1].name}」。</p>`, [["続ける"]]);
    store();
  }
}

// ---- 絵と、絵を押したとき ----
function talk(id) {
  const lines = memberOf(id).says;
  view.talk = { id, text: lines[Math.floor(Math.random() * lines.length)], left: 3 };
}
canvas.addEventListener("pointerdown", (e) => {
  const box = canvas.getBoundingClientRect();
  const x = (e.clientX - box.left) / box.width * W, y = (e.clientY - box.top) / box.height * H;
  const p = view.paper;
  if (p && Math.hypot(p.x - x, p.y - y) < 32) {
    addIdeas(state, 15); view.paper = null; news("紙飛行機のネタを書きとめた。"); beep([880, 1175]); refresh();
    return;
  }
  const near = Object.entries(view.at).filter(([id]) => state.crew[id]).map(([id, a]) => [id, Math.hypot(a.x - x, a.y - 20 - y)]).sort((a, b) => a[1] - b[1])[0];
  if (near[1] < 26) { talk(near[0]); beep([500 + Math.random() * 200]); }
});

function resize() {
  const ratio = Math.min(3, devicePixelRatio || 1);
  canvas.width = Math.round(canvas.clientWidth * ratio);
  canvas.height = Math.round(canvas.width * H / W);
}
addEventListener("resize", resize);

let lastFrame = 0;
function frame(ms) {
  const dt = Math.min(0.1, (ms - lastFrame) / 1000);
  lastFrame = ms;
  const reduce = reduceMotion.matches;
  for (const [id, p] of Object.entries(places(state))) {
    const a = (view.at[id] ??= { ...p });
    const k = reduce ? 1 : Math.min(1, dt * 5);
    a.x += (p.x - a.x) * k; a.y += (p.y - a.y) * k;
  }
  if (view.talk && (view.talk.left -= dt) <= 0) view.talk = null;
  if (view.paper) {
    view.paper.x += 34 * dt;
    view.paper.y = 74 + Math.sin(view.paper.x / 26) * 14;
    if (view.paper.x > W + 20) view.paper = null;
  } else if ((view.paperIn -= dt) <= 0) { view.paper = { x: 50, y: 74 }; view.paperIn = 18 + Math.random() * 22; }
  ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
  draw(ctx, state, view, ms / 1000, reduce);
  requestAnimationFrame(frame);
}

// ---- 時間を進める ----
/** 前回からの時間を進める。1分以上あいていたら留守番として数える */
function tick() {
  if (stopped || document.hidden) return; // 隠れているあいだの分は、戻ったときにまとめて進める
  const now = Date.now(), sec = (now - lastTick) / 1000;
  lastTick = now;
  if (sec >= 60) { report(catchUp(state, sec)); celebrate(true); store(); } else if (sec > 0) {
    for (let left = sec; left > 0; left -= 1) step(state, Math.min(1, left));
  }
  celebrate(false);
  refresh();
  if (now - lastSave > 5000) store();
}
document.addEventListener("visibilitychange", () => { if (document.hidden) store(); else tick(); });
addEventListener("pagehide", store);
// 2つのタブで開くと記録が上書きし合うので、古いほうを止める
addEventListener("storage", (e) => {
  if (e.key !== KEY || stopped) return;
  stopped = true;
  show("<h2>別のタブで開かれました</h2><p>こちらの書庫は止めました。</p>", [["こちらで続ける", () => location.reload()]]);
});

resize();
if (isNew) howto();
else { report(catchUp(state, (Date.now() - state.saved) / 1000)); celebrate(true); }
lastTick = Date.now();
store();
refresh();
setInterval(tick, 250);
requestAnimationFrame(frame);
