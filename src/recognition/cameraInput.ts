// カメラ映像から MediaPipe の Face Landmarker で顔の特徴点を取り、HeadInput の形で出す

import { FaceLandmarker, type NormalizedLandmark } from '@mediapipe/tasks-vision'
// wasm は CDN ではなく node_modules から配信する (パッケージとバージョンがずれないように)
import wasmLoaderPath from '@mediapipe/tasks-vision/vision_wasm_internal.js?url'
import wasmBinaryPath from '@mediapipe/tasks-vision/vision_wasm_internal.wasm?url'
import { createHeadDetector, type DetectorDebug, type FaceSample } from './headDetector'
import type { HeadEvent, HeadInput, InputStatus } from './types'

const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task'

/** 使う特徴点の番号 (Face Mesh の 468 点のうち) */
const LANDMARK = {
  /** 額の上端 */
  top: 10,
  /** 顎の下端 */
  chin: 152,
  /** 鼻先 */
  nose: 1,
  /** ユーザーの右の頬の端 (映像では左側) */
  rightCheek: 234,
  /** ユーザーの左の頬の端 (映像では右側) */
  leftCheek: 454,
}

/**
 * 特徴点から、顔の位置と向きを出す。
 * 向きは顔の中での鼻先の位置の割合なので、頭を上下に平行移動しても変わらない
 * (ネット操作の上下と、うなずき・首振りを取り違えないため)
 */
const toFaceSample = (landmarks: NormalizedLandmark[]): FaceSample => {
  const top = landmarks[LANDMARK.top]
  const chin = landmarks[LANDMARK.chin]
  const nose = landmarks[LANDMARK.nose]
  const rightCheek = landmarks[LANDMARK.rightCheek]
  const leftCheek = landmarks[LANDMARK.leftCheek]
  return {
    centerY: (top.y + chin.y) / 2,
    // 映像は左右反転していないので、ユーザーが左を向くと鼻先は映像の右 (x が大きい方) へ寄る
    yaw: (nose.x - (rightCheek.x + leftCheek.x) / 2) / (leftCheek.x - rightCheek.x),
    pitch: (nose.y - top.y) / (chin.y - top.y),
  }
}

/** GPU で作れなければ CPU で作る */
const createLandmarker = async () => {
  const create = (delegate: 'GPU' | 'CPU') =>
    FaceLandmarker.createFromOptions(
      { wasmLoaderPath, wasmBinaryPath },
      {
        baseOptions: { modelAssetPath: MODEL_URL, delegate },
        runningMode: 'VIDEO',
        numFaces: 1,
      },
    )
  try {
    return await create('GPU')
  } catch {
    return await create('CPU')
  }
}

type Options = {
  /** カメラとモデルの準備ができたとき */
  onReady: () => void
  /** カメラを拒否された / ない / モデルを読めなかったとき */
  onUnavailable: () => void
  /** 映像を表示したいとき (デバッグ画面) に渡す。渡さなければ画面に出さない video を中で作る */
  video?: HTMLVideoElement
  /** 毎フレーム、判定の途中の値と特徴点を受け取る (デバッグ画面) */
  onDebug?: (debug: DetectorDebug, landmarks: NormalizedLandmark[] | null) => void
}

export const createCameraInput = ({
  onReady,
  onUnavailable,
  video = document.createElement('video'),
  onDebug,
}: Options): HeadInput & { dispose: () => void } => {
  const listeners = new Set<(event: HeadEvent) => void>()
  const emit = (event: HeadEvent) => listeners.forEach((listener) => listener(event))
  const detector = createHeadDetector()
  let status: InputStatus = 'loading'
  let stream: MediaStream | null = null
  let landmarker: FaceLandmarker | null = null
  let rafId = 0
  // 同じ映像フレームを二度判定しないよう、前に判定したフレームの時刻を覚える
  let lastVideoTime = -1
  // 準備の途中で dispose されたら、準備が終わっても動かさない
  let isDisposed = false

  const loop = () => {
    rafId = requestAnimationFrame(loop)
    if (!landmarker || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) return
    if (video.currentTime === lastVideoTime) return
    lastVideoTime = video.currentTime
    const now = performance.now()
    const landmarks = landmarker.detectForVideo(video, now).faceLandmarks[0] ?? null
    detector.update(landmarks && toFaceSample(landmarks), now).forEach(emit)
    onDebug?.(detector.getDebug(), landmarks)
  }

  const start = async () => {
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } })
      if (isDisposed) {
        stream.getTracks().forEach((track) => track.stop())
        return
      }
      video.srcObject = stream
      video.muted = true
      video.playsInline = true
      await video.play()

      const created = await createLandmarker()
      if (isDisposed) {
        created.close()
        return
      }
      landmarker = created
      status = 'ready'
      onReady()
      loop()
    } catch (error) {
      if (isDisposed) return
      console.warn('カメラ入力が使えないため、キーボード入力のままにします', error)
      status = 'unavailable'
      stream?.getTracks().forEach((track) => track.stop())
      onUnavailable()
    }
  }
  void start()

  return {
    get status() {
      return status
    },
    getNetHeight: () => detector.getNetHeight(),
    subscribe: (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    dispose: () => {
      isDisposed = true
      cancelAnimationFrame(rafId)
      stream?.getTracks().forEach((track) => track.stop())
      landmarker?.close()
      landmarker = null
    },
  }
}
