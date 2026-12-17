import { useEffect, useMemo, useState, type ReactNode } from 'react'
import type { HeadInput } from './types'
import { HeadInputContext } from './useHeadInput'
import { createCameraInput } from './cameraInput'
import { createKeyboardInput } from './keyboardInput'

/**
 * カメラ使用中の入力。ネットの高さと動きはカメラから取る。
 * 首振り・うなずきはキーボード (← → / Enter) からも受け取り、ジェスチャーがうまく出ないときにも進められるようにする
 */
const withKeyboardShortcuts = (camera: HeadInput, keyboard: HeadInput): HeadInput => ({
  get status() {
    return camera.status
  },
  getNetHeight: camera.getNetHeight,
  subscribe: (listener) => {
    const unsubscribeCamera = camera.subscribe(listener)
    // キーの ↑ ↓ の move はネットを動かさないのにゲージだけ溜めてしまうので、受け取らない
    const unsubscribeKeyboard = keyboard.subscribe((event) => {
      if (event.type !== 'move') listener(event)
    })
    return () => {
      unsubscribeCamera()
      unsubscribeKeyboard()
    }
  },
})

/** App 全体を包む。カメラが使えるまで / 使えないときはキーボード入力を渡す */
export const HeadInputProvider = ({ children }: { children: ReactNode }) => {
  const [keyboard] = useState(createKeyboardInput)
  const [camera, setCamera] = useState<HeadInput | null>(null)

  useEffect(() => {
    const created = createCameraInput({
      onReady: () => setCamera(created),
      onUnavailable: () => setCamera(null),
    })
    return () => created.dispose()
  }, [])

  const input = useMemo(() => (camera ? withKeyboardShortcuts(camera, keyboard) : keyboard), [camera, keyboard])

  return <HeadInputContext.Provider value={input}>{children}</HeadInputContext.Provider>
}
