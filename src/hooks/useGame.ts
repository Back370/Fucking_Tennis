import { useEffect, useRef, useState, type RefObject } from "react";

// =====================================================
// 型
// =====================================================
type Outcome = "normal" | "netIn" | "netFault" | "miss";
type PlayerId = 0 | 1; // 0 = A (y<0側), 1 = B (y>0側)

interface BallPattern {
  x: number; // 到着地点 X (m) 中央が0
  y: number; // 到着地点 Y (m) 中央が0
  type: string;
}

interface Flight {
  // 打点・バウンド地点・到着地点
  startX: number;
  startY: number;
  startZ: number;
  bounceX: number;
  bounceY: number;
  endX: number;
  endY: number;
  endZ: number;
  // 区間1(打点→バウンド) / 区間2(バウンド→到着) の時間
  t1: number;
  t2: number;
  // 区間1: z = startZ + v1*t - h1*t²
  v1: number;
  h1: number;
  // 区間2: z = v2*s - h2*s²
  v2: number;
  h2: number;
  // ネット(y=0)を横切る時刻 (区間1内)。横切らなければ null
  netT: number | null;
  netCounted: boolean;
  // 結果・打った人
  outcome: Outcome;
  hitter: PlayerId;
  elapsed: number;
  // netFault: ネットに当たって落下中の情報
  dropT: number | null;
  dropX: number;
  dropY: number;
  dropZ: number;
}

interface BallView {
  x: number; // 画面上のボールの位置 (px)
  y: number;
  z: number; // 高さ (m)
  shadowX: number; // 影の位置 (px)
  shadowY: number;
  scale: number;
}

interface GameView {
  ball: BallView;
  rally: number; // 今何球目か (1始まり)
  netHits: [number, number]; // [Aのネット回数, Bのネット回数]
  finished: boolean;
  loser: PlayerId | null; // ミスをした側
  reason: Outcome | null; // "netFault" or "miss"
}

// =====================================================
// 定数 (フックの外に置く)
// =====================================================
const G = 9.8; // 重力加速度
const NET_H = 0.914; // ネットの高さ (m)
const HIT_Z = 1.0; // 打点・到着時の高さ (m)
const FLIGHT_T = 1.2; // 1球の総飛行時間 (秒)

const MAX_RALLY = 20; // この球数目の打球でミスして終了
const NET_PLAYER: PlayerId = 1; // ネットに当てることが多いプレイヤー
const NET_IN_PROB: [number, number] = [0.05, 0.35]; // [A, B] ネットインの確率

// ===== 遠近法の設定 (coat.png に合わせて調整する) =====
// 手前(A, y<0)から奥(B, y>0)を見た絵。奥に行くほど小さく、画面の上に寄る。
const CAM_D = 26.8; // ネット(y=0)までの奥行き。小さいほど遠近が強くなる
const ROW_H = -0.093; // 地平線の位置 (画像の高さに対する割合)
const ROW_K = 14.6; // 縦方向の縮み具合
const X_SCALE = 1.666; // 横方向: 1mあたり (X_SCALE / 奥行き) × コート幅 px
const Z_EXAG = 2.2; // 高さの誇張。ネット(0.914m)が画像のネットの高さに見えるように
const BALL_NET_SCALE = 1.2; // ネット位置でのボールの拡大率

// メートル座標 → 画面座標(px)
const project = (
  p: { x: number; y: number; z: number },
  W: number,
  H: number
) => {
  const d = p.y + CAM_D; // 奥行き (大きいほど遠い)
  const groundRow = (ROW_H + ROW_K / d) * H; // 地面の縦位置
  const pxPerM = (X_SCALE / d) * W; // この奥行きでの 1m の長さ
  const sx = W / 2 + p.x * pxPerM;
  return {
    x: sx,
    y: groundRow - p.z * pxPerM * Z_EXAG, // 高さの分だけ上へ
    shadowX: sx,
    shadowY: groundRow,
    scale: (BALL_NET_SCALE * CAM_D) / d, // 遠いほど小さく
  };
};

