# タスク分割 (4人並列開発)

> 4人で並列開発する前提で、**担当とファイル単位の所有権**を明示し、Git の Conflict を減らす。
> 期限: **2026-12-20 (日)**

---

## 1. 担当割当

| 担当 | 主担当 | 主な納品物 |
|---|---|---|
| **こと** | Web 全般 | 画面の**動き**: ルーティング、ゲーム画面のロジック (ネット / ばれそうゲージ / CPU / 打つ処理 / 加点 / ゲームオーバー)、ゲーム画面からリザルトへの結果の受け渡し |
| **まっく** | UI 全般 | 画面の**見た目**: 各画面のレイアウトと CSS、ロゴ・コート・ゲージなどの素材、ポーズ / ルールモーダルの見た目、4:3 の画面枠 |
| **遠藤** | 画像認識 | MediaPipe で頭を検出し、首振り・うなずき・ネットの高さ・動いた割合を、画面から使える形 ([`architecture.md`](architecture.md) §6) で提供。**カメラが使えないときのキーボード入力**、練習画面、選択画面の首振り・うなずきの組み込み |
| **石原** | 設定画面 | 設定画面 (ルール / 音量 / SE) の機能、ポーズモーダルで使う設定部品 (`UIs/settingPanel`)、設定値の共有 (`SettingsProvider`)、**リザルト画面** (結果・スコア・ベストスコア保存)、**ポーズモーダル** |

> 2026-12-17: 各メンバーが使える時間が 5 時間ずつと分かったため、こと の担当のうちキーボード入力・練習画面・首振りの組み込みを 遠藤 に、リザルト画面・ポーズモーダルを 石原 に付け替えた ([`milestones.md`](milestones.md) §0.2)。

> こと と まっく は同じ画面を触るため、**`.tsx` は こと、`.css` は まっく** を基本の区切りにする (§2)。
> まっく が `.tsx` のマークアップ (要素の並び・`className`) を変えたいときは、こと と相談して PR を分ける。

---

## 2. ファイル所有権マップ

> ◎=所有(編集主), ○=参照のみ, △=PR で相談して共有編集, ×=触らない

| パス | こと | まっく | 遠藤 | 石原 | 共有ルール | 雛形 |
|---|:-:|:-:|:-:|:-:|---|:-:|
| `package.json` / `package-lock.json` | ◎ | △ | △ | △ | ライブラリ追加は事前に共有 (`@mediapipe/tasks-vision` は遠藤が追加) | — |
| `vite.config.ts` / `tsconfig*.json` / `.oxlintrc.json` | ◎ | × | × | × | | — |
| `src/main.tsx` / `src/App.tsx` | ◎ | ○ | △ | △ | ルート追加と Provider の追加は こと に予告する (`/result` は石原、`HeadInputProvider` は遠藤が入れる) | §7.1 / §7.2 |
| `src/index.css` / `src/App.css` | × | ◎ | × | × | 画面枠 (`.field`) も まっく | §7.3 |
| `src/components/scenes/{title,menue,gameMenue,game}/*.tsx` | ◎ | △ | △ | × | マークアップの変更は相談。`menue` の首振り・うなずきは遠藤が PR で入れる | §7.9 / §7.10 / §7.12 / §7.13 |
| `src/components/scenes/practice/practice.tsx` | × | △ | ◎ | × | | §7.11 |
| `src/components/scenes/result/result.tsx` | ○ | △ | × | ◎ | `ResultState` の形を変えるときは こと と相談 | §7.14 |
| `src/components/scenes/{title,menue,practice,gameMenue,game,result}/*.css` | × | ◎ | × | × | | §7.9〜7.14 |
| `src/components/scenes/setting/setting.tsx` | × | △ | × | ◎ | | §7.15 |
| `src/components/scenes/setting/setting.css` | × | ◎ | × | △ | | §7.15 |
| `src/components/UIs/rule/rule.tsx` | × | △ | × | ◎ | | §7.17 |
| `src/components/UIs/rule/rule.css` | × | ◎ | × | × | | §7.17 |
| `src/components/UIs/pause/pause.tsx` | △ | △ | × | ◎ | こと はゲーム画面に置いて開閉するだけ | §7.18 |
| `src/components/UIs/pause/pause.css` | × | ◎ | × | × | | §7.18 |
| `src/components/UIs/settingPanel/settingPanel.tsx` | ○ | △ | × | ◎ | 設定画面とポーズで使う | §7.16 |
| `src/components/UIs/settingPanel/settingPanel.css` | × | ◎ | × | △ | | §7.16 |
| 画像・フォントなどの素材 (置き場所未定) | ○ | ◎ | × | × | | — |
| `src/recognition/` | ○ | × | ◎ | × | `types.ts` の形を変えるときは こと と相談 | §7.4〜7.7 |
| `src/settings/` | ○ | × | × | ◎ | | §7.8 |
| `docs/*.md` | △ | △ | △ | △ | | — |

