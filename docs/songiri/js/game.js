// 損切りサバイバルの中身（当たり判定・損益・イベント・称号）。画面には触らない。
// 金額の単位は万円、長さは画面の中だけの単位、時間は秒。

export const W = 360;
export const H = 520;
export const DURATION = 60;
export const START_CASH = 100;
export const PLAYER = { y: H - 46, r: 15 };

const COIN_GAIN = 1; // 玉1つの値上がり（伸びの倍率をかける）
const MAX_MULT = 4; // 倍率の上限
const COINS_PER_MULT = 7; // 玉をこれだけ続けて取るごとに倍率が1上がる
const HIT_BASE = 2.5; // 陰線に当たったときの値下がり（長い陰線ほど大きい）
const HIT_PER_LENGTH = 1 / 28;
const SAFE_AFTER_HIT = 0.6; // 当たった直後に、続けて当たらない時間
const LOSS_GROWTH = 0.07; // 含み損は、放っておくと1秒にこの割合で膨らむ
const LOSS_DRIFT = 0.25; // さらに1秒にこれだけ減る
export const FORCED_CUT = -30; // 含み損がここまで来たら強制ロスカット
const REST_AFTER_SETTLE = 1.4; // 決済したあとの「様子見」。玉も陰線も素通りする
const REST_AFTER_FORCED = 2.5;
const EVENT_EVERY = [7, 11];
const WARNING = 1.5; // 速報が出てから結果が出るまで
const CRASH_CHANCE = 0.55; // 速報のあと暴落する割合。残りは「だまし」で急騰する
const CRASH_KEEP = 0.15; // 暴落のとき手元に残る含み益の割合
const CRASH_LOSS = 6;
const BURST = 1.6; // 暴落・急騰で、陰線・玉がたくさん降る時間

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** 新しい1回分を作る。random は 0〜1 の乱数（テストでは決まった並びを渡す） */
export function createGame(random = Math.random) {
  return {
    random,
    time: 0,
    cash: START_CASH, // 決済した資金
    open: 0, // 含み損益
    streak: 0, // 決済せずに取った玉の数
    x: W / 2,
    items: [], // { kind: "candle"|"coin", x, y, w, h, v }
    nextCandle: 0.6,
    nextCoin: 0.3,
    rest: 0, // 様子見の残り時間
    safe: 0,
    event: null, // { phase: "warning"|"crash"|"rally", left }
    nextEvent: 8,
    log: [], // この1コマで起きたこと（画面の音や文字に使う）
    history: [START_CASH],
    over: false,
    stats: { takes: 0, cuts: 0, forced: 0, coins: 0, hits: 0, bestOpen: 0, wiped: 0, longestLoss: 0, lossTime: 0 },
  };
}

export const multOf = (g) => Math.min(MAX_MULT, 1 + g.streak / COINS_PER_MULT);
export const equityOf = (g) => g.cash + g.open;

/** 含み損益を確定する（プラスなら利確、マイナスなら損切り）。含み損益がなければ何もしない */
export function settle(g) {
  if (g.over || g.rest > 0 || Math.abs(g.open) < 0.05) return;
  const kind = g.open > 0 ? "take" : "cut";
  g.stats[kind === "take" ? "takes" : "cuts"] += 1;
  close(g, kind, REST_AFTER_SETTLE);
}

function close(g, kind, rest) {
  g.log.push({ kind, value: g.open });
  g.cash += g.open;
  g.open = 0;
  g.streak = 0;
  g.stats.lossTime = 0;
  g.rest = rest;
}

function spawn(g, kind) {
  const speed = 150 + g.time * 1.9;
  if (kind === "coin") {
    g.items.push({ kind, x: 16 + g.random() * (W - 32), y: -12, w: 20, h: 20, v: speed * 0.85 });
    return;
  }
  const h = 34 + g.random() * 66;
  g.items.push({ kind, x: 16 + g.random() * (W - 32), y: -h, w: 20, h, v: speed * (0.85 + g.random() * 0.5) });
}

function touches(g, it) {
  const dx = Math.max(Math.abs(g.x - it.x) - it.w / 2, 0);
  const dy = Math.max(Math.abs(PLAYER.y - (it.y + it.h / 2)) - it.h / 2, 0);
  const r = it.kind === "coin" ? PLAYER.r + 5 : PLAYER.r - 4; // 玉は取りやすく、陰線はかすっても見のがす
  return dx * dx + dy * dy < r * r;
}

function updateEvent(g, dt) {
  if (!g.event) {
    // 終わりぎわに始めると結果が出ないので、残り時間があるときだけ
    if (g.time >= g.nextEvent && g.time < DURATION - WARNING - 1) {
      g.event = { phase: "warning", left: WARNING };
      g.log.push({ kind: "warning" });
    }
    return;
  }
  g.event.left -= dt;
  if (g.event.left > 0) return;
  if (g.event.phase !== "warning") {
    g.event = null;
    g.nextEvent = g.time + EVENT_EVERY[0] + g.random() * (EVENT_EVERY[1] - EVENT_EVERY[0]);
    return;
  }
  if (g.random() < CRASH_CHANCE) {
    g.event = { phase: "crash", left: BURST };
    const before = g.open;
    if (g.rest <= 0) {
      if (before > 0) {
        g.stats.wiped += before * (1 - CRASH_KEEP);
        g.open = before * CRASH_KEEP;
      }
      g.open -= CRASH_LOSS;
      g.streak = 0;
    }
    g.log.push({ kind: "crash", value: g.open - before });
  } else {
    g.event = { phase: "rally", left: BURST };
    g.log.push({ kind: "rally" });
  }
}

