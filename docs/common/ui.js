// 画面まわりの小さな共通部品（全ページ共通）

export const $ = (selector, el = document) => el.querySelector(selector);

let toastTimer;
/** 画面上部に短いメッセージを出す */
export function toast(message) {
  let el = $("#toast");
  if (!el) {
    el = document.createElement("div");
    el.id = "toast";
    document.body.appendChild(el);
  }
  el.textContent = message;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 2500);
}

/** ブラウザ内の保存から読む（なければ・壊れていれば fallback） */
export function load(key, fallback) {
  try {
    return { ...fallback, ...JSON.parse(localStorage.getItem(key)) };
  } catch {
    return { ...fallback };
  }
}

/** ブラウザ内に保存する（保存できない設定のブラウザでも、遊ぶことはできる） */
export function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // 何もしない
  }
}

/** 文を共有する。スマホは共有の画面、PC はコピー */
export async function shareText(text) {
  if (navigator.share && matchMedia("(pointer: coarse)").matches) {
    try {
      await navigator.share({ text });
      return;
    } catch (e) {
      if (e.name === "AbortError") return; // 自分で閉じた
    }
  }
  try {
    await navigator.clipboard.writeText(text);
    toast("結果をコピーしました");
  } catch {
    toast("コピーできませんでした");
  }
}