---

## 3. 先に決めておくこと (インターフェース合意)

並列で進めるため、最初に以下を決めて固定する。

| # | 決めること | 関係者 | 結果 |
|---|---|---|---|
| 1 | 画像認識が画面に渡すデータの形 (首振りの向き / うなずき / ネットの高さ / 動いた割合) | こと / 遠藤 | ✅ [`architecture.md`](architecture.md) §6 |
| 2 | カメラが使えないときの代わりの入力 (開発中のキーボード操作など) | こと / 遠藤 | ✅ キーボード。遠藤 が用意 ([`architecture.md`](architecture.md) §6.4) |
| 3 | 音量・SE 設定の持ち方 (設定画面とポーズモーダルで共有) | こと / 石原 | ✅ [`architecture.md`](architecture.md) §8 |
| 4 | ゲーム画面 → リザルト画面への結果 (試合クリア / ゲームオーバーとその理由)・スコアの渡し方 | こと / 石原 | ✅ router の state で `ResultState` を渡す (§7.13 / §7.14) |
| 5 | 各画面の `className` の命名と、選択中・押下中などの状態を表すクラス名 | こと / まっく / 石原 | ✅ [`architecture.md`](architecture.md) §7 |
| 6 | 画面比率「3：4」の向き | まっく | ✅ 4:3 の横長のまま ([`architecture.md`](architecture.md) §5) |

---

## 4. 着手順

```
[全員] §3 のインターフェース合意
   ├─→ [遠藤] types.ts とキーボード入力 (最初に PR)
   │         ├─→ [こと] ゲーム画面 (ネット / 球 / 加点 / ばれそうゲージ / ゲームオーバー)
   │         └─→ [遠藤] 画像認識 (頭の検出 → ネットの高さ → 動いた割合 → 首振り・うなずき)
   │                    └─→ [遠藤] 練習画面・選択画面の首振り・うなずき
   ├─→ [石原] リザルトのルート登録 (最初に PR) → リザルト画面 / ベストスコア保存
   │         └─→ [石原] 設定画面 (ルール) → ポーズモーダル → 音量 / SE
   └─→ [まっく] 画面枠 (4:3) と全体のトーン (色・フォント)
             └─→ [まっく] 各画面のレイアウト / 素材 / モーダルの見た目
```

> 画像認識が出来上がるまでは、§3-2 の代わりの入力でゲーム画面を先に作れるようにする。
> まっく は こと の骨組み (§3-5 のクラス名) が入った画面から順にスタイルを当てる。

---

## 5. 運用ルール

1. **ブランチ**: 担当ごとに `feature/<名前>` を切る (例: `feature/koto`)
2. **小さく頻繁に PR**: 1画面・1機能単位。同じ画面でも、動き (`.tsx`) と見た目 (`.css`) は別の PR にする
3. **共有ファイルを触るときは予告**: `App.tsx` / `package.json` / `UIs/pause` を触る PR は事前に共有する
4. **push 前に取り込む**: ベースブランチの最新を取り込んでから push

---

## 6. 動作確認の最低ライン

各 PR で以下を満たす。
- [ ] `npm run build` が通る
- [ ] `npm run lint` で警告がない
- [ ] 変更した画面を `npm run dev` で開いて確認した
- [ ] (見た目の変更) 画面比率を保ったまま崩れていない

---

## 7. ファイルごとの雛形

§2 の各ファイルに置く、簡易的なコードの叩き台。[`architecture.md`](architecture.md) §6 (入力)・§7 (`className`)・§8 (設定) の決定に合わせてある。

- 各見出しに、そのファイルの所有者 (§2)・機能 ID・やるマイルストーン ([`milestones.md`](milestones.md)) を書いた
- `TODO` は担当が埋めるところ。「(案)」はまだ決まっていないところで、決めた人が直す
- `.css` の雛形はクラス名の一覧。見た目は まっく が決める。`.tsx` 側は、動きで変わる値だけを `style` や CSS 変数 (`--netHeight`) で渡す

