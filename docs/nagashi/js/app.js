import { $, ask, beep, esc, fit, good, load, loop, onDrag, save, shareText } from "../../common/kit.js?v=__V__";
import { GAIN, H, SHUTTERS, TRAINS, W, advice, judge, rank } from "./game.js?v=__V__";
import { develop, far, front, near, sky, train as drawTrain } from "./scene.js?v=__V__";

const KEY = "nagashi";
const data = load(KEY, { shutter: 125, train: "local", best: {}, album: [] });
const canvas = $("#stage");
const c = fit(canvas, W, H);
const store = () => save(KEY, data);

let state = "ready"; // ready：待っている → run：列車が来る → photo：写真を見ている
let cam, nose, trail, from, stopLoop, wait;
const current = () => TRAINS.find((t) => t.id === data.train);

function finder() {
  const t = current();
  sky(c, t.night);
  far(c, cam, t.night); near(c, cam, t.night);
  if (state === "run") drawTrain(c, t.id, nose - cam);
  front(c, cam, t.night);
  c.strokeStyle = "#fff9"; c.lineWidth = 1.5;
  for (const [x, y, a, b] of [[14, 14, 1, 1], [W - 14, 14, -1, 1], [14, H - 14, 1, -1], [W - 14, H - 14, -1, -1]]) { c.beginPath(); c.moveTo(x + 22 * a, y); c.lineTo(x, y); c.lineTo(x, y + 22 * b); c.stroke(); }
  c.setLineDash([4, 5]); c.beginPath(); c.moveTo(W * 0.74, 130); c.lineTo(W * 0.74, 235); c.stroke(); c.setLineDash([]);
}

function run() {
  state = "run"; cam = 0; trail = []; from = null;
  const t = current();
  wait = 0.7 + Math.random() * 1.3;
  nose = -30;
  stopLoop?.();
  stopLoop = loop((dt) => {
    if (wait > 0) { wait -= dt; if (wait <= 0) beep(880, 0.12); } else nose += t.speed * dt;
    finder();
    c.fillStyle = "#fff"; c.font = "600 13px sans-serif"; c.textAlign = "center";
    if (wait > 0) c.fillText("左から来ます……", W / 2, 34);
    else if (from === null && nose < 160) c.fillText("画面を押さえて、列車と一緒に右へ！", W / 2, 34);
    if (nose - t.length - cam > W + 40 || nose - cam < -900) missed();
  });
  panel();
}

async function missed() {
  stopLoop(); state = "ready"; panel(); cam = 0; finder();
  await ask("<h2>行ってしまった……</h2><p>列車が来たら画面を押さえ、列車と同じ速さで右へなぞり、<b>動かしたまま指を離す</b>と撮れます。</p>");
}

onDrag(canvas, W, {
  start(p) { if (state === "run") { from = { x: p.x, cam }; trail = [p]; } },
  move(p) {
    if (state !== "run" || !from) return;
    cam = from.cam + (p.x - from.x) * GAIN;
    trail.push(p);
    while (trail.length > 2 && p.t - trail[0].t > 90) trail.shift();
  },
  end(p, cancelled) {
    if (state !== "run" || !from) return;
    const recent = trail.filter((q) => p.t - q.t <= 130);
    from = null;
    if (cancelled) return;
    const a = recent[0];
    const speed = a && p.t > a.t + 8 ? ((p.x - a.x) * GAIN * 1000) / (p.t - a.t) : 0;
    if (nose - cam < -60) return; // まだ列車が見えていない
    shoot(speed);
  },
});

