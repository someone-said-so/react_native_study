import { consoleAnalytics } from '@/infrastructure/analytics/consoleAnalytics';
import { nativeBatteryReader } from '@/infrastructure/battery/nativeBatteryReader';
import { createFetchHttpClient } from '@/infrastructure/http/fetchHttpClient';
import { createDatabaseProvider } from '@/infrastructure/pokeball/database';
import { createSqlitePokeBallRepository } from '@/infrastructure/pokeball/sqlitePokeBallRepository';
import { createPokemonRepository } from '@/infrastructure/pokemon/pokemonRepositoryImpl';
import { expoUuidGenerator } from '@/infrastructure/user/expoUuidGenerator';
import { kvUserIdStore } from '@/infrastructure/user/kvUserIdStore';
import { createReleasePokemonUseCase } from '@/usecase/pokeball/releasePokemonUseCase';
import { createTogglePokeBallUseCase } from '@/usecase/pokeball/togglePokeBallUseCase';
import { createRegisterUserUseCase } from '@/usecase/user/registerUserUseCase';

import type { Container } from './types';

/** 実装を選んで組み立てる唯一の場所(Hilt の Module に相当) */
export function createContainer(): Container {
  const analytics = consoleAnalytics;
  const pokemonRepository = createPokemonRepository(createFetchHttpClient());
  const pokeBallRepository = createSqlitePokeBallRepository(createDatabaseProvider());

  const releasePokemon = createReleasePokemonUseCase(pokeBallRepository, analytics);

  return {
    pokemonRepository,
    pokeBallReader: pokeBallRepository,
    batteryReader: nativeBatteryReader,
    togglePokeBall: createTogglePokeBallUseCase(pokeBallRepository, analytics, releasePokemon),
    releasePokemon,
    registerUser: createRegisterUserUseCase(kvUserIdStore, expoUuidGenerator, analytics),
  };
}
