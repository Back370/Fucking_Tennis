# アーキテクチャ設計

> 本ドキュメントは「**どう作るか**」を一元化したもの。
> 要件は [`spec.md`](spec.md)、機能一覧は [`features.md`](features.md) を参照する。

---

## 1. 技術スタック

| 種別 | 採用 | 備考 |
|---|---|---|
| 言語 | **TypeScript** | |
| UI | **React 19** | |
| ルーティング | **react-router-dom 7** | 画面 = ルート |
| スタイル | **素の CSS** (画面・部品ごとの `.css`) | 担当: まっく |
| ビルド / 開発サーバ | **Vite** | `npm run dev` |
| Lint | **oxlint** | `npm run lint` / 設定は `.oxlintrc.json` |
| 画像認識 | **MediaPipe** (`@mediapipe/tasks-vision` の Face Landmarker) | 担当: 遠藤。検出するのは頭。§6 |
| 保存 | localStorage | ベストスコアのみ |

---

## 2. ディレクトリ構成

```
Fucking_Tennis/
├── index.html
├── package.json
├── vite.config.ts
├── .oxlintrc.json
├── docs/                          ← 設計ドキュメント (本ファイル含む)
└── src/
    ├── main.tsx                   ← エントリ (BrowserRouter と Provider で App を包む)
    ├── App.tsx                    ← ルーティング定義
    ├── App.css / index.css
    ├── recognition/               ← 入力 (画像認識 + キーボード)。§6
    │   ├── types.ts               ← 画面に渡すデータの形
    │   ├── headInput.tsx          ← HeadInputProvider
    │   ├── useHeadInput.ts        ← HeadInputContext / useHeadInput / useHeadEvent
    │   ├── cameraInput.ts         ← MediaPipe で頭を検出する
    │   └── keyboardInput.ts       ← カメラが使えないときのキーボード入力
    ├── settings/                  ← 音量・SE の設定。§8
    │   ├── settings.tsx           ← SettingsProvider
    │   └── useSettings.ts         ← Settings 型 / SettingsContext / useSettings
    └── components/
        ├── scenes/                ← 画面 (1画面 = 1ディレクトリ = 1ルート)
        │   ├── title/
        │   ├── menue/
        │   ├── practice/
        │   ├── gameMenue/
        │   ├── game/
        │   ├── result/
        │   └── setting/
        └── UIs/                   ← 画面をまたいで使う部品 (モーダルなど)
            ├── pause/             ← ポーズモーダル (ゲーム画面)
            ├── rule/              ← ルールモーダル (設定画面 / ポーズ)
            └── settingPanel/      ← 音量・SE・ルールボタン (設定画面 / ポーズ)
```

**規約**
- 画面・部品は `<name>/<name>.tsx` と `<name>/<name>.css` の組で置く
- 動きは `.tsx`、見た目は `.css` に分ける。`.tsx` に `style={...}` で見た目を直書きしない (動きで変わる値を除く。例: ばれそうゲージの高さ、ネットの高さ)
- `className` の付け方は §7
- コンポーネントは名前付き export (`export const Title = () => ...`)
- 画像認識の処理は画面から切り離し、`src/recognition/` に置く。画面は §6 の形だけを使い、MediaPipe を直接触らない

---

## 3. ルーティング

| パス | コンポーネント | 画面 | 状態 |
|---|---|---|---|
| `/` | `Title` | タイトル | 登録済 |
| `/menue` | `Menue` | 選択画面 | 登録済 |
| `/practice` | `Practice` | 練習 | 登録済 |
| `/gameMenue` | `GameMenue` | 試合選択 | 登録済 |
| `/game` | `Game` | ゲーム | 登録済 |
| `/setting` | `Setting` | 設定 | 登録済 |
| `/result` | `Result` | リザルト | **未登録** (M1 で石原が登録) |

`/game` → リザルトへ移るとき、結果 (試合クリア / ゲームオーバーとその理由)・スコアは router の state で `ResultState` を渡す ([`task_split.md`](task_split.md) §7.13 / §7.14)。

---

## 4. 状態の持ち方

| 状態 | 持ち場所 | 備考 |
|---|---|---|
| 試合形式 (シングルス / ダブルス) | `GameMenue` の state → ゲーム画面へ渡す (案) | 現状は `GameMenue` 内の `useState` のみ |
| 何試合目か / 累計スコア | 画面をまたいで保持が必要 (案) | 未定 |
| ポーズモーダルの開閉 | `Game` の state | `isPauseModal` |
| ルールモーダルの開閉 | `Setting` の state | `isRuleModal` |
| 入力 (ネットの高さ / 首振り / うなずき / 動いた割合) | `HeadInputProvider` (React Context) | §6 |
| 音量 / SE オン・オフ | `SettingsProvider` (React Context) | §8。設定画面とポーズで共有する |
| ベストスコア | localStorage | |

---

## 5. 画面比率

