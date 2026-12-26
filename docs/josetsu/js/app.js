import { $, ask, bad, beep, dayNumber, fit, good, load, loop, onDrag, rng, save, shareText } from "../../common/kit.js?v=__V__";
import { LEVELS, create, done, empty, level, move, stars, today, undo } from "./game.js?v=__V__";

const KEY = "josetsu";
const data = load(KEY, { stars: {}, day: -1 });
const W = 390, H = 400;
const c = fit($("#stage"), W, H);
let g, no = Math.min(LEVELS.length - 1, Object.keys(data.stars).length), car, morning = 0, stop, deco;

const mark = (n) => "★".repeat(n) + "☆".repeat(3 - n);
const pos = (i) => {
  const { cols, rows, nodes } = g.map;
  const step = Math.min((W - 90) / (cols - 1 || 1), (H - 100) / (rows - 1 || 1), 130);
  return [W / 2 + (nodes[i][0] - (cols - 1) / 2) * step, H / 2 + 6 + (nodes[i][1] - (rows - 1) / 2) * step];
};
const step = () => Math.abs(pos(0)[0] - pos(1)[0]);

function start(i) {
  no = i;
  g = create(i === "day" ? today() : level(i));
  morning = 0;
  car = pos(g.at);
  // 家と木は、道の間に置く
  const rand = rng(g.map.seed + 5);
  deco = [];
  const s = step();
  for (let y = 0; y <= g.map.rows; y++) for (let x = 0; x <= g.map.cols; x++) {
    const [ox, oy] = pos(0);
    const n = s > 80 ? 4 : 2;
    for (let k = 0; k < n; k++) {
      const px = ox + (x - 0.5) * s + (k % 2 ? 0.2 : -0.2) * s, py = oy + (y - 0.5) * s + (n === 4 ? (k > 1 ? 0.2 : -0.2) : 0.02) * s;
      if (px > 14 && px < W - 14 && py > 40 && py < H - 14) deco.push({ x: px, y: py, house: rand() < 0.62, c: ["#b5533c", "#3d6b8f", "#6d7f45", "#8a5a86"][Math.floor(rand() * 4)] });
    }
  }
  stop?.();
  stop = loop((dt, t) => {
    const [x, y] = pos(g.at);
    car[0] += (x - car[0]) * Math.min(1, dt * 14); car[1] += (y - car[1]) * Math.min(1, dt * 14);
    if (done(g)) morning = Math.min(1, morning + dt * 0.7);
    draw(t);
  });
  panel();
}

