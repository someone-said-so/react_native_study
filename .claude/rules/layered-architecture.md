# レイヤードアーキテクチャと DI

## レイヤー

```
app → presentation → usecase → domain ← infrastructure
         ↓                        ↑
      di(受け口)─────────────────┘     di/composition(app/_layout.tsx だけが使う)
```

| ディレクトリ | 置くもの | import してよいもの |
|---|---|---|
| `src/domain/` | 型、業務ルール、port(interface)、エラー | domain のみ。React、Expo、ライブラリは不可 |
| `src/usecase/` | 状態を変える操作(command) | domain のみ。React、TanStack Query、Zustand は不可 |
| `src/infrastructure/` | port の実装(HTTP、SQLite、保存、UUID、Analytics、端末の情報) | domain と外部ライブラリ、`specs/` |
| `specs/` | Turbo Native Modules の定義(Codegen の入力)。Kotlin の実装は `android/app/src/main/java/` | `react-native` |
| `src/di/` 直下 | 依存ごとの受け口(Context とフック) | domain と usecase の型 |
| `src/di/composition/` | 実装を選んで組み立てる | すべて |
| `src/presentation/` | 共通部品、query と mutation のフック、store | domain、usecase の型、di の受け口 |
| `src/app/` | 画面とレイアウト | presentation、di の受け口。`infrastructure` と `di/composition` は不可(ルートの `_layout.tsx` だけ `di/composition` を使う) |

- 規則は `eslint.config.js` の `no-restricted-imports` で強制している。新しい層やフォルダを足したら、ルールも足す。
- 構成は package by layer。機能が増えて1つの変更で多くの層を行き来するようになったら、`features/<機能>/{domain,usecase,infrastructure,presentation}` に移す。

## port

- port は使う側の層に置き、使う側の言葉で名前を付ける(`PokeBallRepository.insert(pokemon)`。`SqliteClient.run(sql)` にしない)。`ports/` というフォルダは作らない。
- interface を作るのは差し替えたい境界だけ(通信、DB、保存、時刻や UUID、Analytics)。ただの計算関数には作らない。
- 読み取り側には書き込めない port を渡す(例: `PokeBallReader` は `getAll()` だけ。`PokeBallRepository` がそれを継承して書き込みを足す)。

## DI

- 実装はファクトリー関数の引数で受け取る(`createXxx(repository, analytics)`)。DI ライブラリやデコレーターは使わない。
- 組み立ては `src/di/composition/container.ts` の `createContainer()` だけで行い、`app/_layout.tsx` で一度だけ生成する。
- 画面とフックへは、依存ごとの受け口で渡す。`src/di/createDependency.ts` で作り、`DependenciesProvider.tsx` に Provider を足す。
  - Context に既定値を置かない(渡し忘れを本物で黙って動かさず、エラーにする)。
  - Container 全体を返すフック(`useContainer()` の類)は作らない。取り出せる範囲を1つの依存に限る。
  - これは Service Locator に近い形だと理解したうえで、範囲を狭く保つために採用している。
- 依存を足す手順: domain に port → infrastructure に実装 → `src/di/<name>.ts` に受け口 → `composition/` の `types.ts`、`container.ts`、`DependenciesProvider.tsx` に追加。

## query と command

- **query**(読み取り): `presentation/queries/` に `queryOptions` / `infiniteQueryOptions` を置き、依存は引数で受ける。画面は `useQuery` で購読する。読み取りを usecase に通さない。
- **command**(書き込み): 業務ルールは domain、手順は `src/usecase/<機能>/<動詞><対象>UseCase.ts`。mutation の `mutationFn` から呼ぶ。
  - mutation の `onSettled` で関係する query を invalidate し、その Promise を return する。
  - usecase は1つの関数型(`type TogglePokeBall = (pokemon) => Promise<...>`)として公開する。
  - 1つの query で済む読み取りに usecase を挟まない。

## 状態の持ち主

判断基準は「正がアプリのメモリの外にあるか」。API を使うかどうかではない。

| 状態 | 持ち主 |
|---|---|
| 外部が正のデータの写し(API、SQLite) | TanStack Query |
| アプリが持ち主で、画面をまたぐ状態(通知、未送信の操作の意図、セッション) | Zustand |
| 1画面で閉じる状態 | `useState` |
| ほかから計算できる値(「捕獲済みか」など) | 保存せず、描画時に計算 |

- `query.data` を `useEffect` などで store にコピーしない。同期層を作らない。
- Zustand が取得データを指すときは ID だけを持ち、実体はキャッシュから読む。
- Zustand は `create` のグローバル store ではなく、`createStore` + Context で作る(テストごとに新しい store を渡せる)。
- ローカル DB を読む query と mutation には `networkMode: 'always'` を付ける(既定の `'online'` ではオフラインで止まる)。
- 楽観的更新は、通信を待つ操作にだけ使う。まず mutation の `variables` で表示だけを変える方法を検討し、複数の画面で同じ値を出すときにキャッシュを書き換える。

## ルーティング(Expo Router)

- `src/app/` には画面と `_layout.tsx`(と `+not-found.tsx` などの特殊ファイル)だけを置く。`_Item.tsx`、`_components/`、`(comps)/`、`*.test.tsx`、`.ts` の補助ファイルも、すべてルートとして登録される。
- 画面はルートファイルに直接書く(`presentation/screens/` のような中継ファイルを作らない)。ルートを開けば何が表示されるか分かる状態を保つ。
- そのルートでしか使わない部品は、ファイルが300行を超えない限り同じルートファイル内に書く。
- 複数のルートで使う部品、共用の見込みがある部品、300行を超えて切り出す部品は `src/presentation/components/` に置く。
- タブごとに `Stack` を置いてヘッダーを出す。