/**
 * 時間を進める。
 * @param {object} g     createGame の戻り値
 * @param {number} dt    進める秒数（0.05以下にする）
 * @param {number} target 自分が向かう横の位置
 */
export function step(g, dt, target) {
  g.log = [];
  if (g.over) return;
  g.time += dt;
  g.x += clamp(clamp(target, PLAYER.r, W - PLAYER.r) - g.x, -900 * dt, 900 * dt);
  g.rest = Math.max(0, g.rest - dt);
  g.safe = Math.max(0, g.safe - dt);
  updateEvent(g, dt);

  const phase = g.event?.phase;
  g.nextCandle -= dt * (phase === "crash" ? 2.6 : phase === "rally" ? 0.3 : 1);
  g.nextCoin -= dt * (phase === "rally" ? 4 : phase === "crash" ? 0.2 : 1);
  if (g.nextCandle <= 0) {
    spawn(g, "candle");
    g.nextCandle += (0.76 - g.time * 0.006) * (0.7 + g.random() * 0.6);
  }
  if (g.nextCoin <= 0) {
    spawn(g, "coin");
    g.nextCoin += 0.58 * (0.7 + g.random() * 0.6);
  }

  for (const it of g.items) {
    it.y += it.v * dt;
    if (g.rest > 0 || !touches(g, it)) continue;
    if (it.kind === "coin") {
      const gain = COIN_GAIN * multOf(g);
      g.open += gain;
      g.streak += 1;
      g.stats.coins += 1;
      it.gone = true;
      g.log.push({ kind: "coin", value: gain, x: it.x, y: it.y });
    } else if (g.safe <= 0) {
      const loss = HIT_BASE + it.h * HIT_PER_LENGTH;
      g.open -= loss;
      g.streak = Math.floor(g.streak / 2);
      g.safe = SAFE_AFTER_HIT;
      g.stats.hits += 1;
      it.gone = true;
      g.log.push({ kind: "hit", value: -loss, x: it.x, y: PLAYER.y - 20 });
    }
  }
  g.items = g.items.filter((it) => !it.gone && it.y < H + 10);

  if (g.open < 0) {
    g.open -= (-g.open * LOSS_GROWTH + LOSS_DRIFT) * dt;
    g.stats.lossTime += dt;
    g.stats.longestLoss = Math.max(g.stats.longestLoss, g.stats.lossTime);
  } else {
    g.stats.lossTime = 0;
  }
  g.stats.bestOpen = Math.max(g.stats.bestOpen, g.open);
  if (g.open <= FORCED_CUT) {
    g.stats.forced += 1;
    close(g, "forced", REST_AFTER_FORCED);
  }
  if (g.time >= g.history.length * 0.25) g.history.push(equityOf(g));

  if (equityOf(g) <= 0 || g.time >= DURATION) finish(g);
}

function finish(g) {
  g.cash = Math.max(0, equityOf(g)); // 残った含み損益は、大引けで決済する
  g.open = 0;
  g.over = true;
  g.history.push(g.cash);
  g.log.push({ kind: "over" });
}

/** 終わったあとの損益（万円、小数1桁） */
export const profitOf = (g) => Math.round((g.cash - START_CASH) * 10) / 10;

/** 称号と一言。上から順に、最初に当てはまったもの */
export function titleOf(g) {
  const profit = profitOf(g);
  const s = g.stats;
  if (g.cash <= 0) return ["退場", "資金がなくなりました。ゲームの中でよかった。"];
  if (s.takes + s.cuts + s.forced === 0) return ["何もしない達人", "一度も決済しませんでした。それも相場です。"];
  if (s.forced >= 2) return ["塩漬け職人", "「いつか戻る」と信じた結果、強制ロスカットに。"];
  if (s.wiped >= 40) return ["天井で夢を見た人", "大きな含み益が、暴落で消えました。"];
  if (profit >= 130) return ["相場の神様", "利は伸ばし、損は小さく。お見事！"];
  if (profit >= 80 && s.cuts >= 2) return ["損切りの達人", "小さく負けて、大きく勝ちました。"];
  if (profit >= 80) return ["利を伸ばす名人", "がまんして利益を育てました。"];
  if (s.takes >= 14) return ["チキン利食い", "こまめな利確で、伸びる前に降りています。"];
  if (profit >= 30) return ["堅実トレーダー", "しっかりプラスで終えました。"];
  if (profit > 0) return ["かろうじてプラス", "勝ちは勝ちです。"];
  return ["授業料を払った人", "この負けは、次に生きます。"];
}
