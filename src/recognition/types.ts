// 画面に渡す入力の形 (docs/architecture.md §6.2)
// 画像認識 (cameraInput) とキーボード (keyboardInput) は、どちらもこの形で出す

/** 入力が使えるか */
export type InputStatus =
  | 'loading' // カメラやモデルを準備中
  | 'ready' // 使える
  | 'unavailable' // カメラを拒否された / ない (キーボードに切り替わる)

/** 単発で起きる出来事 */
export type HeadEvent =
  | { type: 'shake'; direction: 'left' | 'right' } // 首振り (選択画面のカーソル移動)
  | { type: 'nod' } // うなずき (決定 / セリフ送り)
  | { type: 'move'; ratio: number } // 頭の上下の動きが1回終わった (architecture.md §6.3)

/** 画面から見た入力 */
export type HeadInput = {
  status: InputStatus
  /** ネットの高さ。0 = 一番下 〜 1 = 一番上。頭を上げるとネットも上がる */
  getNetHeight: () => number
  /** 出来事を受け取る。戻り値を呼ぶと受け取りをやめる */
  subscribe: (listener: (event: HeadEvent) => void) => () => void
}