- **4:3 の横長** (横4:縦3) に決定。企画書の「3：4」は書き方が逆だった
- ルートの `.field` (`src/App.css`, 担当: まっく) の `aspect-ratio: 4/3` はそのままでよい

---

## 6. 入力 (画像認識) のインターフェース

画像認識とキーボード (どちらも遠藤) は、**同じ形**のデータを画面に渡す。画面はどちらから来た入力かを気にしない。

### 6.1 検出の仕方

- ライブラリ: `@mediapipe/tasks-vision` の **Face Landmarker** (Google の MediaPipe)
- 部位: **頭**。顔の特徴点から、頭の上下の位置と、首振り (左右)・うなずき (上下) を出す
- 可動域: カメラ映像の中で頭が上下に動ける範囲。決め方 (固定の範囲にするか、練習画面で測るか) は遠藤が決める

### 6.2 データの形

```ts
// src/recognition/types.ts

/** 入力が使えるか */
export type InputStatus =
  | 'loading'      // カメラやモデルを準備中
  | 'ready'        // 使える
  | 'unavailable'  // カメラを拒否された / ない (キーボードに切り替わる)

/** 単発で起きる出来事 */
export type HeadEvent =
  | { type: 'shake'; direction: 'left' | 'right' } // 首振り (選択画面のカーソル移動)
  | { type: 'nod' }                                // うなずき (決定 / セリフ送り)
  | { type: 'move'; ratio: number }                // 頭の上下の動きが1回終わった (§6.3)

/** 画面から見た入力 */
export type HeadInput = {
  status: InputStatus
  /** ネットの高さ。0 = 一番下 〜 1 = 一番上。頭を上げるとネットも上がる */
  getNetHeight: () => number
  /** 出来事を受け取る。戻り値を呼ぶと受け取りをやめる */
  subscribe: (listener: (event: HeadEvent) => void) => () => void
}
```

```ts
// src/recognition/headInput.tsx
/** App 全体を包む。カメラが使えないときはキーボード入力に切り替える */
export const HeadInputProvider: (props: { children: React.ReactNode }) => React.JSX.Element

// src/recognition/useHeadInput.ts
// (Provider と同じファイルからフックを export すると lint の react/only-export-components 警告が出るため分ける)
/** 今の入力を取る */
export const useHeadInput: () => HeadInput
/** 出来事を受け取る (中で subscribe / 解除する) */
export const useHeadEvent: (listener: (event: HeadEvent) => void) => void
```

- ネットの高さは毎フレーム変わるので、React の state にはせず `getNetHeight()` で読む。ゲーム画面は自分のループ (`requestAnimationFrame` など) の中で毎フレーム呼ぶ
- 首振り・うなずき・動きの終わりは一度だけ起きるので、`useHeadEvent` で受け取る

**使う画面**

| 画面 | 使うもの |
|---|---|
| 選択画面 | `shake` で選択を動かす / `nod` で決定 |
| 練習画面 | `getNetHeight()` でネットを動かす / `nod` でセリフを進める |
| ゲーム画面 | `getNetHeight()` でネットを動かす / `move` の `ratio` をばれそうゲージへ ([`game_params.md`](game_params.md) §1) |

### 6.3 動いた割合 (`move` の `ratio`)

- 頭が上下に動き始めてから止まるまでを「1回の動き」とする
- 止まったときに `move` を1回出す。`ratio` = その動きの中で一番高い位置と一番低い位置の差 ÷ 可動域 (0〜1)
- 下げてすぐ戻した動きも、下げた分が `ratio` に入る
- 「止まった」とみなす条件 (どれだけの時間、どれだけ小さい揺れなら止まりか) は遠藤が調整する

**要確認 (遠藤)**: 練習画面ではネット操作とうなずきを同時に使う。うなずき (速く下げてすぐ戻す) とネット操作の上下を取り違えないように区別できるか。

### 6.4 カメラが使えないときの入力 (キーボード)

- 担当: **遠藤** (`src/recognition/keyboardInput.ts`)。2026-12-17 に こと から付け替えた
- §6.2 と同じ `HeadInput` の形で出す
- キーの割り当てと、カメラとの切り替え方 (カメラが使えないときだけ / 開発中は常に使える、など) は 遠藤 が決める
- 案: `↑` `↓` を押している間ネットが上下する / キーを離したら `move` を出す / `←` `→` で `shake` / `Enter` で `nod`

---

## 7. `className` の命名

Vite では各 `.css` が1つにまとめて読み込まれるため、**同じクラス名は画面をまたいでぶつかる** (例: 今の `rule.css` と `pause.css` はどちらも `.pauseModal` を定義している)。ぶつからないよう、名前の頭に画面名・部品名を付ける。

### 7.1 名前の付け方

