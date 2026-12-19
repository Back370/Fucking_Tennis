// 顔の測定値の移り変わりから、ネットの高さと出来事 (首振り / うなずき / 1回の動き) を出す
// カメラや MediaPipe には触らない。cameraInput が毎フレーム update を呼ぶ

import type { HeadEvent } from './types'

/** 1フレーム分の顔の測定値。cameraInput が顔の特徴点から作る */
export type FaceSample = {
  /** 顔の中心の上下の位置。0 = 映像の上端 〜 1 = 下端 */
  centerY: number
  /** 左右の向き。0 = 正面。ユーザーから見て左を向くと +、右を向くと - */
  yaw: number
  /** 上下の向き。下を向くと大きくなる。正面の値は人によって違うので、差だけを使う */
  pitch: number
}

/** 判定の調整値。数値は実際にカメラの前で動いて調整する (デバッグ画面: /recognition.html) */
export const DETECTOR_PARAMS = {
  /**
   * 可動域。顔の中心がこの範囲 (映像の上端 0 〜 下端 1) を動くと、ネットが一番上から一番下まで動く。
   * 範囲の外はネットの一番上 / 一番下に張り付く
   */
  rangeTop: 0.25,
  rangeBottom: 0.75,
  /** 位置と向きのなめらかさ (時定数 ms)。大きいほど揺れに強いが、遅れる */
  smoothMs: 60,
  /** 動き始め: 止まっていた位置から、ネットの高さでこれ以上離れたら動き始めとみなす */
  moveStartDistance: 0.04,
  /** 止まり: ネットの高さで stopBand の幅に stopMs のあいだ収まっていたら、止まったとみなす */
  stopBand: 0.02,
  stopMs: 250,
  /** 顔を見失ってからこの時間が経ったら、途中の動きを終わらせる */
  lostMs: 500,
  /** 正面の向きを、ゆっくり今の姿勢に合わせる (時定数 ms) */
  baselineMs: 3000,
  /** 首振り: 正面からの左右の向きの差が shakeOn を超えたら出す。shakeOff 未満に戻るまで次は出さない */
  shakeOn: 0.12,
  shakeOff: 0.05,
  /** うなずき: 下向きの差が nodOn を超え、nodMaxMs 以内に nodOff 未満へ戻ったら出す */
  nodOn: 0.05,
  nodOff: 0.02,
  nodMaxMs: 700,
  /**
   * 下向きの差がこれを超えている間は、うなずきの途中とみなしてネットの高さを止める。
   * うなずくと顔の位置も下がるので、それをネット操作と取り違えないため
   */
  pitchHold: 0.035,
}

export type DetectorParams = typeof DETECTOR_PARAMS

/** デバッグ画面に出す、判定の途中の値 */
export type DetectorDebug = {
  netHeight: number
  /** 正面からの左右の向きの差 */
  yawDiff: number
  /** 正面からの下向きの差 */
  pitchDiff: number
  /** うなずきの途中で、ネットの高さを止めている */
  isHolding: boolean
  /** 1回の動きの途中 */
  isMoving: boolean
  /** 動きの途中の、一番低い / 高い位置 */
  moveRange: { min: number; max: number } | null
  isFaceFound: boolean
}

const clamp01 = (value: number) => Math.min(1, Math.max(0, value))

/** 時定数 tau の指数移動平均で、prev を next に近づける */
const smooth = (prev: number, next: number, dt: number, tau: number) =>
  prev + (next - prev) * (1 - Math.exp(-dt / tau))

