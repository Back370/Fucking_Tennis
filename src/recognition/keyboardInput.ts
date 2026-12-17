// カメラが使えないときのキーボード入力 (docs/architecture.md §6.4)
// ↑ ↓ を押している間ネットが上下し、両方離したら move を出す / ← → で shake / Enter で nod

import type { HeadEvent, HeadInput } from './types'

/** 1フレームでネットが動く量 */
const SPEED = 0.02

export const createKeyboardInput = (): HeadInput & { dispose: () => void } => {
  const listeners = new Set<(event: HeadEvent) => void>()
  const emit = (event: HeadEvent) => listeners.forEach((listener) => listener(event))
  const held = { up: false, down: false }
  let netHeight = 0.5
  // 1回の動きの中で一番高い / 低い位置 (動いていないときは null)
  let moveRange: { min: number; max: number } | null = null
  let rafId = 0

  /** 上下どちらも離したら、1回の動きが終わった */
  const endMove = () => {
    if (held.up || held.down || !moveRange) return
    emit({ type: 'move', ratio: moveRange.max - moveRange.min })
    moveRange = null
  }

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      // 矢印キーで画面がスクロールしないように
      e.preventDefault()
      if (e.key === 'ArrowUp') held.up = true
      else held.down = true
    }
    if (e.repeat) return
    if (e.key === 'ArrowLeft') emit({ type: 'shake', direction: 'left' })
    if (e.key === 'ArrowRight') emit({ type: 'shake', direction: 'right' })
    if (e.key === 'Enter') emit({ type: 'nod' })
  }
  const onKeyUp = (e: KeyboardEvent) => {
    if (e.key === 'ArrowUp') held.up = false
    if (e.key === 'ArrowDown') held.down = false
    endMove()
  }
  // 押したまま別のウィンドウへ移ると keyup が来ないので、離したことにする
  const onBlur = () => {
    held.up = false
    held.down = false
    endMove()
  }
  const tick = () => {
    if (held.up || held.down) {
      // 動き始めの位置も範囲に入れる
      moveRange ??= { min: netHeight, max: netHeight }
      netHeight = Math.min(1, Math.max(0, netHeight + (held.up ? SPEED : -SPEED)))
      moveRange = { min: Math.min(moveRange.min, netHeight), max: Math.max(moveRange.max, netHeight) }
    }
    rafId = requestAnimationFrame(tick)
  }

  window.addEventListener('keydown', onKeyDown)
  window.addEventListener('keyup', onKeyUp)
  window.addEventListener('blur', onBlur)
  tick()

  return {
    status: 'ready',
    getNetHeight: () => netHeight,
    subscribe: (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    dispose: () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', onBlur)
    },
  }
}
