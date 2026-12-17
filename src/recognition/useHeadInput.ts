import { createContext, useContext, useEffect, useRef } from 'react'
import type { HeadEvent, HeadInput } from './types'

// Provider (headInput.tsx) と同じファイルからフックを export すると、
// lint の react/only-export-components 警告が出るため分けている

export const HeadInputContext = createContext<HeadInput | null>(null)

/** 今の入力を取る */
export const useHeadInput = (): HeadInput => {
  const input = useContext(HeadInputContext)
  if (!input) throw new Error('HeadInputProvider の中で使う')
  return input
}

/** 出来事 (首振り / うなずき / 1回の動き) を受け取る */
export const useHeadEvent = (listener: (event: HeadEvent) => void) => {
  const input = useHeadInput()
  const listenerRef = useRef(listener)
  useEffect(() => {
    listenerRef.current = listener
  })
  useEffect(() => input.subscribe((event) => listenerRef.current(event)), [input])
}
