---
paths:
  - "src/**/*.{ts,tsx}"
  - "__tests__/**/*"
  - "eslint.config.js"
  - "eslint-rules/**/*"
  - "scripts/coverage*.js"
  - "package.json"
---

# Guardrail: 方向から外れたときの戻し方

進むべき方向から外れたときに元に戻す。進む方向は `harness.md` に従う。

## 自動で働くガードレール

**このプロジェクトは、設計(レイヤーの依存の向き)を lint で守らせるガードレールを置いている。** 違反は lint のエラーになり、CI の `check` ジョブが失敗する。

| 守るもの | 仕組み | 確かめるコマンド | 外れたとき |
|---|---|---|---|
| 依存の向き、層ごとに使えるライブラリと実行環境の機能、書き込みの port | `eslint-rules/architecture.js` と `eslint.config.js` | `npx expo lint` | エラー |
| 上のルールが緩められていないこと | `__tests__/lint/architecture-test.js` | `npm run test:architecture` | エラー |
| 書式 | Prettier | `npm run format:check` | エラー |
| カバレッジの低下 | `scripts/coverage.js`(Claude Code の hook と CI) | `npm run coverage:diff` | 警告のみ |

- `src/` では、`eslint-disable` などのコメントでルールを外せない。
- 守れる範囲と、lint で確かめられない SOLID の原則は、`layered-architecture.md` の「ガードレール(lint)」を参照する。
- ルールとテストを一緒に書き換えると通ってしまうので、これらの変更はレビューで確かめる。

以降は、作業の途中と終わりに、当てはまる兆候がないかを確かめて戻す。

## アーキテクチャ

| 外れた兆候 | 戻し方 |
|---|---|
| `local/architecture` のエラーが出た | 依存の向きを直す。必要な処理は port にして、実装を infrastructure に置き、di で渡す |
| 「どの層にも属さない」エラーが出た | 既存の層に置く。新しい層が必要なら、先に表、`POLICIES`、テストを足す |
| ルール、許可の一覧、`eslint.config.js` を緩めて通した | 緩めた変更を戻して、コードの依存を直す |
| `npm run test:architecture` が失敗した | テストを消さず、ルールを元に戻す |
| 業務ルールや書き込みの手順を、画面や mutation に書いた(lint では止まらない) | ルールは domain、手順は usecase に移す |
| 同じデータの正が2か所以上になった。例: TanStack Query と Zustand や `useState`、ルートの引数に渡した実体とキャッシュ、端末の保存とメモリ(lint では止まらない) | 持ち主を1つに決め、ほかは参照(ID、`queryOptions`)に置き換える |
| `useEffect` などで、状態を別の場所へコピーして同期している(lint では止まらない) | 同期の処理を消し、持ち主から直接読む |
| ほかの状態から計算できる値を保存している(lint では止まらない) | 保存をやめ、描画時に計算する |
| 書き込み後に、関係する query を読み直していない(lint では止まらない) | mutation の `onSettled` で invalidate し、その Promise を return する |

## テストとカバレッジ

| 外れた兆候 | 戻し方 |
|---|---|
| 数値を上げるために、`jest.collectCoverageFrom` から外した | 対象に戻す。外すのは、実装を組み立てるファイルと、端末の機能に直接依存する画面側のファイルだけ |
| 手で書いたコードを `generated/` に置いた | 本来の場所に移す。`generated/` には、コマンドで生成し直せるファイルだけを置く |
| `jest.collectCoverageFrom` で、層やフォルダを丸ごと外した | フォルダ単位の除外を消す。外す必要があるファイルは、1つずつ指定する |
| 計測対象から外すファイルに、テストできる処理が混ざった | 処理を別のファイルに分けて、対象に残す |
| `expect` がない、または描画しただけのテストで数値が上がった | 結果を確かめる `expect` を足す。足せないテストは消す |
| 開いていない画面の行が実行されているので、確認済みと扱った | その画面を開き、表示と操作を `expect` で確かめる |
| 余白、色、レイアウトを Jest で確かめ始めた | VRT に移す |
| 数値のためだけに、tsx を分割した | 表示を切り替えるだけの短い条件は、画面に戻す |
| tsx の `??` やスタイルの分岐まで 100% を狙っている | やめて、画面の状態(`harness.md` の一覧)の確かめ漏れを探す |
| `jest.mock` でモジュールを差し替えた | DI で偽の port を渡す |
| `onlineManager` を変えたまま、次のテストに進んでいる | `afterEach` で戻す |
| 計測対象が違う数値どうしを比べた | 同じ対象で測り直す(`npm run coverage:diff`) |
| 低下の警告が出た | 下がったファイルを確かめて、テストを足す。基準(2ポイント)を緩めたり、対象から外したりして消さない |
