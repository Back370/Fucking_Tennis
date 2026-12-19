// 画像認識の検証画面。`npm run dev` のあと /recognition.html を開く
// カメラの前で動き、判定の途中の値と出来事を見ながら headDetector.ts の DETECTOR_PARAMS を調整する
// (本番のビルドには含まれない)

import { createRoot } from 'react-dom/client'
import { Debug } from './debug'

createRoot(document.getElementById('root')!).render(<Debug />)
