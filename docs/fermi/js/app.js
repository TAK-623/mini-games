import { $, load, save, ask, beep, dayNumber, esc, good, bad, shareText, shuffle, tick } from "../../common/kit.js?v=__V__";
import { QUESTIONS } from "./questions.js?v=__V__";
import { HINT_COST, ROUND, daily, miss, read, score, title } from "./game.js?v=__V__";

const KEY = "fermi";
const app = $("#app");
let mode, ids, results;

function home() {
  const data = load(KEY, { day: -1, results: [], best: 0 });
  const today = dayNumber();
  const left = data.day === today ? data.results : [];
  app.innerHTML = `
    <div class="card"><h2>何桁の数か、当てられる？</h2>
      <p>目盛りを動かして、答えのだいたいの大きさを選びます。知らなくても、知っている数から見積もれます。</p>
      <p class="muted">答えの約3倍・3分の1までは100点。そこから1桁ずれるごとに50点減ります。ヒントは${HINT_COST}点引き。</p></div>
    <button class="primary wide" id="daily">${left.length >= ROUND ? "今日の結果を見る" : left.length ? `今日の5問のつづき（${left.length + 1}問目）` : "今日の5問"}</button>
    <button class="wide" id="practice">練習（ちがう5問）</button>
    <p class="muted center">最高 ${data.best}点 / 500点</p>
    <details class="card"><summary>答えの出どころについて</summary><p class="muted">統計の数字は2026年12月26日に確かめたものです。出どころと、いつの数字かを答えのあとに出します。官公庁や団体の発表を伝える記事から取ったものもあります。</p></details>`;
  $("#daily").onclick = () => {
    mode = "daily"; ids = daily(today, QUESTIONS.length); results = [...left];
    results.length >= ROUND ? finish(false) : question();
  };
  $("#practice").onclick = () => {
    mode = "practice"; results = [];
    ids = shuffle([...QUESTIONS.keys()].filter((i) => !daily(today, QUESTIONS.length).includes(i))).slice(0, ROUND);
    question();
  };
}

function question() {
  const n = results.length;
  const item = QUESTIONS[ids[n]];
  let hinted = false;
  app.innerHTML = `
    <div class="row head"><button id="quit">← やめる</button><span class="center">${n + 1} / ${ROUND}問目</span></div>
    <div class="card"><h2>${esc(item.q)}</h2><p id="hint" class="muted" hidden>ヒント：${esc(item.hint)}</p></div>
    <p class="big center" id="guess" aria-live="polite"></p>
    <input type="range" id="slider" min="0" max="140" value="50" aria-label="答えの大きさ">
    <div class="scale"><span>1</span><span>1万</span><span>1億</span><span>1兆</span><span>100兆</span></div>
    <div class="row fine"><button data-d="-10">1桁小さく</button><button data-d="-1">少し小さく</button><button data-d="1">少し大きく</button><button data-d="10">1桁大きく</button></div>
    <div class="row"><button id="show">ヒント（−${HINT_COST}点）</button><button id="ok" class="primary">これで決まり</button></div>`;
  const slider = $("#slider");
  const guess = () => 10 ** (slider.value / 10);
  const show = () => { $("#guess").textContent = `約${read(guess())}${item.unit}`; };
  slider.oninput = show;
  app.querySelectorAll("[data-d]").forEach((b) => { b.onclick = () => { slider.value = Number(slider.value) + Number(b.dataset.d); tick(); show(); }; });
  $("#show").onclick = () => { hinted = true; $("#hint").hidden = false; $("#show").disabled = true; };
  $("#quit").onclick = home;
  $("#ok").onclick = () => {
    const points = score(guess(), item.a, hinted);
    results.push({ g: Number(guess().toPrecision(3)), p: points });
    if (mode === "daily") { const data = load(KEY, { best: 0 }); save(KEY, { ...data, day: dayNumber(), results }); }
    points >= 80 ? good() : points >= 40 ? beep(500, 0.2) : bad();
    answer(item, guess(), points, hinted);
  };
  show();
}

function answer(item, g, points, hinted) {
  const pos = (v) => (Math.log10(v) / 14) * 100;
  const gap = 10 ** miss(g, item.a);
  const near = gap < 1.25 ? "ほぼぴったり！" : `答えの${g > item.a ? `約${read(gap)}倍` : `約${read(gap)}分の1`}`;
  app.innerHTML = `
    <div class="row head"><button id="quit">← やめる</button><span class="center">${results.length} / ${ROUND}問目</span></div>
    <div class="card"><h2>${esc(item.q)}</h2>
      <p class="big">${item.a >= 1e12 ? `約${read(item.a)}` : item.a.toLocaleString("ja-JP")}${item.unit}</p>
      <div class="axis"><i class="truth" style="left:${pos(item.a)}%"></i><i class="mine" style="left:${pos(g)}%"></i></div>
      <p class="muted"><b class="t">●</b>答え　<b class="m">●</b>あなた：約${read(g)}${item.unit}（${near}）</p>
      <p class="big points">${points}点${hinted ? '<span class="muted"> ヒント −' + HINT_COST + "</span>" : ""}</p></div>
    <div class="card"><h2>見積もりの道筋</h2><p>${esc(item.how)}</p>
      <p class="muted">${item.src ? `${esc(item.when)}。出どころ：<a href="${item.src[1]}" target="_blank" rel="noopener">${esc(item.src[0])}</a>` : "問題文の条件からの計算です。"}</p></div>
    <button class="primary wide" id="next">${results.length < ROUND ? "次の問題へ" : "結果を見る"}</button>`;
  $("#next").onclick = () => (results.length < ROUND ? question() : finish(true));
  $("#quit").onclick = home;
  scrollTo(0, 0);
}

function finish(fresh) {
  const total = results.reduce((s, r) => s + r.p, 0);
  const data = load(KEY, { best: 0 });
  if (fresh && total > data.best) save(KEY, { ...data, best: total });
  const marks = results.map((r) => (r.p >= 80 ? "🟩" : r.p >= 40 ? "🟨" : "⬜")).join("");
  app.innerHTML = `
    <div class="card center"><p>${mode === "daily" ? "今日の5問" : "練習"}</p><p class="big">${total} / 500点</p><p>${title(total)}</p><p class="big">${marks}</p></div>
    <div class="card">${results.map((r, i) => { const q = QUESTIONS[ids[i]]; return `<p><b>${r.p}点</b> ${esc(q.q)}<br><span class="muted">答え 約${read(q.a)}${q.unit} ／ あなた 約${read(r.g)}${q.unit}</span></p>`; }).join("")}</div>
    <button class="primary wide" id="share">結果を共有</button><button class="wide" id="home">最初の画面へ</button>`;
  $("#share").onclick = () => shareText(`桁あてフェルミ ${mode === "daily" ? "今日の5問" : "練習"}\n${marks} ${total}/500点（${title(total)}）\nhttps://tak-623.github.io/mini-games/fermi/`);
  $("#home").onclick = home;
  scrollTo(0, 0);
}

home();
