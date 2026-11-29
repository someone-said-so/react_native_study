// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

/** レイヤーの依存の向きを強制する: app → presentation → usecase → domain ← infrastructure */
const restrict = (files, group, message) => ({
  files,
  rules: { 'no-restricted-imports': ['error', { patterns: [{ group, message }] }] },
});

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', 'storybook-static/*', 'playwright-report/*', 'test-results/*'],
  },
  restrict(
    ['src/domain/**'],
    [
      'react',
      'react-native*',
      'expo*',
      '@tanstack/*',
      'zustand*',
      'zod',
      '**/infrastructure/**',
      '**/specs/**',
      '**/di/**',
      '**/presentation/**',
      '**/usecase/**',
    ],
    'domain は純粋な TypeScript にする(ライブラリや他の層に依存しない)。',
  ),
  restrict(
    ['src/usecase/**'],
    [
      'react',
      'react-native*',
      'expo*',
      '@tanstack/*',
      'zustand*',
      'zod',
      '**/infrastructure/**',
      '**/specs/**',
      '**/di/**',
      '**/presentation/**',
    ],
    'usecase は domain にだけ依存し、ライブラリは port の向こう側に置く。',
  ),
  restrict(
    ['src/hooks/**'],
    ['**/infrastructure/**', '**/specs/**', '**/di/composition/**'],
    '実装の組み立ては di/composition に閉じ込める。',
  ),
  restrict(
    ['src/app/**'],
    ['**/infrastructure/**', '**/specs/**', '**/di/composition/**'],
    '画面は実装を知らない。di の依存フックから受け取る。',
  ),
  // ルートの _layout だけが、実装を組み立てて渡す
  restrict(
    ['src/app/_layout.tsx'],
    ['**/infrastructure/**', '**/specs/**'],
    '組み立ては di/composition を通して行う。',
  ),
  restrict(
    ['src/di/*.{ts,tsx}'],
    ['**/infrastructure/**', '**/specs/**', '**/composition/**', '**/presentation/**'],
    '依存の受け口は domain の型だけに依存する。',
  ),
  restrict(
    ['src/infrastructure/**'],
    ['**/di/**', '**/presentation/**'],
    'infrastructure は domain にだけ依存する。',
  ),
  restrict(
    ['src/presentation/**'],
    ['**/infrastructure/**', '**/specs/**', '**/di/composition/**'],
    'presentation は実装を知らない。di の依存フックから受け取る。',
  ),
]);