// 到着地点。上から順番に使う
// 偶数番目: Aが打つ → 奥(y>0)へ / 奇数番目: Bが打つ → 手前(y<0)へ
const ballPattern: BallPattern[] = [
  { x: -3, y: 9, type: "normal" },
  { x: 3, y: -9, type: "normal" },
  { x: 3, y: 9, type: "normal" },
  { x: -3, y: -9, type: "normal" },
  { x: 0, y: 10, type: "normal" },
  { x: 0, y: -10, type: "normal" },
];

const START_POS = { x: 0, y: -10 }; // 最初の打点 (Aのベースライン付近)

// =====================================================
// ラリー進行のロジック
// =====================================================

// rally: 0始まりの打球番号
const getHitter = (rally: number): PlayerId => (rally % 2) as PlayerId;

const decideOutcome = (rally: number): Outcome => {
  const hitter = getHitter(rally);

  // 最後の打球: 打った側がミスして終了
  if (rally === MAX_RALLY - 1) {
    return hitter === NET_PLAYER ? "netFault" : "miss";
  }
  // ネットインの演出 (ネット係は確率が高い)
  if (Math.random() < NET_IN_PROB[hitter]) return "netIn";
  return "normal";
};

const getTarget = (rally: number, outcome: Outcome): BallPattern => {
  const base = ballPattern[rally % ballPattern.length]; // 上から順番
  if (outcome === "miss") {
    // アウト: ベースラインの外へ
    return { ...base, y: base.y > 0 ? base.y + 3 : base.y - 3 };
  }
  return base;
};

// ネット(y=0)を通過する瞬間の高さ
const netHeightOf = (outcome: Outcome): number => {
  switch (outcome) {
    case "netIn":
      return NET_H + 0.04; // ネットの上端をかすめる
    case "netFault":
      return NET_H - 0.25; // ネットの下部に当たる
    default:
      return NET_H + 0.45; // 余裕を持って越える
  }
};

const createFlight = (
  from: { x: number; y: number },
  target: BallPattern,
  outcome: Outcome,
  hitter: PlayerId
): Flight => {
  // バウンド位置。アウトの球は到着地点の近くで跳ねる
  const ratio = outcome === "miss" ? 0.92 : 0.7;
  const bounceX = from.x + (target.x - from.x) * ratio;
  const bounceY = from.y + (target.y - from.y) * ratio;

  const t1 = FLIGHT_T * ratio;
  const t2 = FLIGHT_T - t1;

  const startZ = HIT_Z;
  const endZ = HIT_Z;

  // ネットを横切る時刻 (打点とバウンドが y=0 の反対側にあるとき)
  let netT: number | null = null;
  if (from.y * bounceY < 0) {
    netT = (t1 * (0 - from.y)) / (bounceY - from.y);
  }

  // 区間1: 打点(startZ) → ネット通過(zNet) → バウンド(0) を通る放物線
  let h1 = 0.5 * G;
  if (netT !== null && netT * (t1 - netT) > 0) {
    const zNet = netHeightOf(outcome);
    h1 = (zNet - startZ * (1 - netT / t1)) / (netT * (t1 - netT));
  }
  const v1 = (h1 * t1 * t1 - startZ) / t1;

  // 区間2: バウンド(0) → 到着(endZ)
  const h2 = 0.5 * G;
  const v2 = (endZ + h2 * t2 * t2) / t2;

  return {
    startX: from.x,
    startY: from.y,
    startZ,
    bounceX,
    bounceY,
    endX: target.x,
    endY: target.y,
    endZ,
    t1,
    t2,
    v1,
    h1,
    v2,
    h2,
    netT,
    netCounted: false,
    outcome,
    hitter,
    elapsed: 0,
    dropT: null,
    dropX: 0,
    dropY: 0,
    dropZ: 0,
  };
};

// 現在の位置(メートル)を計算
const positionAt = (f: Flight): { x: number; y: number; z: number } => {
  // ネットに当たって落下中
  if (f.dropT !== null) {
    return {
      x: f.dropX,
      y: f.dropY,
      z: Math.max(0, f.dropZ - 0.5 * G * f.dropT * f.dropT),
    };
  }

  const t = f.elapsed;
  if (t < f.t1) {
    const k = t / f.t1;
    return {
      x: f.startX + (f.bounceX - f.startX) * k,
      y: f.startY + (f.bounceY - f.startY) * k,
      z: Math.max(0, f.startZ + f.v1 * t - f.h1 * t * t),
    };
  }

  const s = t - f.t1;
  const k = Math.min(s / f.t2, 1);
  return {
    x: f.bounceX + (f.endX - f.bounceX) * k,
    y: f.bounceY + (f.endY - f.bounceY) * k,
    z: Math.max(0, f.v2 * s - f.h2 * s * s),
  };
};