function shoot(camSpeed) {
  stopLoop();
  const t = current();
  const r = judge({ train: t, shutter: data.shutter, camSpeed, noseAt: nose - cam });
  const photo = { id: t.id, x: Math.round(cam), noseAt: Math.round(r.noseAt), flow: +r.flow.toFixed(1), trainBlur: +r.trainBlur.toFixed(1), shutter: data.shutter, total: r.total };
  state = "photo";
  beep(1800, 0.03, { type: "square", volume: 0.05 }); beep(1200, 0.04, { type: "square", volume: 0.05, delay: 0.07 });
  develop(c, photo);
  if (r.total >= 75) setTimeout(good, 250);
  const isBest = r.total > (data.best[t.id] || 0);
  if (isBest) { data.best[t.id] = r.total; store(); }
  $("#panel").innerHTML = `<div class="card"><p class="big">${r.total}点 ${rank(r.total) ? `<span class="medal m${rank(r.total)}">${rank(r.total)}</span>` : ""}${isBest ? '<span class="muted"> 自己ベスト</span>' : ""}</p>
    ${bar("列車のくっきり", r.sharp, 40)}${bar("背景の流れ", r.wind, 35)}${bar("構図", r.frame, 25)}
    <p>${advice(r, data.shutter, t, camSpeed)}</p><p class="muted">${esc(t.name)} ・ 1/${data.shutter}秒 ・ カメラの振りは列車の${Math.max(0, Math.round((camSpeed / t.speed) * 100))}%の速さ</p></div>
    <div class="row"><button class="primary" id="again">もう一度</button><button id="keep">アルバムに残す</button></div><div class="row"><button id="back">列車を選ぶ</button><button id="share">結果を共有</button></div>`;
  $("#again").onclick = run;
  $("#back").onclick = ready;
  $("#keep").onclick = () => { data.album = [photo, ...data.album].slice(0, 24); store(); $("#keep").disabled = true; $("#keep").textContent = "残しました"; };
  $("#share").onclick = () => shareText(`流し撮りチャレンジ\n${t.name}を1/${data.shutter}秒で ${r.total}点\nhttps://tak-623.github.io/mini-games/nagashi/`);
}
const bar = (name, v, max) => `<div class="score"><span>${name}</span><div><i style="width:${(v / max) * 100}%"></i></div><b>${v}/${max}</b></div>`;

function ready() { stopLoop?.(); state = "ready"; cam = 0; finder(); panel(); }

function panel() {
  if (state === "run") {
    $("#panel").innerHTML = `<p class="muted center">画面を押さえて右へなぞると、カメラが追いかけます。<br>点線に先頭を合わせ、<b>動かしたまま指を離す</b>と撮影。</p>`;
    return;
  }
  $("#panel").innerHTML = `<button class="primary go" id="go">列車を待つ</button>
    <p><b>シャッター</b> <span class="muted">遅い（数字が小さい）ほど背景が流れ、ぶれやすい</span></p>
    <div class="row shutters">${SHUTTERS.map((s) => `<button data-s="${s}" class="${s === data.shutter ? "on" : ""}">1/${s}</button>`).join("")}</div>
    <p><b>列車</b></p><div class="trains">${TRAINS.map((t) => `<button data-t="${t.id}" class="${t.id === data.train ? "on" : ""}"><b>${t.name}</b><span>${data.best[t.id] ? `${data.best[t.id]}点 ${rank(data.best[t.id])}` : "―"}</span><small>${t.note}</small></button>`).join("")}</div>
    ${data.album.length ? `<p><b>アルバム</b></p><div class="album"></div>` : ""}`;
  $("#go").onclick = run;
  $("#panel").querySelectorAll("[data-s]").forEach((b) => { b.onclick = () => { data.shutter = +b.dataset.s; store(); panel(); }; });
  $("#panel").querySelectorAll("[data-t]").forEach((b) => { b.onclick = () => { data.train = b.dataset.t; store(); finder(); panel(); }; });
  data.album.forEach((photo, i) => {
    const el = document.createElement("canvas");
    el.width = 260; el.height = 200;
    const k = el.getContext("2d");
    k.setTransform(260 / W, 0, 0, 260 / W, 0, 0);
    develop(k, photo);
    el.onclick = async () => {
      const t = TRAINS.find((v) => v.id === photo.id);
      const wrap = ask(`<h2>${t.name}</h2><canvas id="large" width="${W * 2}" height="${H * 2}"></canvas><p>${photo.total}点 ・ 1/${photo.shutter}秒</p>`, ["とじる", "アルバムから外す"]);
      const big = $("#large").getContext("2d");
      big.setTransform(2, 0, 0, 2, 0, 0);
      develop(big, photo);
      if ((await wrap) === 1) { data.album.splice(i, 1); store(); panel(); }
    };
    $(".album").append(el);
  });
}
canvas.addEventListener("fit", () => { if (state === "ready") finder(); });
ready();
