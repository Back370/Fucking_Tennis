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
| 画像認識 | 未定 | 担当: 遠藤 |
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
    ├── main.tsx                   ← エントリ (BrowserRouter で App を包む)
    ├── App.tsx                    ← ルーティング定義
    ├── App.css / index.css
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
            └── rule/              ← ルールモーダル (設定画面 / ポーズ)
```

**規約**
- 画面・部品は `<name>/<name>.tsx` と `<name>/<name>.css` の組で置く
- 動きは `.tsx`、見た目は `.css` に分ける。`.tsx` に `style={...}` で見た目を直書きしない (動きで変わる値を除く。例: ばれそうゲージの高さ)
- 選択中・押下中などの状態は `className` の付け外しで表す (例: `activeBtn`)
- コンポーネントは名前付き export (`export const Title = () => ...`)
- 画像認識の処理は画面から切り離して置く (置き場所は未定。例: `src/recognition/`)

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
| 未定 | `Result` | リザルト | **未登録** (コンポーネントのみ) |

`/game` → リザルトへ移るとき、勝敗・スコアを渡す方法 (URL / state / Context) は未定。

---

## 4. 状態の持ち方

| 状態 | 持ち場所 (案) | 備考 |
|---|---|---|
| 試合形式 (シングルス / ダブルス) | `GameMenue` の state → ゲーム画面へ渡す | 現状は `GameMenue` 内の `useState` のみ |
| 何試合目か | 画面をまたいで保持が必要 | 未定 |
| ポーズモーダルの開閉 | `Game` の state | `isPauseModal` |
| ルールモーダルの開閉 | `Setting` の state | `isRuleModal` |
| 音量 / SE オン・オフ | 画面をまたいで保持が必要 | 設定画面とポーズで共有する |
| ベストスコア | localStorage | |

---

## 5. 画面比率

- 企画書では「3：4」
- ルートの `.field` (`src/App.css`, 担当: まっく) で比率を固定している。現状は `aspect-ratio: 4/3` (横4:縦3 の横長)
- **要確認**: 企画書の「3：4」が縦長 (横3:縦4) を指すなら、`aspect-ratio: 3/4` に直す

---

## 6. 設計判断ログ (今後追記)

| 日付 | 判断 | 理由 |
|---|---|---|
| | | |