// =====================================================
// フック本体
// =====================================================
export const useGame = (coatRef: RefObject<HTMLDivElement | null>) => {
  const [view, setView] = useState<GameView>({
    ball: { x: 0, y: 0, z: 0, shadowX: 0, shadowY: 0, scale: 1 },
    rally: 1,
    netHits: [0, 0],
    finished: false,
    loser: null,
    reason: null,
  });

  // 毎フレーム変わる値は ref で持つ (再描画させない)
  const flightRef = useRef<Flight | null>(null);
  const rallyRef = useRef(0); // 0始まり
  const netHitsRef = useRef<[number, number]>([0, 0]);
  const finishedRef = useRef(false);
  const loserRef = useRef<PlayerId | null>(null);
  const reasonRef = useRef<Outcome | null>(null);

  // 最初の1球 (初回だけ作る)
  if (flightRef.current === null) {
    const outcome = decideOutcome(0);
    flightRef.current = createFlight(
      START_POS,
      getTarget(0, outcome),
      outcome,
      getHitter(0)
    );
  }

  useEffect(() => {
    let frameId: number;
    let last = performance.now();

    const finish = (loser: PlayerId, reason: Outcome) => {
      finishedRef.current = true;
      loserRef.current = loser;
      reasonRef.current = reason;
    };

    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05); // タブ復帰時の飛び防止
      last = now;

      const coat = coatRef.current;
      const f = flightRef.current;

      if (coat && f) {
        if (!finishedRef.current) {
          if (f.dropT !== null) {
            // ---- ネットに当たって落下中 ----
            f.dropT += dt;
            if (f.dropZ - 0.5 * G * f.dropT * f.dropT <= 0) {
              finish(f.hitter, "netFault");
            }
          } else {
            // ---- 飛行中 ----
            f.elapsed += dt;

            // ネット通過の瞬間
            if (
              f.netT !== null &&
              !f.netCounted &&
              f.elapsed >= f.netT &&
              (f.outcome === "netIn" || f.outcome === "netFault")
            ) {
              f.netCounted = true;
              netHitsRef.current[f.hitter] += 1;

              if (f.outcome === "netFault") {
                // その場で失速して、打った側のコートへ落ちる
                const k = f.netT / f.t1;
                const side = f.startY < 0 ? -1 : 1;
                f.dropX = f.startX + (f.bounceX - f.startX) * k;
                f.dropY = side * 0.15;
                f.dropZ = netHeightOf("netFault");
                f.dropT = 0;
              }
            }

            // 到着
            if (f.dropT === null && f.elapsed >= f.t1 + f.t2) {
              if (f.outcome === "miss") {
                finish(f.hitter, "miss");
              } else {
                // 打ち返す: 到着地点が次の打点になる
                rallyRef.current += 1;
                const rally = rallyRef.current;
                if (rally >= MAX_RALLY) {
                  finish(f.hitter, "miss"); // 念のための保険
                } else {
                  const outcome = decideOutcome(rally);
                  flightRef.current = createFlight(
                    { x: f.endX, y: f.endY },
                    getTarget(rally, outcome),
                    outcome,
                    getHitter(rally)
                  );
                }
              }
            }
          }
        }

        // ---- 画面への反映 ----
        const cur = flightRef.current ?? f;
        const p = positionAt(cur);

        const s = project(p, coat.clientWidth, coat.clientHeight);

        setView({
          ball: {
            x: s.x,
            y: s.y,
            z: p.z,
            shadowX: s.shadowX,
            shadowY: s.shadowY,
            scale: s.scale,
          },
          rally: rallyRef.current + 1,
          netHits: [netHitsRef.current[0], netHitsRef.current[1]],
          finished: finishedRef.current,
          loser: loserRef.current,
          reason: reasonRef.current,
        });
      }

      // 終了後はループを止める
      if (!finishedRef.current) {
        frameId = requestAnimationFrame(loop);
      }
    };

    frameId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frameId); // 後片付け
  }, [coatRef]);

  return { ...view };
};