export const createHeadDetector = (params: DetectorParams = DETECTOR_PARAMS) => {
  const p = params

  // なめらかにした測定値 (最初の顔が見つかるまでは null)
  let face: FaceSample | null = null
  // 正面の向き
  let baseline = { yaw: 0, pitch: 0 }
  let netHeight = 0.5
  let lastTime: number | null = null
  let lastSeenTime: number | null = null
  let isHolding = false

  // 1回の動き (architecture.md §6.3)
  // 止まっているときの位置。ここから moveStartDistance 離れたら動き始め
  let restHeight = netHeight
  let moveRange: { min: number; max: number } | null = null
  // 止まりの判定: stopBand の幅の中心と、その幅に入った時刻
  let stopCenter = 0
  let stopSince = 0

  // 首振り: 一度出したら、正面近くに戻るまで次を出さない
  let isShakeLocked = false
  // うなずき: idle → down (下を向いた) → 戻ったら出す。長く下を向いていたら tooLong で出さずに待つ
  let nodState: 'idle' | 'down' | 'tooLong' = 'idle'
  let nodStartTime = 0

  const endMove = (events: HeadEvent[]) => {
    if (!moveRange) return
    events.push({ type: 'move', ratio: moveRange.max - moveRange.min })
    moveRange = null
    restHeight = netHeight
  }

  const updateMove = (now: number, events: HeadEvent[]) => {
    if (!moveRange) {
      if (Math.abs(netHeight - restHeight) <= p.moveStartDistance) return
      // 止まっていた位置も含める (下げてすぐ戻した動きも、下げた分が入るように)
      moveRange = { min: Math.min(restHeight, netHeight), max: Math.max(restHeight, netHeight) }
      stopCenter = netHeight
      stopSince = now
      return
    }
    moveRange = { min: Math.min(moveRange.min, netHeight), max: Math.max(moveRange.max, netHeight) }
    if (Math.abs(netHeight - stopCenter) > p.stopBand / 2) {
      stopCenter = netHeight
      stopSince = now
    } else if (now - stopSince >= p.stopMs) {
      endMove(events)
    }
  }

  const updateShake = (yawDiff: number, events: HeadEvent[]) => {
    if (isShakeLocked) {
      if (Math.abs(yawDiff) < p.shakeOff) isShakeLocked = false
      return
    }
    if (Math.abs(yawDiff) > p.shakeOn) {
      events.push({ type: 'shake', direction: yawDiff > 0 ? 'left' : 'right' })
      isShakeLocked = true
    }
  }

  const updateNod = (now: number, pitchDiff: number, yawDiff: number, events: HeadEvent[]) => {
    if (nodState === 'idle') {
      // 首振りの途中で顔が傾いたのは、うなずきとみなさない
      if (pitchDiff > p.nodOn && Math.abs(yawDiff) < p.shakeOn) {
        nodState = 'down'
        nodStartTime = now
      }
      return
    }
    if (pitchDiff < p.nodOff) {
      if (nodState === 'down') events.push({ type: 'nod' })
      nodState = 'idle'
      return
    }
    if (nodState === 'down' && now - nodStartTime > p.nodMaxMs) nodState = 'tooLong'
  }

  /** 毎フレーム呼ぶ。sample は顔が見つからなかったら null。now はミリ秒。そのフレームで起きた出来事を返す */
  const update = (sample: FaceSample | null, now: number): HeadEvent[] => {
    const events: HeadEvent[] = []
    const dt = lastTime === null ? 0 : now - lastTime
    lastTime = now

    if (!sample) {
      // 顔を見失ったら、ネットの高さはそのまま。長く見失ったら途中の動きを終わらせる
      if (lastSeenTime !== null && now - lastSeenTime > p.lostMs) endMove(events)
      return events
    }
    lastSeenTime = now

    if (!face) {
      face = { ...sample }
      baseline = { yaw: sample.yaw, pitch: sample.pitch }
      netHeight = clamp01((p.rangeBottom - face.centerY) / (p.rangeBottom - p.rangeTop))
      restHeight = netHeight
      return events
    }
    face = {
      centerY: smooth(face.centerY, sample.centerY, dt, p.smoothMs),
      yaw: smooth(face.yaw, sample.yaw, dt, p.smoothMs),
      pitch: smooth(face.pitch, sample.pitch, dt, p.smoothMs),
    }

    const yawDiff = face.yaw - baseline.yaw
    const pitchDiff = face.pitch - baseline.pitch

    updateShake(yawDiff, events)
    updateNod(now, pitchDiff, yawDiff, events)

    isHolding = pitchDiff > p.pitchHold
    if (!isHolding) {
      netHeight = clamp01((p.rangeBottom - face.centerY) / (p.rangeBottom - p.rangeTop))
      updateMove(now, events)
    }

    // 首振りもうなずきもしていない間だけ、正面の向きを今の姿勢へ寄せる
    if (Math.abs(yawDiff) < p.shakeOff && Math.abs(pitchDiff) < p.nodOff) {
      baseline = {
        yaw: smooth(baseline.yaw, face.yaw, dt, p.baselineMs),
        pitch: smooth(baseline.pitch, face.pitch, dt, p.baselineMs),
      }
    }

    return events
  }

  const getDebug = (): DetectorDebug => ({
    netHeight,
    yawDiff: face ? face.yaw - baseline.yaw : 0,
    pitchDiff: face ? face.pitch - baseline.pitch : 0,
    isHolding,
    isMoving: moveRange !== null,
    moveRange,
    isFaceFound: lastSeenTime !== null && lastSeenTime === lastTime,
  })

  return {
    update,
    getNetHeight: () => netHeight,
    getDebug,
  }
}
