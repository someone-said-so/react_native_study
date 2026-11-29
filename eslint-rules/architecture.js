/**
 * レイヤーの依存を検査するローカルルール。
 *
 * 禁止する相手を並べるのではなく、許可した相手だけを通す。表にないフォルダやライブラリが
 * 増えたときに、黙って通らないようにするため。
 * 規則の説明は `.claude/rules/layered-architecture.md`。
 */
const path = require('node:path')

const ROOT = path.resolve(__dirname, '..')

/** 実装の詳細なので、infrastructure(と組み立て)だけが使うライブラリ */
const INFRASTRUCTURE_PACKAGES = ['expo-sqlite', 'expo-crypto', 'zod']

/**
 * layers: import してよい層。typeOnly: 型だけ import してよい層。
 * packages: 'none' は外部ライブラリを使えない。'ui' は INFRASTRUCTURE_PACKAGES 以外。'any' はすべて。
 */
const POLICIES = {
  domain: { layers: ['domain'], packages: 'none' },
  usecase: { layers: ['usecase', 'domain'], packages: 'none' },
  infrastructure: { layers: ['infrastructure', 'domain'], packages: 'any' },
  // 依存の受け口
  di: { layers: ['di'], typeOnly: ['domain', 'usecase'], packages: 'ui' },
  composition: {
    layers: ['composition', 'di', 'domain', 'usecase', 'infrastructure'],
    packages: 'any',
  },
  presentation: {
    layers: ['presentation', 'di', 'domain', 'shared', 'assets'],
    typeOnly: ['usecase'],
    packages: 'ui',
  },
  app: {
    layers: ['presentation', 'di', 'domain', 'shared', 'assets'],
    typeOnly: ['usecase'],
    packages: 'ui',
  },
  // 層に依存しない見た目の共通部分(constants、hooks)
  shared: { layers: ['shared', 'assets'], packages: 'ui' },
}

/** 組み立てを使ってよいのは、ルートの layout だけ */
const ROOT_LAYOUT = 'src/app/_layout.tsx'

/** 書き込みができる port。画面側は読み取り用の port と usecase を使う */
const WRITE_PORTS = { 'domain/pokeball/pokeBallRepository': ['PokeBallRepository'] }
const READ_ONLY_LAYERS = ['app', 'presentation', 'di', 'shared']

const toPosix = (file) => file.split(path.sep).join('/')

/** プロジェクトのルートからの相対パスが、どの層かを返す。どれでもなければ null */
function layerOf(file) {
  const [top, first, second] = file.split('/')
  if (top === 'assets') return 'assets'
  if (top !== 'src' || !first) return null
  if (first === 'di') return second?.split('.')[0] === 'composition' ? 'composition' : 'di'
  if (first === 'constants' || first === 'hooks' || first === 'global.css') return 'shared'
  return Object.hasOwn(POLICIES, first) && first !== 'composition' && first !== 'shared'
    ? first
    : null
}

/** import の指定を、プロジェクト内のパスにする。外部ライブラリは null */
function resolveLocal(specifier, file) {
  if (specifier.startsWith('@/assets/')) return path.posix.normalize(specifier.slice(2))
  if (specifier.startsWith('@/')) return path.posix.normalize(`src/${specifier.slice(2)}`)
  if (specifier.startsWith('.')) return path.posix.join(path.posix.dirname(file), specifier)
  if (specifier.startsWith('/')) return toPosix(path.relative(ROOT, specifier))
  return null
}

const isTypeOnly = (node) => {
  if (node.type === 'TSImportType') return true
  if (node.importKind === 'type' || node.exportKind === 'type') return true
  const specifiers = node.specifiers ?? []
  return (
    specifiers.length > 0 &&
    specifiers.every((s) => s.importKind === 'type' || s.exportKind === 'type')
  )
}

/** 名前を指定していない読み込み(`*`、動的 import など)は、すべて使えるものとして扱う */
const importedNames = (node) => {
  if (node.type !== 'ImportDeclaration' && node.type !== 'ExportNamedDeclaration') return null
  if (node.specifiers.some((s) => s.type === 'ImportNamespaceSpecifier')) return null
  return node.specifiers.map((s) => {
    const name = s.imported ?? s.local
    return name?.name ?? name?.value
  })
}

module.exports = {
  meta: {
    type: 'problem',
    schema: [],
    messages: {
      unknownLayer:
        'どの層にも属さないファイルです。eslint-rules/architecture.js に層を定義してください。',
      layer: '{{from}} は {{to}} に依存できません: {{specifier}}',
      typeOnly: '{{from}} は {{to}} の型だけを import できます(import type): {{specifier}}',
      package:
        '{{from}} は外部ライブラリを使えません。port の向こう側に置いてください: {{specifier}}',
      infrastructurePackage:
        '{{specifier}} は infrastructure だけが使います。port を通してください。',
      writePort: '{{from}} は書き込みできる port を使えません。usecase を通してください: {{name}}',
      dynamic: '依存を検査できないので、import と require の指定は文字列で直接書いてください。',
    },
  },

  create(context) {
    const file = toPosix(path.relative(ROOT, context.filename))
    const from = layerOf(file)
    if (!from) {
      return { Program: (node) => context.report({ node, messageId: 'unknownLayer' }) }
    }
    const policy = POLICIES[from]

    function check(node, source) {
      if (source?.type !== 'Literal' || typeof source.value !== 'string') {
        context.report({ node, messageId: 'dynamic' })
        return
      }
      const specifier = source.value
      const report = (messageId, data) =>
        context.report({ node: source, messageId, data: { from, specifier, ...data } })

      const local = resolveLocal(specifier, file)
      if (local === null) {
        if (policy.packages === 'none') report('package')
        else if (
          policy.packages === 'ui' &&
          INFRASTRUCTURE_PACKAGES.some((n) => specifier === n || specifier.startsWith(`${n}/`))
        ) {
          report('infrastructurePackage')
        }
        return
      }

      const to = layerOf(local)
      const allowed = policy.layers.includes(to) || (file === ROOT_LAYOUT && to === 'composition')
      if (!allowed) {
        if (!policy.typeOnly?.includes(to)) report('layer', { to: to ?? local })
        else if (!isTypeOnly(node)) report('typeOnly', { to })
      }

      const module = local.replace(/^src\//, '').replace(/\.tsx?$/, '')
      if (READ_ONLY_LAYERS.includes(from) && Object.hasOwn(WRITE_PORTS, module)) {
        const names = importedNames(node)
        const used = WRITE_PORTS[module].filter((name) => !names || names.includes(name))
        for (const name of used) report('writePort', { name })
      }
    }

    return {
      ImportDeclaration: (node) => check(node, node.source),
      ExportAllDeclaration: (node) => check(node, node.source),
      ExportNamedDeclaration: (node) => {
        if (node.source) check(node, node.source)
      },
      ImportExpression: (node) => check(node, node.source),
      TSImportType: (node) => check(node, node.source ?? node.argument?.literal ?? node.argument),
      TSExternalModuleReference: (node) => check(node, node.expression),
      // require は直接呼ぶ形だけを認める。別名に入れると、依存を検査できない
      Identifier: (node) => {
        if (node.name !== 'require') return
        const { parent } = node
        if (parent.type === 'CallExpression' && parent.callee === node) {
          check(parent, parent.arguments[0])
        } else if (!(parent.type === 'Property' && parent.key === node)) {
          const isOtherProperty =
            parent.type === 'MemberExpression' &&
            parent.property === node &&
            parent.object.name !== 'module'
          if (!isOtherProperty) context.report({ node, messageId: 'dynamic' })
        }
      },
    }
  },
}
