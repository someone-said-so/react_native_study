# 既知の問題

直していない問題と、直すまでの注意点。直したら、その項目をこのファイルから削除する(経緯は git の履歴に残る)。

## 捕獲の上限(3匹)が、画面側の mutation の scope に依存している

- **状態:** 未対応(2026-11-29 時点)
- **問題:** `togglePokeBall` は「捕獲数を確認してから保存」するため、同時に呼ぶと4匹以上保存できる。今は `src/presentation/queries/pokeBallQueries.ts` の捕獲と解放の mutation が同じ `scope: { id: 'pokeBall' }` を使い、直列に実行することで防いでいる。業務ルールの成立条件が presentation 層に漏れている。
- **直すまでの注意:** 捕獲・解放の mutation から `scope` を外さない。usecase を mutation 以外の経路から呼ばない。
- **直し方:** 直列化を `src/usecase/pokeball/` に移す。捕獲と解放が同じ待ち行列を共有するよう、2つの usecase を1つのファクトリーで作る。同時に呼んでも3匹を超えないことを usecase のテストで確かめる。
