---
paths:
  - "__tests__/**/*"
  - "src/domain/**/*"
  - "src/usecase/**/*"
  - "src/infrastructure/**/*"
  - "src/presentation/queries/**/*"
---

# テスト

## 配置と実行

- テストは `__tests__/<層>/` に置き、ファイル名は `<対象>-test.ts(x)` にする。`src/app/` には置かない(ルートとして登録される)。
- 偽物と fixture は `__tests__/support/` に置く(Jest の対象から除外済み)。
- 実行は `npx jest`。jest-expo を使い、`@/` は `package.json` の `moduleNameMapper` で解決する。

## 層ごとの方針

| 対象 | 方法 |
|---|---|
| domain、usecase | 偽の port(`createInMemoryPokeBallRepository` など)を引数で渡す。React は使わない |
| infrastructure | 偽の `HttpClient` や `fetch` を渡す。応答の変換、検証の失敗、エラーの包み方を確かめる |
| query と mutation のフック | `renderHook` に、使う依存の Provider だけを包んだ wrapper を渡す |
| SQLite、画面の見た目 | Jest では動かさず、端末で確認する |

- `jest.mock` でモジュールを差し替えず、DI で偽物を渡す。`jest.fn()` は呼び出しの確認に使う。
- 時刻や UUID のように実行ごとに変わる値は、port の偽物で固定する。

## フックのテスト

- テストごとに新しい `QueryClient` と store を作る。`defaultOptions` は `queries: { retry: false, gcTime: Infinity }`、`mutations: { gcTime: Infinity }`。
- `@testing-library/react-native` 14 の `renderHook` は Promise を返すので `await` する。
- `onlineManager` を変えたら `afterEach` で戻す。

## 何を書くか

- 業務ルール(上限、重複、冪等性)は境界値を含めて書く。
- 並行実行で壊れる処理(上限チェック、登録)は、同時に呼ぶテストを書く。
- 失敗時に「何が残り、何が通知されるか」を書く。成功する経路だけで終わらせない。
- 新しい usecase と query の振る舞いを追加したら、テストも追加する。
