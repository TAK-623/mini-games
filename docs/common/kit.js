// ミニゲームの共通部品（乱数・音・描画・操作・お知らせの窓）
import { $, load, save } from "./ui.js?v=__V__";

export { $, load, save };
export { toast, shareText } from "./ui.js?v=__V__";

/** 種を決めた乱数。同じ種なら、だれが遊んでも同じ並びになる */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle(list, rand = Math.random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const pick = (list, rand = Math.random) => list[Math.floor(rand() * list.length)];
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** 日本時間で数えた日の番号（2026-01-01 が 0） */
export const dayNumber = (now = Date.now()) => Math.floor((now + 9 * 3600e3) / 86400e3) - 20454;

export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** 画面の幅に合わせて canvas の大きさを決める。中では幅 width・高さ height の座標で描く */
export function fit(canvas, width, height) {
  const ctx = canvas.getContext("2d");
  const resize = () => {
    const css = canvas.clientWidth || width;
    const scale = (css * Math.min(devicePixelRatio || 1, 3)) / width;
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    canvas.dispatchEvent(new Event("fit"));
  };
  canvas.style.aspectRatio = `${width} / ${height}`;
  resize();
  addEventListener("resize", resize);
  return ctx;
}

/** 指・マウスの位置を canvas の座標で知らせる */
export function onDrag(canvas, width, { start, move, end }) {
  const at = (e) => {
    const r = canvas.getBoundingClientRect();
    const k = width / r.width;
    return { x: (e.clientX - r.left) * k, y: (e.clientY - r.top) * k, t: e.timeStamp };
  };
  let id = null;
  canvas.addEventListener("pointerdown", (e) => {
    if (id !== null) return;
    id = e.pointerId;
    try { canvas.setPointerCapture(id); } catch { /* 取れなくても動く */ }
    start?.(at(e));
  });
  canvas.addEventListener("pointermove", (e) => { if (e.pointerId === id) move?.(at(e)); });
  for (const type of ["pointerup", "pointercancel"]) {
    canvas.addEventListener(type, (e) => {
      if (e.pointerId !== id) return;
      id = null;
      end?.(at(e), type === "pointercancel");
    });
  }
}

/** 1コマごとに呼ぶ。画面が隠れているあいだは進めない。止めるときは戻り値を呼ぶ */
export function loop(step) {
  let last = 0;
  let id = requestAnimationFrame(function frame(now) {
    const dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
    last = now;
    id = requestAnimationFrame(frame);
    step(dt, now / 1000);
  });
  return () => cancelAnimationFrame(id);
}

// ---- 音 ----
const sound = load("mini-sound", { on: true });
let audio;
export function beep(freq, time = 0.1, { type = "sine", volume = 0.12, delay = 0, to = freq } = {}) {
  if (!sound.on) return;
  try {
    audio ??= new (window.AudioContext || window.webkitAudioContext)();
    audio.resume();
    const t = audio.currentTime + delay;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.linearRampToValueAtTime(to, t + time);
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + time);
    osc.connect(gain).connect(audio.destination);
    osc.start(t);
    osc.stop(t + time);
  } catch {
    // 音が出せない環境では黙って遊べる
  }
}
export const good = () => [660, 880, 1320].forEach((f, i) => beep(f, 0.16, { delay: i * 0.08 }));
export const bad = () => beep(220, 0.3, { type: "triangle", to: 110 });
export const tick = () => beep(520, 0.05);

/** 右上の音ボタン */
const button = $("#sound");
if (button) {
  const show = () => {
    button.textContent = sound.on ? "🔊" : "🔇";
    button.setAttribute("aria-label", sound.on ? "音を消す" : "音を出す");
  };
  button.onclick = () => { sound.on = !sound.on; save("mini-sound", sound); show(); tick(); };
  show();
}

/** 窓を出して、押されたボタンの番号を返す */
export function ask(html, buttons = ["とじる"]) {
  let el = $("#dialog");
  if (!el) {
    el = document.createElement("dialog");
    el.id = "dialog";
    document.body.append(el);
  }
  el.innerHTML = `<div>${html}</div><div class="buttons"></div>`;
  return new Promise((resolve) => {
    buttons.forEach((label, i) => {
      const b = document.createElement("button");
      b.textContent = label;
      if (i === 0) b.className = "primary";
      b.onclick = () => { el.close(); resolve(i); };
      el.lastElementChild.append(b);
    });
    el.oncancel = () => resolve(buttons.length - 1);
    el.showModal();
    el.scrollTop = 0;
  });
}