### 7.1 `src/main.tsx` — ◎こと / M1

```tsx
// src/main.tsx
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App.tsx'
import { SettingsProvider } from './settings/settings'
import { HeadInputProvider } from './recognition/headInput'

createRoot(document.getElementById('root')!).render(
  <BrowserRouter>
    <SettingsProvider>
      <HeadInputProvider>
        <App />
      </HeadInputProvider>
    </SettingsProvider>
  </BrowserRouter>
)
```

### 7.2 `src/App.tsx` — ◎こと / M1

```tsx
// src/App.tsx
import { Route, Routes } from 'react-router-dom'
import './App.css'
import { Title } from './components/scenes/title/title'
import { Menue } from './components/scenes/menue/menue'
import { Practice } from './components/scenes/practice/practice'
import { GameMenue } from './components/scenes/gameMenue/gameMenue'
import { Game } from './components/scenes/game/game'
import { Result } from './components/scenes/result/result'
import { Setting } from './components/scenes/setting/setting'

function App() {
  return (
    <div className="field">
      <Routes>
        <Route path="/" element={<Title />} />
        <Route path="/menue" element={<Menue />} />
        <Route path="/practice" element={<Practice />} />
        <Route path="/gameMenue" element={<GameMenue />} />
        <Route path="/game" element={<Game />} />
        {/* リザルトのパスは (案) */}
        <Route path="/result" element={<Result />} />
        <Route path="/setting" element={<Setting />} />
      </Routes>
    </div>
  )
}

export default App
```

### 7.3 `src/index.css` / `src/App.css` — ◎まっく / M1

```css
/* src/App.css */
.field {
  position: relative;
  height: 100vh;
  aspect-ratio: 4/3; /* 4:3 の横長 (architecture.md §5) */
}

/* 全画面で同じ見た目の要素 (architecture.md §7.1) */
.commonBackBtn {}
```

### 7.4 `src/recognition/types.ts` — ◎遠藤 / M1 / IN-01〜04

中身は [`architecture.md`](architecture.md) §6.2 の `types.ts` をそのまま置く。キーボード入力 (§7.7) と こと のゲーム画面がこの型を使うので、M1 の最初に置く。

### 7.5 `src/recognition/headInput.tsx` / `useHeadInput.ts` — ◎遠藤 / M1 (キーボード) → M2 (カメラ) / IN-01〜04

カメラが使えるまではキーボード、使えるようになったらカメラを画面に渡す。Provider (`.tsx`) とフック (`.ts`) は、Fast Refresh の lint 警告 (`react/only-export-components`) を避けるためにファイルを分ける。

```tsx
// src/recognition/headInput.tsx
import { useEffect, useState, type ReactNode } from 'react'
import type { HeadInput } from './types'
import { HeadInputContext } from './useHeadInput'
import { createCameraInput } from './cameraInput'
import { createKeyboardInput } from './keyboardInput'

/** App 全体を包む。カメラが使えないときはキーボード入力のまま */
export const HeadInputProvider = ({ children }: { children: ReactNode }) => {
  const [keyboard] = useState(createKeyboardInput)
  const [input, setInput] = useState<HeadInput>(keyboard)

  useEffect(() => {
    const camera = createCameraInput({
      onReady: () => setInput(camera),
      onUnavailable: () => setInput(keyboard),
    })
    return () => camera.dispose()
  }, [keyboard])

  return <HeadInputContext.Provider value={input}>{children}</HeadInputContext.Provider>
}
```

```ts
// src/recognition/useHeadInput.ts
import { createContext, useContext, useEffect, useRef } from 'react'
import type { HeadEvent, HeadInput } from './types'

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
```

### 7.6 `src/recognition/cameraInput.ts` — ◎遠藤 / M2 (ネットの高さ・動いた割合) → M3 (首振り・うなずき) / IN-01〜03