function draw(t) {
  const mix = (a, b) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * morning))})`;
  c.fillStyle = mix([120, 140, 178], [238, 244, 250]); c.fillRect(0, 0, W, H);
  c.lineCap = "round";
  const s = step();
  const wide = Math.min(24, s * 0.3);
  // つなぎ目に線が出ないよう、ふち→白い道→除雪した道の順に、全部の道を描く
  const lay = (color, w, want) => g.map.roads.forEach((r, i) => {
    if (!want(g.count[i])) return;
    c.strokeStyle = color; c.lineWidth = w; c.beginPath(); c.moveTo(...pos(r.a)); c.lineTo(...pos(r.b)); c.stroke();
  });
  lay(mix([92, 112, 152], [205, 216, 228]), wide + 5, () => true);
  lay("#f7faff", wide, (n) => !n);
  lay("#555b66", wide, (n) => n > 0);
  g.map.roads.forEach((r, i) => {
    const [ax, ay] = pos(r.a), [bx, by] = pos(r.b);
    const line = (color, w) => { c.strokeStyle = color; c.lineWidth = w; c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke(); };
    if (g.count[i]) { c.setLineDash([6, 8]); line("#d9dde3", 1.6); c.setLineDash([]); }
    const mx = (ax + bx) / 2, my = (ay + by) / 2;
    if (r.cost > 1) { c.fillStyle = g.count[i] ? "#ffd166" : "#c2571a"; c.font = "700 12px sans-serif"; c.textAlign = "center"; c.fillText("坂2", mx, my + 4); }
    if (g.count[i] > 1) { c.fillStyle = "#ff8a5c"; c.font = "700 11px sans-serif"; c.textAlign = "center"; c.fillText(`${g.count[i]}回`, mx + (ax === bx ? 0 : 0), my + (r.cost > 1 ? 17 : 4)); }
  });
  for (const d of deco) {
    const k = Math.min(1, s / 105);
    c.save(); c.translate(d.x, d.y); c.scale(k, k);
    if (d.house) {
      c.fillStyle = mix([190, 180, 172], [250, 240, 224]); c.fillRect(-13, -4, 26, 18);
      c.fillStyle = d.c; c.beginPath(); c.moveTo(-17, -3); c.lineTo(0, -17); c.lineTo(17, -3); c.fill();
      c.fillStyle = "#fff"; c.beginPath(); c.moveTo(-12, -8); c.lineTo(0, -18); c.lineTo(12, -8); c.lineTo(0, -13); c.fill();
      c.fillStyle = morning > 0.5 ? "#8fc7e8" : "#ffd977"; c.fillRect(-8, 2, 6, 6); c.fillRect(3, 2, 6, 6);
    } else { c.fillStyle = "#33543f"; c.beginPath(); c.moveTo(0, -18); c.lineTo(11, 8); c.lineTo(-11, 8); c.fill(); c.fillStyle = "#fff"; c.beginPath(); c.moveTo(0, -18); c.lineTo(5, -6); c.lineTo(-5, -6); c.fill(); }
    c.restore();
  }
  // 行ける交差点に目印
  g.map.nodes.forEach((_, i) => {
    const [x, y] = pos(i);
    const can = !done(g) && g.map.roads.some((r) => ((r.a === g.at && r.b === i) || (r.b === g.at && r.a === i)) && g.used + r.cost <= g.map.fuel);
    if (can) { c.strokeStyle = "#ff9f1c"; c.lineWidth = 2.5; c.beginPath(); c.arc(x, y, wide * 0.55 + 1.5 * Math.sin(t * 4), 0, 7); c.stroke(); }
  });
  const [dx, dy] = pos(g.map.depot);
  c.font = "700 11px sans-serif"; c.textAlign = "center"; c.strokeStyle = "#fff"; c.lineWidth = 3; c.strokeText("車庫", dx, dy - wide * 0.5 - 7); c.fillStyle = "#1f3b63"; c.fillText("車庫", dx, dy - wide * 0.5 - 7);
  if (morning > 0.4) { // 朝になると、町の人が動き出す
    g.map.roads.forEach((r, i) => {
      const [ax, ay] = pos(r.a), [bx, by] = pos(r.b);
      const k = (Math.sin(t * 0.6 + i * 1.7) + 1) / 2;
      const x = ax + (bx - ax) * k, y = ay + (by - ay) * k;
      c.globalAlpha = Math.min(1, (morning - 0.4) * 3);
      c.fillStyle = ["#e4572e", "#2e86ab", "#f3a712", "#5b8c5a"][i % 4]; c.beginPath(); c.roundRect(x - 3.5, y - 5, 7, 10, 3); c.fill();
      c.fillStyle = "#ffe0c2"; c.beginPath(); c.arc(x, y - 7, 3.2, 0, 7); c.fill();
      c.globalAlpha = 1;
    });
  }
  // 除雪車
  const prev = g.path.length > 1 ? pos(g.path.at(-2)) : [car[0] - 1, car[1]];
  const now = pos(g.at);
  c.save(); c.translate(car[0], car[1]); c.rotate(Math.atan2(now[1] - prev[1], now[0] - prev[0]));
  c.fillStyle = "#ff9f1c"; c.beginPath(); c.roundRect(-13, -8, 22, 16, 3); c.fill(); c.fillStyle = "#26364a"; c.fillRect(-3, -6, 7, 12); c.fillStyle = "#e6ebf1"; c.beginPath(); c.moveTo(10, -11); c.lineTo(16, -8); c.lineTo(16, 8); c.lineTo(10, 11); c.fill(); c.strokeStyle = "#26364a"; c.lineWidth = 1; c.stroke();
  c.restore();
  if (morning < 1) for (let i = 0; i < 26; i++) { c.fillStyle = `rgba(255,255,255,${0.8 * (1 - morning)})`; c.beginPath(); c.arc((i * 97 + 14 * Math.sin(t + i)) % W, (i * 53 + t * (22 + (i % 5) * 7)) % H, 1.4 + (i % 3) * 0.5, 0, 7); c.fill(); }
}

function panel() {
  const left = g.map.fuel - g.used;
  const rest = g.count.filter((n) => !n).length;
  $("#info").innerHTML = `<div class="row head"><select id="pick" aria-label="町をえらぶ"><option value="day" ${no === "day" ? "selected" : ""}>今日の町${data.day === dayNumber() ? "（済）" : ""}</option>${LEVELS.map((_, i) => `<option value="${i}" ${no === i ? "selected" : ""}>${i + 1}つ目の町 ${mark(data.stars[i] || 0)}</option>`).join("")}</select></div>
    <div class="fuel"><span>燃料</span><div><i style="width:${(left / g.map.fuel) * 100}%"></i></div><b>${left}</b><span>のこりの道 <b>${rest}</b></span></div>`;
  $("#pick").onchange = (e) => start(e.target.value === "day" ? "day" : +e.target.value);
  $("#panel").innerHTML = `<div class="row"><button id="undo" ${g.path.length < 2 ? "disabled" : ""}>1つもどる</button><button id="reset">はじめから</button></div>
    <p class="muted center">光る交差点をタップするか、道を指でなぞります。白い道を全部通れば朝が来ます。<br>道は1回につき燃料1、坂道は2。終わる場所はどこでもかまいません。</p>`;
  $("#undo").onclick = () => { undo(g); panel(); };
  $("#reset").onclick = () => start(no);
}

function drive(p) {
  if (!g || done(g) || $("#dialog")?.open) return;
  const near = Math.min(34, step() * 0.36);
  const i = g.map.nodes.findIndex((_, k) => { const [x, y] = pos(k); return k !== g.at && Math.hypot(p.x - x, p.y - y) < near; });
  if (i < 0) return;
  const road = move(g, i);
  if (road < 0) return;
  beep(g.count[road] > 1 ? 180 : 300 + 25 * g.count.filter(Boolean).length, 0.09, { type: "triangle" });
  panel();
  if (done(g)) finish();
  else if (empty(g)) setTimeout(out, 250);
}
onDrag($("#stage"), W, { start: drive, move: drive });

async function out() {
  if (!empty(g)) return;
  bad();
  const b = await ask("<h2>燃料がなくなった</h2><p>まだ白い道が残っています。2回通る道を、少なくできないでしょうか。</p><p class=\"muted\">道が奇数本あつまる交差点に注目。そこは、入って出てをくり返すと、最後に1本余ります。</p>", ["1つもどる", "はじめから"]);
  if (b === 0) { undo(g); panel(); } else start(no);
}
async function finish() {
  const n = stars(g);
  if (no === "day") data.day = dayNumber(); else data.stars[no] = Math.max(n, data.stars[no] || 0);
  save(KEY, data);
  good();
  await new Promise((r) => setTimeout(r, 2600));
  const here = no;
  const last = no === "day" || no + 1 >= LEVELS.length;
  const labels = [last ? "もう一度" : "次の町へ", "町をながめる", "結果を共有"];
  const b = await ask(`<h2>町に朝が来た ${mark(n)}</h2><p>使った燃料 <b>${g.used}</b>（いちばん少ない通り方は ${g.map.need}）</p>${n < 3 ? '<p class="muted">もっと少ない燃料で回れる道順があります。</p>' : "<p>これ以上むだのない道順です。</p>"}`, labels);
  if (b === 0) start(last ? here : here + 1);
  if (b === 2) shareText(`雪国の除雪車 ${no === "day" ? "今日の町" : `${no + 1}つ目の町`}\n${mark(n)} 燃料 ${g.used}（最少 ${g.map.need}）\nhttps://tak-623.github.io/mini-games/josetsu/`);
}
start(no);
