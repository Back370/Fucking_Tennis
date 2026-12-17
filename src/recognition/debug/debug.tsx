// 画像認識の検証画面の中身 (入口は main.tsx)

import { useEffect, useRef, useState } from 'react'
import type { NormalizedLandmark } from '@mediapipe/tasks-vision'
import { createCameraInput } from '../cameraInput'
import { DETECTOR_PARAMS, type DetectorDebug } from '../headDetector'
import type { HeadEvent, InputStatus } from '../types'
import './debug.css'

/** 判定に使う特徴点 (cameraInput.ts の LANDMARK と同じ) */
const USED_LANDMARKS = [10, 152, 1, 234, 454]

const p = DETECTOR_PARAMS

const drawLandmarks = (canvas: HTMLCanvasElement, landmarks: NormalizedLandmark[] | null) => {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const { width, height } = canvas
  ctx.clearRect(0, 0, width, height)
  // 可動域 (この間を顔の中心が動くと、ネットが一番上〜一番下まで動く)
  ctx.strokeStyle = 'rgba(255, 200, 0, 0.8)'
  for (const y of [p.rangeTop, p.rangeBottom]) {
    ctx.beginPath()
    ctx.moveTo(0, y * height)
    ctx.lineTo(width, y * height)
    ctx.stroke()
  }
  if (!landmarks) return
  ctx.fillStyle = 'rgba(0, 255, 160, 0.6)'
  for (const point of landmarks) ctx.fillRect(point.x * width - 1, point.y * height - 1, 2, 2)
  ctx.fillStyle = 'rgb(255, 60, 60)'
  for (const index of USED_LANDMARKS) {
    const point = landmarks[index]
    ctx.beginPath()
    ctx.arc(point.x * width, point.y * height, 4, 0, Math.PI * 2)
    ctx.fill()
  }
}

/** -range〜+range の値を横棒で出す。on / off は閾値の線 */
const Meter = ({ label, value, range, on, off }: { label: string; value: number; range: number; on: number; off: number }) => {
  const toPercent = (v: number) => `${((Math.max(-range, Math.min(range, v)) + range) / (range * 2)) * 100}%`
  return (
    <div className="debugMeter">
      <span className="debugMeterLabel">{label}</span>
      <div className="debugMeterBar">
        {[-on, -off, off, on].map((v) => (
          <div key={v} className={`debugMeterLine ${Math.abs(v) === on ? 'isOn' : ''}`} style={{ left: toPercent(v) }} />
        ))}
        <div className="debugMeterValue" style={{ left: toPercent(value) }} />
      </div>
      <span className="debugMeterNumber">{value.toFixed(3)}</span>
    </div>
  )
}

const eventText = (event: HeadEvent) => {
  if (event.type === 'shake') return `首振り ${event.direction === 'left' ? '左' : '右'}`
  if (event.type === 'nod') return 'うなずき'
  return `1回の動き ratio=${event.ratio.toFixed(2)}${event.ratio > 0.2 ? ' (ゲージが溜まる)' : ''}`
}

export const Debug = () => {
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [status, setStatus] = useState<InputStatus>('loading')
  const [debug, setDebug] = useState<DetectorDebug | null>(null)
  const [events, setEvents] = useState<{ time: string; text: string }[]>([])

  useEffect(() => {
    const video = videoRef.current
    if (!video) return
    const camera = createCameraInput({
      video,
      onReady: () => setStatus('ready'),
      onUnavailable: () => setStatus('unavailable'),
      onDebug: (next, landmarks) => {
        setDebug(next)
        const canvas = canvasRef.current
        if (!canvas) return
        canvas.width = video.videoWidth
        canvas.height = video.videoHeight
        drawLandmarks(canvas, landmarks)
      },
    })
    const unsubscribe = camera.subscribe((event) => {
      const time = new Date().toLocaleTimeString()
      setEvents((prev) => [{ time, text: eventText(event) }, ...prev].slice(0, 15))
    })
    return () => {
      unsubscribe()
      camera.dispose()
    }
  }, [])

  return (
    <div className="debugScene">
      <div className="debugVideoArea">
        <video className="debugVideo" ref={videoRef} />
        <canvas className="debugCanvas" ref={canvasRef} />
      </div>
      <div className="debugPanel">
        <p>状態: {status}{debug && !debug.isFaceFound ? ' / 顔が見つからない' : ''}</p>
        <div className="debugNetArea">
          <div className="debugNet" style={{ height: `${(debug?.netHeight ?? 0.5) * 100}%` }} />
          {debug?.moveRange && (
            <div
              className="debugMoveRange"
              style={{ bottom: `${debug.moveRange.min * 100}%`, height: `${(debug.moveRange.max - debug.moveRange.min) * 100}%` }}
            />
          )}
        </div>
        <p>
          ネットの高さ {debug?.netHeight.toFixed(2) ?? '-'}
          {debug?.isMoving ? ' / 動いている' : ''}
          {debug?.isHolding ? ' / うなずき中で止めている' : ''}
        </p>
        <Meter label="左右 (+ が左)" value={debug?.yawDiff ?? 0} range={0.3} on={p.shakeOn} off={p.shakeOff} />
        <Meter label="下向き" value={debug?.pitchDiff ?? 0} range={0.15} on={p.nodOn} off={p.nodOff} />
        <ul className="debugEventList">
          {events.map((event, i) => (
            <li key={`${event.time}-${events.length - i}`}>
              {event.time} {event.text}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