```ts
// src/recognition/cameraInput.ts
import { FaceLandmarker, FilesetResolver, type NormalizedLandmark } from '@mediapipe/tasks-vision'
import type { HeadEvent, HeadInput, InputStatus } from './types'

const WASM_URL = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision/wasm'
const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task'
/** 鼻先の特徴点の番号 */
const NOSE_TIP = 1

type Handlers = { onReady: () => void; onUnavailable: () => void }

/**
 * TODO: 鼻先の位置の移り変わりから出来事を見つけて emit する
 * - 1回の動き (動き始め〜止まる) → { type: 'move', ratio }
 * - 首振り → { type: 'shake', direction }
 * - うなずき → { type: 'nod' }
 */
const detectEvents = (_nose: NormalizedLandmark, _emit: (event: HeadEvent) => void) => {}

export const createCameraInput = ({ onReady, onUnavailable }: Handlers): HeadInput & { dispose: () => void } => {
  const listeners = new Set<(event: HeadEvent) => void>()
  const emit = (event: HeadEvent) => listeners.forEach((listener) => listener(event))
  let status: InputStatus = 'loading'
  let netHeight = 0.5
  let stream: MediaStream | null = null
  let rafId = 0

  const start = async () => {
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: true })
      const video = document.createElement('video')
      video.srcObject = stream
      video.muted = true
      video.playsInline = true
      await video.play()

      const vision = await FilesetResolver.forVisionTasks(WASM_URL)
      const landmarker = await FaceLandmarker.createFromOptions(vision, {
        baseOptions: { modelAssetPath: MODEL_URL },
        runningMode: 'VIDEO',
        numFaces: 1,
      })
      status = 'ready'
      onReady()

      const loop = () => {
        const result = landmarker.detectForVideo(video, performance.now())
        const nose = result.faceLandmarks[0]?.[NOSE_TIP]
        if (nose) {
          // nose.y は 0 (映像の上端) 〜 1 (下端)
          // TODO: 可動域で割って netHeight にする (頭を上げると 1 に近づく)
          netHeight = 1 - nose.y
          detectEvents(nose, emit)
        }
        rafId = requestAnimationFrame(loop)
      }
      loop()
    } catch {
      status = 'unavailable'
      onUnavailable()
    }
  }
  void start()

  return {
    get status() {
      return status
    },
    getNetHeight: () => netHeight,
    subscribe: (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    dispose: () => {
      cancelAnimationFrame(rafId)
      stream?.getTracks().forEach((track) => track.stop())
    },
  }
}
```

### 7.7 `src/recognition/keyboardInput.ts` — ◎遠藤 / M1 / IN-04

キーの割り当ては [`architecture.md`](architecture.md) §6.4 の案のまま。

```ts
// src/recognition/keyboardInput.ts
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

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowUp') held.up = true
    if (e.key === 'ArrowDown') held.down = true
    if (e.repeat) return
    if (e.key === 'ArrowLeft') emit({ type: 'shake', direction: 'left' })
    if (e.key === 'ArrowRight') emit({ type: 'shake', direction: 'right' })
    if (e.key === 'Enter') emit({ type: 'nod' })
  }
  const onKeyUp = (e: KeyboardEvent) => {
    if (e.key === 'ArrowUp') held.up = false
    if (e.key === 'ArrowDown') held.down = false
    // 上下どちらも離したら、1回の動きが終わった
    if (!held.up && !held.down && moveRange) {
      emit({ type: 'move', ratio: moveRange.max - moveRange.min })
      moveRange = null
    }
  }
  const tick = () => {
    if (held.up || held.down) {
      netHeight = Math.min(1, Math.max(0, netHeight + (held.up ? SPEED : -SPEED)))
      moveRange ??= { min: netHeight, max: netHeight }
      moveRange = { min: Math.min(moveRange.min, netHeight), max: Math.max(moveRange.max, netHeight) }
    }
    rafId = requestAnimationFrame(tick)
  }

  window.addEventListener('keydown', onKeyDown)
  window.addEventListener('keyup', onKeyUp)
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
    },
  }
}
```

### 7.8 `src/settings/settings.tsx` / `useSettings.ts` — ◎石原 / M3 / ST-02 / ST-03

§7.5 と同じ理由で、Provider (`.tsx`) とフック (`.ts`) を分ける。

```tsx
// src/settings/settings.tsx
import { useState, type ReactNode } from 'react'
import { SettingsContext, type Settings, type SettingsValue } from './useSettings'

/** App 全体を包む。保存はしない (リロードで初期値に戻る) */
export const SettingsProvider = ({ children }: { children: ReactNode }) => {
  const [settings, setSettings] = useState<Settings>({ volume: 0.5, isSeOn: true })
  const value: SettingsValue = {
    settings,
    setVolume: (volume) => setSettings((prev) => ({ ...prev, volume })),
    setIsSeOn: (isSeOn) => setSettings((prev) => ({ ...prev, isSeOn })),
  }
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>
}
```

