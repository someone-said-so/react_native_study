import { pokeBallEvent, type Analytics } from '@/domain/analytics/analytics';
import { assertCanCapture, isCaptured } from '@/domain/pokeball/pokeBall';
import type { PokeBallRepository } from '@/domain/pokeball/pokeBallRepository';
import type { PokemonResource } from '@/domain/pokemon/pokemon';

import type { ReleasePokemon } from './releasePokemonUseCase';

export type ToggleResult = 'captured' | 'released';

/** 捕獲していなければ捕獲し、捕獲済みなら解放する */
export type TogglePokeBall = (pokemon: PokemonResource) => Promise<ToggleResult>;

/**
 * 「確認してから保存する」ため、呼び出し側は書き込みを直列に実行すること
 * (このアプリでは mutation の scope で保証する)。
 */
export function createTogglePokeBallUseCase(
  repository: PokeBallRepository,
  analytics: Analytics,
  release: ReleasePokemon,
): TogglePokeBall {
  return async (pokemon) => {
    const captured = await repository.getAll();
    if (isCaptured(captured, pokemon.name)) {
      await release(pokemon.name);
      return 'released';
    }
    assertCanCapture(captured);
    await repository.insert({ name: pokemon.name, url: pokemon.url });
    analytics.logEvent(pokeBallEvent(pokemon.name, true));
    return 'captured';
  };
}
