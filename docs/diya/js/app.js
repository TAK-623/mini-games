import { $, ask, beep, esc, fit, good, load, save, shareText, tick, toast } from "../../common/kit.js?v=__V__";
import { LEVELS, appear, blocked, create, delay, depart, dir, finished, ideal, isExpress, minute, stuck } from "./game.js?v=__V__";

const KEY = "diya";
const data = load(KEY, { stars: {} });
const app = $("#app");
const COLORS = ["#d63a3a", "#2563c9", "#2f8f4e", "#a45bc4", "#d98a00"];
const W = 390;
let g, no, history, playing;

const color = (i) => COLORS[i];
const label = (t) => `${t.kind}${t.name}号`;
const mark = (n) => "★".repeat(n) + "☆".repeat(3 - n);

function home() {
  clearInterval(playing);
  app.innerHTML = `<div class="card"><h2>線路は、1本しかない</h2><p>駅と駅の間に入れる列車は1本だけ。列車どうしは、線路が2本ある駅でしかすれ違えません。</p><p>どの列車を、いつ発車させるか。あなたは司令室の人です。</p><p class="muted">遅れが少ないほど星が増えます。特急の遅れは2倍に数えます。</p></div>
    <div class="levels">${LEVELS.map((l, i) => `<button data-i="${i}"><b>${i + 1}. ${l.title}</b><span class="stars">${mark(data.stars[i] || 0)}</span><small>列車${l.trains.length}本</small></button>`).join("")}</div>`;
  app.querySelectorAll("[data-i]").forEach((b) => { b.onclick = () => start(+b.dataset.i); });
}

function start(i) {
  no = i;
  g = create(LEVELS[i]);
  appear(g);
  history = [];
  app.innerHTML = `<div class="row head"><button id="quit">← 面を選ぶ</button><b class="center" id="clock"></b><button id="undo">1手もどす</button></div>
    <p class="muted" id="hint">${LEVELS[i].hint}</p><canvas id="line" role="img" aria-label="路線図"></canvas><div id="trains"></div>
    <div class="row"><button id="one">1分進める</button><button id="next" class="primary">次に着くまで進める</button></div>
    <details class="card" id="chart"><summary>運行図（ダイヤ）</summary><canvas id="diagram" role="img" aria-label="運行図"></canvas><p class="muted">縦が駅、横が時間。点線は、待たずに走れた場合。</p></details>`;
  fit($("#line"), W, 150);
  $("#quit").onclick = home;
  $("#undo").onclick = undo;
  $("#one").onclick = () => advance(false);
  $("#next").onclick = () => advance(true);
  $("#chart").ontoggle = show;
  show();
}
const snapshot = () => history.push(JSON.stringify({ time: g.time, log: g.log, trains: g.trains }));
function undo() {
  if (!history.length) return;
  clearInterval(playing); playing = null;
  Object.assign(g, JSON.parse(history.pop()));
  show();
}

function advance(untilArrival) {
  if (playing || finished(g)) return;
  if (!g.trains.some((t) => t.state === "run" || t.state === "wait")) { toast("発車させる列車を選んでください"); return; }
  snapshot();
  const waiting = g.trains.filter((t) => t.state === "wait").length;
  const step = () => {
    const arrived = minute(g);
    const came = g.trains.filter((t) => t.state === "wait").length < waiting;
    tick();
    if (!untilArrival || arrived || came || finished(g) || g.time > 240) { clearInterval(playing); playing = null; }
    show();
    if (playing) return;
    if (finished(g)) setTimeout(finish, 350);
    else if (stuck(g)) jam();
  };
  if (untilArrival) playing = setInterval(step, 260);
  show();
  step();
}

async function jam() {
  beep(200, 0.4, { type: "square", volume: 0.05 });
  const b = await ask("<h2>行きづまりました</h2><p>どの列車も、先の線路がふさがっていて動けません。少し前にもどして、待たせる駅を変えてみましょう。</p>", ["1手もどす", "はじめから"]);
  b === 0 ? undo() : start(no);
}

async function finish() {
  const late = delay(g);
  const best = LEVELS[no].best;
  const stars = late <= best ? 3 : late <= best + 5 ? 2 : 1;
  data.stars[no] = Math.max(stars, data.stars[no] || 0);
  save(KEY, data);
  good();
  const buttons = no + 1 < LEVELS.length ? ["次の面へ", "もう一度", "結果を共有", "面を選ぶ"] : ["面を選ぶ", "もう一度", "結果を共有"];
  const p = ask(`<h2>全列車が到着 ${mark(stars)}</h2><p>遅れの点は <b>${late}</b>。いちばんうまい指示では <b>${best}</b>。</p><canvas id="result"></canvas>
    <p>${g.trains.map((t, i) => `<span style="color:${color(i)}">●</span>${label(t)} ${t.end - ideal(g.level, t) ? `${t.end - ideal(g.level, t)}分遅れ` : "遅れなし"}`).join("<br>")}</p>`, buttons);
  diagram($("#result"), 380);
  const choice = buttons[await p];
  if (choice === "次の面へ") start(no + 1);
  else if (choice === "もう一度") start(no);
  else if (choice === "面を選ぶ") home();
  else { await shareText(`ダイヤの司令室 ${no + 1}面「${LEVELS[no].title}」\n${mark(stars)} 遅れの点 ${late}\nhttps://tak-623.github.io/mini-games/diya/`); home(); }
}

const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
const X = (s) => 32 + s * ((W - 64) / 4);

