import { pokeBallEvent, type Analytics } from '@/domain/analytics/analytics';
import { isCaptured } from '@/domain/pokeball/pokeBall';
import type { PokeBallRepository } from '@/domain/pokeball/pokeBallRepository';

/** 解放する。すでにいない場合は何もせず false を返す(連打しても再捕獲されない) */
export type ReleasePokemon = (name: string) => Promise<boolean>;

export function createReleasePokemonUseCase(
  repository: PokeBallRepository,
  analytics: Analytics,
): ReleasePokemon {
  return async (name) => {
    if (!isCaptured(await repository.getAll(), name)) return false;
    await repository.delete(name);
    analytics.logEvent(pokeBallEvent(name, false));
    return true;
  };
}
