import { useState, type ReactNode } from 'react'
import { HeadInputContext } from './useHeadInput'
import { createKeyboardInput } from './keyboardInput'

/** App 全体を包む。今はキーボード入力を渡す (カメラは M2 で入れる) */
export const HeadInputProvider = ({ children }: { children: ReactNode }) => {
  const [keyboard] = useState(createKeyboardInput)

  return <HeadInputContext.Provider value={keyboard}>{children}</HeadInputContext.Provider>
}
