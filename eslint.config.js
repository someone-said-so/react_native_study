// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config')
const expoConfig = require('eslint-config-expo/flat')
const eslintPluginPrettierRecommended = require('eslint-plugin-prettier/recommended')

const architecture = require('./eslint-rules/architecture')

const SOURCE = '{js,jsx,mjs,cjs,ts,tsx,mts,cts}'

/** 指定した層で、グローバル経由の依存を禁止する */
const restrictGlobals = (files, names, message) => ({
  files,
  rules: { 'no-restricted-globals': ['error', ...names.map((name) => ({ name, message }))] },
})

const NETWORK = ['fetch', 'XMLHttpRequest', 'WebSocket', 'globalThis', 'window', 'global']

module.exports = defineConfig([
  expoConfig,
  // 書式の違いも lint のエラーにする。書式の設定は .prettierrc.json
  eslintPluginPrettierRecommended,
  {
    ignores: [
      'dist/*',
      'storybook-static/*',
      'playwright-report/*',
      'test-results/*',
      'coverage/*',
    ],
  },
  // 生成物は書式を問わない。アーキテクチャのルールは外さない
  { files: [`src/**/generated/**/*.${SOURCE}`], rules: { 'prettier/prettier': 'off' } },

  // ここから下はアーキテクチャのガードレール。__tests__/lint/ が効いていることを確かめる
  {
    files: [`src/**/*.${SOURCE}`],
    // eslint-disable などのコメントでは外せないようにする
    linterOptions: { noInlineConfig: true },
    plugins: { local: { rules: { architecture } } },
    // 依存の向き: app → presentation → usecase → domain ← infrastructure
    rules: { 'local/architecture': 'error' },
  },
  restrictGlobals(
    [`src/{app,presentation,di,hooks,constants}/**/*.${SOURCE}`],
    NETWORK,
    '通信は infrastructure に置き、port を通して使う。',
  ),
  // composition は組み立て役なので、グローバルの制限から外す
  { files: [`src/di/composition/**/*.${SOURCE}`], rules: { 'no-restricted-globals': 'off' } },
  restrictGlobals(
    [`src/{domain,usecase}/**/*.${SOURCE}`],
    [...NETWORK, 'console', 'crypto', 'Date', 'setTimeout', 'setInterval'],
    '実行環境に依存する処理は port を通す。',
  ),
  {
    files: [`src/{domain,usecase}/**/*.${SOURCE}`],
    rules: {
      'no-restricted-properties': [
        'error',
        { object: 'Math', property: 'random', message: '乱数は port を通す。' },
      ],
    },
  },
])