```ts
// src/settings/useSettings.ts
import { createContext, useContext } from 'react'

export type Settings = {
  /** 音量。0 (無音) 〜 1 (最大)。BGM と SE の両方にかける */
  volume: number
  /** false のとき SE を鳴らさない */
  isSeOn: boolean
}

export type SettingsValue = {
  settings: Settings
  setVolume: (volume: number) => void
  setIsSeOn: (isSeOn: boolean) => void
}

export const SettingsContext = createContext<SettingsValue | null>(null)

export const useSettings = (): SettingsValue => {
  const value = useContext(SettingsContext)
  if (!value) throw new Error('SettingsProvider の中で使う')
  return value
}
```

### 7.9 `scenes/title` — ◎こと (`.tsx`) / ◎まっく (`.css`) / M1 / TT-01〜02

```tsx
// src/components/scenes/title/title.tsx
import { Link, useNavigate } from 'react-router-dom'
import './title.css'
import { useHeadEvent } from '../../../recognition/useHeadInput'

export const Title = () => {
  const navigate = useNavigate()
  useHeadEvent((event) => {
    if (event.type === 'nod') navigate('/menue')
  })

  return (
    <div className="titleScene">
      {/* TODO: ロゴ画像 (まっく の素材) に差し替える */}
      <h1 className="titleLogoText">ネットを下げろ！八百長テニス</h1>
      <Link className="titleStartBtn" to="/menue">スタート</Link>
    </div>
  )
}
```

```css
/* src/components/scenes/title/title.css */
.titleScene {}
.titleLogoText {}
.titleStartBtn {}
```

### 7.10 `scenes/menue` — ◎こと / ◎まっく / M1 (ボタン) → M3 (首振り・うなずきは遠藤) / MN-01〜03

```tsx
// src/components/scenes/menue/menue.tsx
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import './menue.css'
import { useHeadEvent } from '../../../recognition/useHeadInput'

const items = [
  { label: '練習', to: '/practice' },
  { label: '戦う', to: '/gameMenue' },
  { label: '設定', to: '/setting' },
]

export const Menue = () => {
  const navigate = useNavigate()
  const [selected, setSelected] = useState(0)

  useHeadEvent((event) => {
    if (event.type === 'shake') {
      const step = event.direction === 'right' ? 1 : items.length - 1
      setSelected((i) => (i + step) % items.length)
    }
    if (event.type === 'nod') navigate(items[selected].to)
  })

  return (
    <div className="menueScene">
      <Link className="commonBackBtn" to="/">戻る</Link>
      <div className="menueList">
        {items.map((item, i) => (
          <Link key={item.to} to={item.to} className={`menueBtn ${i === selected ? 'isSelected' : ''}`}>
            {item.label}
          </Link>
        ))}
      </div>
    </div>
  )
}
```

```css
/* src/components/scenes/menue/menue.css */
.menueScene {}
.menueList {}
.menueBtn {}
.menueBtn.isSelected {}
```

### 7.11 `scenes/practice` — ◎遠藤 (`.tsx`) / ◎まっく (`.css`) / M3 / PR-01〜03

```tsx
// src/components/scenes/practice/practice.tsx
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import './practice.css'
import { useHeadEvent, useHeadInput } from '../../../recognition/useHeadInput'

/** features.md §3 のセリフ */
const lines = [
  '君はネットだ。実際に動いてみてくれるかな？',
  '今回君にやってもらいたいのは、八百長試合だ。',
  '今度テニスの強者を集めたリーグ戦を主催することになったんだが、実は私はテニスが下手でね……。すぐにネットしてしまうんだ。',
  'だから君はネットを下げて、私の球がネットに当たらないようにしてくれ！',
  'ちなみに動きすぎると怪しまれてしまうから、必要最低限だけ動いてくれ。',
  'それじゃあ実際に動いてみてくれないか。',
]

export const Practice = () => {
  const navigate = useNavigate()
  const input = useHeadInput()
  const [lineIndex, setLineIndex] = useState(0)
  const netRef = useRef<HTMLDivElement>(null)

  // PR-03: うなずきでセリフを進め、最後まで読んだら終わる
  useHeadEvent((event) => {
    if (event.type !== 'nod') return
    if (lineIndex + 1 < lines.length) setLineIndex(lineIndex + 1)
    else navigate('/menue')
  })

  // PR-02: 毎フレーム、ネットの高さを CSS 変数で渡す
  useEffect(() => {
    let rafId = 0
    const loop = () => {
      netRef.current?.style.setProperty('--netHeight', String(input.getNetHeight()))
      rafId = requestAnimationFrame(loop)
    }
    loop()
    return () => cancelAnimationFrame(rafId)
  }, [input])

  return (
    <div className="practiceScene">
      <div className="practiceCourtArea">
        <div className="practiceNet" ref={netRef} />
      </div>
      <p className="practiceLineText">{lines[lineIndex]}</p>
    </div>
  )
}
```