| 対象 | 形 | 例 |
|---|---|---|
| 書き方 | lowerCamelCase | |
| 画面のいちばん外側 | `<画面名>Scene` | `titleScene` / `menueScene` / `gameMenueScene` / `gameScene` / `resultScene` |
| モーダルのいちばん外側 | `<部品名>Modal` | `pauseModal` / `ruleModal` |
| その他の部品のいちばん外側 | `<部品名>` | `settingPanel` |
| 中の要素 | `<画面名 / 部品名><役割>` | `menueBtn` / `gameMenueModeBtn` / `gameNet` / `gameGauge` / `resultScore` |
| 全画面で同じ見た目の要素 | `common<役割>` (`App.css` に書く) | `commonBackBtn` |

役割の末尾は次にそろえる: `Btn` (ボタン) / `Text` (文) / `Img` (画像) / `List` (並び) / `Area` (囲み)。

### 7.2 状態クラス

状態は `is<状態>` のクラスを**元のクラスと一緒に**付けて表す。CSS では `.menueBtn.isSelected` のように元のクラスと組み合わせて書き、`.isSelected` だけでは書かない。

| クラス | 意味 | 主に使う場所 |
|---|---|---|
| `isSelected` | 選ばれている (首振り / クリック / キーで選択中) | メニュー・試合選択のボタン |
| `isPressed` | 決定した (うなずき / クリック / `Enter`)。決定してから画面が変わるまで | ボタン |
| `isDisabled` | 今は選べない | ボタン |

- 新しい状態が要るときも `is<状態>` の形にし、この表に足す
- 付けないときに `false` という文字が入らないよう、三項演算子で書く

```tsx
<div className={`menueBtn ${isSelected ? 'isSelected' : ''}`}>練習</div>
```

### 7.3 今のコードで直すもの

| 今 | 直したあと | ファイル | 担当 |
|---|---|---|---|
| `gameModeBtn` | `gameMenueModeBtn` | `gameMenue.tsx` / `gameMenue.css` | こと / まっく |
| `activeBtn` | `isSelected` | `gameMenue.tsx` / `gameMenue.css` | こと / まっく |
| `rule.tsx` / `rule.css` の `pauseModal` | `ruleModal` | `rule.tsx` / `rule.css` | 石原 / まっく |

---

## 8. 音量・SE 設定の持ち方

設定画面とポーズモーダルで同じ値を使うため、React Context で共有する。

```ts
// src/settings/useSettings.ts (担当: 石原)

export type Settings = {
  /** 音量。0 (無音) 〜 1 (最大)。BGM と SE の両方にかける */
  volume: number
  /** false のとき SE を鳴らさない */
  isSeOn: boolean
}

export const useSettings: () => {
  settings: Settings
  setVolume: (volume: number) => void
  setIsSeOn: (isSeOn: boolean) => void
}

// src/settings/settings.tsx (担当: 石原)
/** App 全体を包む。初期値は { volume: 0.5, isSeOn: true } */
export const SettingsProvider: (props: { children: React.ReactNode }) => React.JSX.Element
```

- 各ファイルの雛形は [`task_split.md`](task_split.md) §7
- **保存しない**。リロードすると初期値に戻る (localStorage はベストスコアのみ、[`spec.md`](spec.md) §6)
- 音を鳴らす側は `useSettings()` の値を読んで音量と SE のオン・オフを決める
- 画面の部品 (音量スライダー・SE の切り替え・ルールボタン) は `UIs/settingPanel` にまとめ、設定画面とポーズモーダルの両方から使う
- `main.tsx` で App を包む。`HeadInputProvider` は遠藤、`SettingsProvider` は石原が、こと に予告して入れる

---

## 9. 設計判断ログ

| 日付 | 判断 | 理由 |
|---|---|---|
| 2026-12-14 | 画像認識は MediaPipe の Face Landmarker、部位は頭 | Google のライブラリを使うと決めた。頭の上下でネットを動かし、首振り・うなずきも同じ顔の検出から出せる |
| 2026-12-14 | ネットの高さは state にせず `getNetHeight()` で読む | 毎フレーム変わる値を state にすると、画面全体が毎フレーム描き直される |
| 2026-12-14 | 動いた割合は「1回の動き」ごとに出す | ばれそうゲージの「20% までは溜まらない」を、小さな動き1回ごとに当てはめられる |
| 2026-12-14 | キーボード入力も `HeadInput` と同じ形で出す | 画像認識ができる前からゲームを作り進め、あとで入れ替えられるように |
| 2026-12-14 | クラス名の頭に画面名・部品名を付ける | CSS が全画面で1つにまとまり、同じ名前がぶつかるため |
| 2026-12-14 | 音量・SE は Context で共有し、保存しない | 設定画面とポーズで同じ値を使う。保存はベストスコアのみと決めている |
| 2026-12-14 | 画面比率は 4:3 の横長 | 企画書の「3：4」は書き方が逆だった |
| 2026-12-17 | ゲーム画面 → リザルトの結果は router の state で渡す | リロードで消えてよい一時的な値で、Context を足すほどではない |
