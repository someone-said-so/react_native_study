/**
 * アーキテクチャのガードレールが効いていることを確かめる。
 * eslint.config.js や eslint-rules/ を緩めると、ここが失敗する。
 *
 * ESLint の設定は Jest 上で読み込めないので、node のテストランナーで実行する(npm run test:architecture)。
 */
const assert = require('node:assert/strict')
const { describe, it } = require('node:test')

const { ESLint } = require('eslint')

const GUARDS = ['local/architecture', 'no-restricted-globals', 'no-restricted-properties']

const eslint = new ESLint()

/** ファイルは作らず、そのパスにあるものとして検査する */
async function violations(filePath, code) {
  const [result] = await eslint.lintText(`${code}\n`, { filePath })
  return result.messages.filter((message) => message.fatal || GUARDS.includes(message.ruleId))
}

const load = (specifier) => `import '${specifier}'`

const REJECTED = [
  // 依存の向き
  ['src/domain/probe.ts', load('@/usecase/user/registerUserUseCase')],
  ['src/domain/probe.ts', load('@/infrastructure/http/httpClient')],
  ['src/domain/probe.ts', load('../infrastructure/http/httpClient')],
  ['src/domain/probe.ts', load('@/domain/../infrastructure/http/httpClient')],
  ['src/domain/probe.ts', load('@/hooks/use-theme')],
  ['src/usecase/probe.ts', load('@/infrastructure/http/httpClient')],
  ['src/usecase/probe.ts', load('@/presentation/stores/snackbarStore')],
  ['src/usecase/probe.ts', load('@/app/_layout')],
  ['src/infrastructure/probe.ts', load('@/usecase/user/registerUserUseCase')],
  ['src/infrastructure/probe.ts', load('@/presentation/stores/snackbarStore')],
  ['src/infrastructure/probe.ts', load('@/di/registerUser')],
  ['src/presentation/probe.ts', load('@/infrastructure/http/httpClient')],
  ['src/presentation/probe.ts', load('@/di/composition/container')],
  ['src/presentation/probe.ts', load('@/app/_layout')],
  ['src/app/probe.tsx', load('@/infrastructure/http/httpClient')],
  ['src/app/probe.tsx', load('@/di/composition/container')],
  ['src/app/(tabs)/_layout.tsx', load('@/di/composition/container')],
  ['src/app/_layout.tsx', load('@/infrastructure/http/httpClient')],
  ['src/di/probe.ts', load('@/di/composition/container')],
  ['src/hooks/probe.ts', load('@/presentation/stores/snackbarStore')],
  ['src/di/composition/probe.ts', load('@/app/_layout')],
  // テストなど、src の外のコード
  ['src/presentation/probe.ts', load('../../__tests__/unit/support/fakes')],
  // 層が定義されていないフォルダ
  ['src/utils/probe.ts', 'export const value = 1'],
  ['src/presentation/probe.ts', load('@/utils/probe')],
  // 生成物の置き場所でも、依存の向きは守る
  ['src/domain/generated/probe.ts', load('@/infrastructure/http/httpClient')],
  ['src/presentation/generated/probe.ts', load('@/infrastructure/http/httpClient')],
  // 抜け道になる書き方
  ['src/presentation/probe.ts', "export * from '@/infrastructure/http/httpClient'"],
  [
    'src/presentation/probe.ts',
    "export type { HttpClient } from '@/infrastructure/http/httpClient'",
  ],
  [
    'src/presentation/probe.ts',
    "export const f = () => import('@/infrastructure/http/httpClient')",
  ],
  [
    'src/presentation/probe.ts',
    "export const f = () => require('@/infrastructure/http/httpClient')",
  ],
  [
    'src/presentation/probe.ts',
    "export type T = import('@/infrastructure/http/httpClient').HttpClient",
  ],
  ['src/presentation/probe.ts', 'export const f = (name: string) => import(name)'],
  ['src/presentation/probe.ts', 'export const load = require'],
  [
    'src/presentation/probe.ts',
    "// eslint-disable-next-line\nimport '@/infrastructure/http/httpClient'",
  ],
  ['src/presentation/probe.ts', "/* eslint-disable */\nimport '@/infrastructure/http/httpClient'"],
  [
    'src/presentation/probe.ts',
    "export const f = () => module.require('@/infrastructure/http/httpClient')",
  ],
  // 外部ライブラリ
  ['src/domain/probe.ts', load('zod')],
  ['src/domain/probe.ts', load('lodash')],
  ['src/usecase/probe.ts', load('react')],
  ['src/presentation/probe.ts', load('expo-sqlite')],
  ['src/app/probe.tsx', load('expo-sqlite/kv-store')],
  // 型だけを許す依存
  [
    'src/presentation/probe.ts',
    "export { createRegisterUserUseCase } from '@/usecase/user/registerUserUseCase'",
  ],
  ['src/di/probe.ts', "export * from '@/domain/errors'"],
  // 書き込みできる port
  [
    'src/presentation/probe.ts',
    "export type { PokeBallRepository } from '@/domain/pokeball/pokeBallRepository'",
  ],
  ['src/app/probe.tsx', "export type * from '@/domain/pokeball/pokeBallRepository'"],
  // グローバル経由の依存
  ['src/presentation/probe.ts', "export const f = () => fetch('https://example.com')"],
  ['src/app/probe.tsx', "export const f = () => globalThis.fetch('https://example.com')"],
  ['src/domain/probe.ts', 'export const now = () => new Date()'],
  ['src/usecase/probe.ts', 'export const random = () => Math.random()'],
]

const ACCEPTED = [
  ['src/domain/probe.ts', load('./errors')],
  ['src/usecase/probe.ts', load('@/domain/errors')],
  ['src/infrastructure/probe.ts', load('expo-sqlite')],
  ['src/infrastructure/probe.ts', "export const f = () => fetch('https://example.com')"],
  ['src/presentation/probe.ts', load('@/di/registerUser')],
  [
    'src/presentation/probe.ts',
    "export type { RegisterUser } from '@/usecase/user/registerUserUseCase'",
  ],
  [
    'src/presentation/probe.ts',
    "export type { PokeBallReader } from '@/domain/pokeball/pokeBallRepository'",
  ],
  ['src/app/_layout.tsx', load('@/di/composition/container')],
  ['src/di/composition/probe.ts', load('@/infrastructure/http/httpClient')],
]

describe('アーキテクチャのガードレール', () => {
  for (const [filePath, code] of REJECTED) {
    it(`止める: ${filePath}: ${code}`, async () => {
      assert.notEqual((await violations(filePath, code)).length, 0)
    })
  }

  for (const [filePath, code] of ACCEPTED) {
    it(`通す: ${filePath}: ${code}`, async () => {
      assert.deepEqual(await violations(filePath, code), [])
    })
  }
})