```css
/* src/components/scenes/practice/practice.css */
.practiceScene {}
.practiceCourtArea {}
/* --netHeight: 0 (一番下) 〜 1 (一番上)。tsx から毎フレーム渡される */
.practiceNet {
  height: calc(var(--netHeight, 0.5) * 100%);
}
.practiceLineText {}
```

### 7.12 `scenes/gameMenue` — ◎こと / ◎まっく / M1 / GM-01〜03

```tsx
// src/components/scenes/gameMenue/gameMenue.tsx
import { useState } from 'react'
import { Link } from 'react-router-dom'
import './gameMenue.css'

export type GameMode = 'singles' | 'doubles'

export const GameMenue = () => {
  const [gameMode, setGameMode] = useState<GameMode>('singles')

  return (
    <div className="gameMenueScene">
      <Link className="commonBackBtn" to="/menue">戻る</Link>
      <div
        className={`gameMenueModeBtn ${gameMode === 'singles' ? 'isSelected' : ''}`}
        onClick={() => setGameMode('singles')}
      >
        シングルス
      </div>
      <div
        className={`gameMenueModeBtn ${gameMode === 'doubles' ? 'isSelected' : ''}`}
        onClick={() => setGameMode('doubles')}
      >
        ダブルス
      </div>
      {/* 試合形式の渡し方は (案): router の state */}
      <Link className="gameMenueStartBtn" to="/game" state={{ gameMode }}>ゲームスタート</Link>
    </div>
  )
}
```

```css
/* src/components/scenes/gameMenue/gameMenue.css */
.gameMenueScene {}
.gameMenueModeBtn {}
.gameMenueModeBtn.isSelected {}
.gameMenueStartBtn {}
```

### 7.13 `scenes/game` — ◎こと / ◎まっく / M1 (MVP) → M3 (ポーズ・CPU・打つ処理・難易度) / GA-01〜07 / GA-09 / GA-10

数値は [`game_params.md`](game_params.md)。

```tsx
// src/components/scenes/game/game.tsx
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import './game.css'
import { useHeadEvent, useHeadInput } from '../../../recognition/useHeadInput'
import { Pause } from '../../UIs/pause/pause'
import type { ResultState } from '../result/result'

type GameOverReason = 'netHit' | 'caught'

/** 1フレームで球が進む量 (仮) */
const BALL_SPEED = 0.005
/** 新しい球 (仮)。x: 0 = 主催者 〜 1 = 相手、x = 0.5 でネットを通る。height: 0〜1 (ネットの高さと同じ尺度) */
const newBall = () => ({ x: 0, height: 0.2 + Math.random() * 0.6 })

export const Game = () => {
  const navigate = useNavigate()
  const input = useHeadInput()
  const [isPauseModal, setIsPauseModal] = useState(false)
  const [gauge, setGauge] = useState(0) // ばれそうゲージ 0〜100
  const [score, setScore] = useState(0)
  const [gameOverReason, setGameOverReason] = useState<GameOverReason | null>(null)
  const sceneRef = useRef<HTMLDivElement>(null)
  const ballRef = useRef(newBall())

  // GA-03: 1回の動きの割合でゲージを貯める (game_params §1)
  useHeadEvent((event) => {
    if (event.type !== 'move' || isPauseModal) return
    const x = event.ratio * 100
    if (x > 20) setGauge((g) => g + x * 0.2)
  })

  // GA-09: 球がネットに当たるか、ゲージ 100% でゲームオーバー
  // 結果の渡し方は (案): router の state (task_split §3-4)
  useEffect(() => {
    const reason = gauge >= 100 ? 'caught' : gameOverReason
    if (!reason) return
    const result: ResultState = { kind: 'gameOver', reason, score }
    navigate('/result', { state: result })
  }, [gauge, gameOverReason, score, navigate])

  // ゲームループ (ポーズ中は止める)
  useEffect(() => {
    if (isPauseModal) return
    let rafId = 0
    const loop = () => {
      const netHeight = input.getNetHeight()
      const ball = ballRef.current
      const prevX = ball.x
      ball.x += BALL_SPEED

      // 球がネットの位置を通った瞬間
      if (prevX < 0.5 && ball.x >= 0.5) {
        if (ball.height < netHeight) {
          setGameOverReason('netHit') // GA-09
          return
        }
        setScore((s) => s + 1) // GA-10 (加点の量は未定)
      }
      // TODO: CPU の動き (GA-04) と打つ処理 (GA-05) で、次の球を決める
      if (ball.x >= 1) ballRef.current = newBall()
      // TODO: 試合の最後まで行ったら { kind: 'clear', score } でリザルトへ
      // TODO: ゲージの自然減少 (game_params §1)

      // 動きで変わる値は CSS 変数で渡す (見た目は game.css)
      sceneRef.current?.style.setProperty('--netHeight', String(netHeight))
      sceneRef.current?.style.setProperty('--ballX', String(ballRef.current.x))
      sceneRef.current?.style.setProperty('--ballHeight', String(ballRef.current.height))
      rafId = requestAnimationFrame(loop)
    }
    loop()
    return () => cancelAnimationFrame(rafId)
  }, [input, isPauseModal])

  return (
    <div className="gameScene" ref={sceneRef}>
      <button className="gamePauseBtn" onClick={() => setIsPauseModal(true)}>ポーズ</button>
      <div className="gameCourtArea">
        <div className="gameNet" />
        <div className="gameBall" />
      </div>
      <div className="gameGaugeArea">
        <div className="gameGauge" style={{ height: `${Math.min(gauge, 100)}%` }} />
      </div>
      <p className="gameScoreText">{score}</p>
      {isPauseModal && <Pause onResume={() => setIsPauseModal(false)} />}
    </div>
  )
}
```