function show() {
  $("#clock").textContent = `${g.time}分`;
  $("#undo").disabled = !history.length;
  $("#one").disabled = $("#next").disabled = !!playing;
  line();
  $("#trains").innerHTML = g.trains.map((t, i) => {
    const why = blocked(g, i);
    const to = g.level.stations[t.to];
    const now = t.state === "wait" ? `${t.start}分に${g.level.stations[t.from]}を発車できます`
      : t.state === "run" ? `${g.level.stations[t.at + dir(t)]}へ走行中（あと${t.left}分）`
      : t.state === "done" ? `到着（${t.end - ideal(g.level, t)}分遅れ）` : why || `${g.level.stations[t.at]}で待っています`;
    return `<div class="train"><i style="background:${color(i)}"></i><div><b>${label(t)}</b> <span class="muted">${to}行き</span><br><small>${esc(now)}</small></div>${t.state === "stop" ? `<button data-i="${i}" ${why || playing ? "disabled" : ""}>発車</button>` : ""}</div>`;
  }).join("");
  $("#trains").querySelectorAll("[data-i]").forEach((b) => { b.onclick = () => { snapshot(); depart(g, +b.dataset.i); beep(740, 0.18); show(); }; });
  if ($("#chart").open) diagram($("#diagram"), 340);
}

function line() {
  const c = $("#line").getContext("2d");
  const y = 74;
  c.fillStyle = css("--card"); c.fillRect(0, 0, W, 150);
  c.textAlign = "center";
  c.strokeStyle = css("--muted"); c.lineWidth = 3;
  c.beginPath(); c.moveTo(X(0), y); c.lineTo(X(4), y); c.stroke();
  g.level.gaps.forEach((m, k) => { c.fillStyle = css("--muted"); c.font = "11px sans-serif"; c.fillText(`${m}分`, (X(k) + X(k + 1)) / 2, y + 30); });
  g.level.stations.forEach((name, s) => {
    const two = g.level.tracks[s] > 1;
    c.fillStyle = css("--bg"); c.strokeStyle = css("--fg"); c.lineWidth = 2;
    c.beginPath(); c.roundRect(X(s) - 21, y - (two ? 21 : 11), 42, two ? 42 : 22, 8); c.fill(); c.stroke();
    c.fillStyle = css("--fg"); c.font = "600 13px sans-serif"; c.fillText(name, X(s), 128);
    c.fillStyle = css("--muted"); c.font = "10px sans-serif"; c.fillText(s === 0 || s === 4 ? "終点" : two ? "線路2本" : "線路1本", X(s), 143);
  });
  const seat = {};
  g.trains.forEach((t, i) => {
    if (t.state === "wait" || t.state === "done") return;
    let x = X(t.at), py = y;
    if (t.state === "run") x += dir(t) * (31 + 22 * (1 - t.left / t.total)); // 駅と駅の間に収める
    else { const k = seat[t.at] = (seat[t.at] ?? -1) + 1; const two = g.level.tracks[t.at] > 1; py += two ? [-10, 10, -30, 30][k] : 0; }
    c.fillStyle = color(i);
    c.beginPath();
    const d = dir(t);
    c.moveTo(x - 15 * d, py - 8); c.lineTo(x + 8 * d, py - 8); c.lineTo(x + 17 * d, py); c.lineTo(x + 8 * d, py + 8); c.lineTo(x - 15 * d, py + 8); c.fill();
    c.fillStyle = "#fff"; c.font = "700 11px sans-serif"; c.fillText((isExpress(t) ? "特" : "") + t.name, x - d, py + 4);
  });
}

function diagram(canvas, width) {
  const h = 210;
  const c = canvas.getContext("2d");
  const k = Math.min(devicePixelRatio || 1, 3);
  canvas.width = width * k; canvas.height = h * k; canvas.style.aspectRatio = `${width}/${h}`;
  c.setTransform(k, 0, 0, k, 0, 0);
  const end = Math.max(g.time, 30);
  const tx = (m) => 52 + (m / end) * (width - 64);
  const sy = (s) => 16 + s * 42;
  c.fillStyle = css("--card"); c.fillRect(0, 0, width, h);
  c.lineWidth = 1; c.strokeStyle = css("--line"); c.fillStyle = css("--muted"); c.font = "11px sans-serif";
  g.level.stations.forEach((n, s) => { c.textAlign = "right"; c.fillText(n, 46, sy(s) + 4); c.beginPath(); c.moveTo(52, sy(s)); c.lineTo(width - 12, sy(s)); c.stroke(); });
  c.textAlign = "center";
  for (let m = 0; m <= end; m += 10) { c.beginPath(); c.moveTo(tx(m), 16); c.lineTo(tx(m), 184); c.stroke(); c.fillText(`${m}分`, tx(m), 200); }
  g.trains.forEach((t, i) => {
    c.strokeStyle = color(i);
    c.setLineDash([3, 4]); c.lineWidth = 1; c.beginPath(); c.moveTo(tx(t.start), sy(t.from)); c.lineTo(tx(Math.min(end, ideal(g.level, t))), sy(t.to)); c.stroke(); c.setLineDash([]);
    c.lineWidth = isExpress(t) ? 4 : 2; c.beginPath();
    g.log.filter((e) => e.i === i).forEach((e, n) => (n ? c.lineTo(tx(e.time), sy(e.s)) : c.moveTo(tx(e.time), sy(e.s))));
    c.stroke();
  });
}
home();
