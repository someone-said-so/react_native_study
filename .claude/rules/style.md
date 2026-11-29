---
paths:
  - "src/**/*.{ts,tsx}"
  - "__tests__/**/*.{ts,tsx}"
---

# コードの書き方

## 全般

- TypeScript の `strict` を前提にする。`any` と型アサーション(`as`)で型エラーを黙らせない。
- コメントと UI の文言は日本語。コメントには「なぜそうするか」を書き、コードを読めば分かることは書かない。
- import の並びは「外部パッケージ」「`@/` のパス(パス順)」「相対パス」の3グループに分け、間を空行で区切る。層をまたぐ import は `@/` を使う。
- ファクトリー関数は `createXxx`、usecase は `createXxxUseCase` と `type Xxx`、infrastructure の実装は技術名を前に付ける(`createSqlitePokeBallRepository`、`kvUserIdStore`)。

## React

- React 19 の書き方を使う: `use(Context)`、`<Context value={...}>`。
- アプリで1つだけ作るもの(Container、QueryClient、store)は `useState(() => create...())` で一度だけ生成する。
- フックはトップレベルで呼ぶ。条件分岐やコールバックの中で呼ばない。
- Zustand は selector で必要な値だけを読む。複数の値をまとめて返すときは `useShallow`。
- 色と余白は `src/constants/theme.ts` の `Colors` と `Spacing`、文字は `ThemedText` / `ThemedView` を使う。

## TanStack Query

- query key と `queryFn` は `queryOptions` に1か所だけ定義し、画面と `queryClient` の操作で同じものを使う。
- `useQueries` の `combine` はコンポーネントの外に定義する(参照を固定する)。
- ローディング、エラー、オフライン(`fetchStatus === 'paused'`)、空の状態を画面ごとに扱う。

## データの変換とエラー

- API の応答は infrastructure で zod により検証し、domain の型に変換してから返す。API の型を domain や画面に出さない。
- API の仕様は、使うエンドポイントと項目だけを `openapi/` に書く。型は `npm run openapi:generate` で infrastructure の `generated/` に生成してコミットする。生成物は手で直さない。
- 生成した型は実行時に検証しないので、zod のスキーマも書き、両者の型が一致することを型チェックで確かめる(`pokemonDto.ts` の `DtoMatchesSpec`)。
- infrastructure の失敗は domain のエラー(`FetchError` など)に包み、元のエラーは `cause` に残す。
- SQL の値は必ずプレースホルダー(`?`)で渡す。文字列連結しない。