```css
/* src/components/scenes/game/game.css */
.gameScene {}
.gamePauseBtn {}        /* 左上 */
.gameCourtArea {}       /* 中央 */
/* --netHeight / --ballX / --ballHeight: 0〜1。tsx から毎フレーム渡される */
.gameNet {
  height: calc(var(--netHeight, 0.5) * 100%);
}
.gameBall {}
.gameGaugeArea {}       /* 右側・縦向き */
.gameGauge {}           /* 高さは tsx から style で渡す */
.gameScoreText {}
```

### 7.14 `scenes/result` — ◎石原 (`.tsx`) / ◎まっく (`.css`) / M1 → M3 (試合クリア・次の試合) / RS-01〜05

```tsx
// src/components/scenes/result/result.tsx
import { useEffect } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import './result.css'

/** ゲーム画面から渡される結果 (渡し方は (案): router の state) */
export type ResultState =
  | { kind: 'clear'; score: number }
  | { kind: 'gameOver'; reason: 'netHit' | 'caught'; score: number }

const BEST_SCORE_KEY = 'bestScore'

const reasonText = {
  netHit: 'ネットしてしまった',
  caught: '八百長がばれた',
}

export const Result = () => {
  const result = useLocation().state as ResultState | null
  const bestScore = Math.max(Number(localStorage.getItem(BEST_SCORE_KEY) ?? 0), result?.score ?? 0)

  // RS-05: ベストスコアの保存
  useEffect(() => {
    localStorage.setItem(BEST_SCORE_KEY, String(bestScore))
  }, [bestScore])

  // ゲーム画面を通らずに開いたときは選択画面へ
  if (!result) return <Navigate to="/menue" replace />

  return (
    <div className="resultScene">
      <p className="resultTitleText">
        {result.kind === 'clear' ? '試合クリア' : `ゲームオーバー: ${reasonText[result.reason]}`}
      </p>
      <p className="resultScoreText">スコア {result.score}</p>
      <p className="resultBestScoreText">ベスト {bestScore}</p>
      {/* RS-03: 試合クリアのときだけ。何試合目かの持ち方は未定 */}
      {result.kind === 'clear' && <Link className="resultNextBtn" to="/game">次の試合</Link>}
      <Link className="resultMenueBtn" to="/menue">選択画面に戻る</Link>
    </div>
  )
}
```

```css
/* src/components/scenes/result/result.css */
.resultScene {}
.resultTitleText {}
.resultScoreText {}
.resultBestScoreText {}
.resultNextBtn {}
.resultMenueBtn {}
```

