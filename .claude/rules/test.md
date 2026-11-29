---
paths:
  - "__tests__/**/*"
  - "src/domain/**/*"
  - "src/usecase/**/*"
  - "src/infrastructure/**/*"
  - "src/presentation/queries/**/*"
  - "src/app/**/*"
  - "src/presentation/components/**/*"
  - "stories/**/*"
  - "vrt/**/*"
  - ".storybook/**/*"
  - "playwright.config.ts"
  - "scripts/vrt.sh"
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
| 画面の見た目(レイアウトの差分) | VRT(下の節) |
| SQLite、端末固有の見た目 | Jest では動かさず、端末で確認する |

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

## Visual Regression Test(VRT)

Storybook(react-native-web)で画面を描画し、Playwright で撮影して golden と比べる。確かめるのは web で描いたレイアウトの差分で、Android の実際の見た目(ヘッダー、タブ、フォント、文字の折り返し)は保証しない。

### コマンド(Docker を起動しておく)

```bash
npm run vrt                          # 比較
npm run vrt:update                   # golden の作成と更新
npm run vrt:update -- -g settings    # テスト名で絞って更新
npm run storybook                    # ブラウザで story を確認(Docker は不要)
```

- 撮影は手元も CI も `scripts/vrt.sh` が使う Playwright の Docker イメージ(linux/amd64)で行う。`npx playwright test` を直接実行しない。
- CI(`.github/workflows/ci.yml` の `vrt` ジョブ)は golden を作らず、ない場合は失敗する。

### 配置

ルートの階層(`npx expo-router-sitemap` の URL)に合わせる。`(tabs)` などのグループ名は含めない。`/` は `stories/` と `vrt/` の直下。

| ファイル | 内容 |
|---|---|
| `stories/<ルート>/stories.tsx` | story。`title` はルート名(例: `settings`) |
| `vrt/<ルート>/golden-{light,dark}.png` | 基準画像。コミットする |
| `vrt/<ルート>/__{light,dark}.png` | 比較のたびに撮る画像。コミットしない |

`Default` 以外の story は、`golden-<story名>-dark.png` のようにファイル名に story 名が入る。

### golden の更新

- 意図した見た目の変更のときだけ更新する。失敗を消すために更新しない。
- 画像を目で見て、正しいことを確認してからコミットする(自動比較が保証するのは「前と同じ」ことだけ)。差分は `npx playwright show-report` で確認する。
- `@playwright/test` の版を上げると Docker イメージも変わる。`npm run vrt` で確認し、必要なら撮り直す。
- 合格の基準は、違うピクセルが 0.1% 以下(`playwright.config.ts` の `maxDiffPixelRatio`)。緩めて通さない(1% では余白の変更を見逃した)。

### story を書くとき

- 画面と、画面が間接的に import するものは、web で描画できる必要がある。
  - データや端末の機能は、`DependenciesProvider` などで偽物を渡す。`src/di/composition/container.ts` を import しない(`expo-sqlite` が web のビルドに失敗する)。
  - 実行環境が要る API は `.storybook/main.ts` の alias で差し替える。`expo-router` の代替は `.storybook/mocks/expo-router.tsx` で、使う API が増えたら足す。
- データは固定する。ネットワークの画像やフォント、現在時刻、乱数に依存させない。