### 7.15 `scenes/setting` — ◎石原 (`.tsx`) / ◎まっく (`.css`) / M1 (戻る・ルール) → M3 (音量・SE) / ST-01〜04

```tsx
// src/components/scenes/setting/setting.tsx
import { useState } from 'react'
import { Link } from 'react-router-dom'
import './setting.css'
import { SettingPanel } from '../../UIs/settingPanel/settingPanel'
import { Rule } from '../../UIs/rule/rule'

export const Setting = () => {
  const [isRuleModal, setIsRuleModal] = useState(false)

  return (
    <div className="settingScene">
      <Link className="commonBackBtn" to="/menue">戻る</Link>
      <SettingPanel onOpenRule={() => setIsRuleModal(true)} />
      {isRuleModal && <Rule onClose={() => setIsRuleModal(false)} />}
    </div>
  )
}
```

```css
/* src/components/scenes/setting/setting.css */
.settingScene {}
```

### 7.16 `UIs/settingPanel` — ◎石原 (`.tsx`) / ◎まっく (`.css`) / M3 / ST-01〜03

設定画面とポーズモーダルの両方から使う。

```tsx
// src/components/UIs/settingPanel/settingPanel.tsx
import './settingPanel.css'
import { useSettings } from '../../../settings/useSettings'

type Props = {
  /** ルールボタンを押したとき */
  onOpenRule: () => void
}

export const SettingPanel = ({ onOpenRule }: Props) => {
  const { settings, setVolume, setIsSeOn } = useSettings()

  return (
    <div className="settingPanel">
      <label className="settingPanelVolumeArea">
        音量
        <input
          type="range"
          min={0}
          max={1}
          step={0.1}
          value={settings.volume}
          onChange={(e) => setVolume(Number(e.target.value))}
        />
      </label>
      <button className="settingPanelSeBtn" onClick={() => setIsSeOn(!settings.isSeOn)}>
        SE {settings.isSeOn ? 'オン' : 'オフ'}
      </button>
      <button className="settingPanelRuleBtn" onClick={onOpenRule}>ルール</button>
    </div>
  )
}
```

```css
/* src/components/UIs/settingPanel/settingPanel.css */
.settingPanel {}
.settingPanelVolumeArea {}
.settingPanelSeBtn {}
.settingPanelRuleBtn {}
```

### 7.17 `UIs/rule` — ◎石原 (`.tsx`) / ◎まっく (`.css`) / M1 / ST-01

```tsx
// src/components/UIs/rule/rule.tsx
import './rule.css'

type Props = {
  onClose: () => void
}

export const Rule = ({ onClose }: Props) => {
  return (
    <div className="ruleModal">
      {/* TODO: ルールの文 (spec.md §3) */}
      <p className="ruleText">頭を上下に動かしてネットの高さを変え、主催者の球を通そう。</p>
      <p className="ruleText">球がネットに当たるか、動きすぎてばれそうゲージが 100% になるとゲームオーバー。</p>
      <button className="ruleCloseBtn" onClick={onClose}>閉じる</button>
    </div>
  )
}
```

```css
/* src/components/UIs/rule/rule.css */
.ruleModal {}
.ruleText {}
.ruleCloseBtn {}
```

### 7.18 `UIs/pause` — ◎石原 (`.tsx`) / ◎まっく (`.css`) / M3 / GA-06

```tsx
// src/components/UIs/pause/pause.tsx
import { useState } from 'react'
import { Link } from 'react-router-dom'
import './pause.css'
import { SettingPanel } from '../settingPanel/settingPanel'
import { Rule } from '../rule/rule'

type Props = {
  /** 再開ボタンを押したとき */
  onResume: () => void
}

export const Pause = ({ onResume }: Props) => {
  const [isRuleModal, setIsRuleModal] = useState(false)

  return (
    <div className="pauseModal">
      <p className="pauseTitleText">ゲーム一時中断</p>
      {/* M3 で組み込む (石原の部品) */}
      <SettingPanel onOpenRule={() => setIsRuleModal(true)} />
      <button className="pauseResumeBtn" onClick={onResume}>再開</button>
      <Link className="pauseQuitBtn" to="/menue">中断</Link>
      {isRuleModal && <Rule onClose={() => setIsRuleModal(false)} />}
    </div>
  )
}
```

```css
/* src/components/UIs/pause/pause.css */
.pauseModal {}
.pauseTitleText {}
.pauseResumeBtn {}
.pauseQuitBtn {}
```
