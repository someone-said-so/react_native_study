import type { ReactNode } from 'react';

import { BatteryReaderProvider } from '@/di/batteryReader';
import { PokeBallReaderProvider } from '@/di/pokeBallReader';
import { PokemonRepositoryProvider } from '@/di/pokemonRepository';
import { RegisterUserProvider } from '@/di/registerUser';
import { ReleasePokemonProvider } from '@/di/releasePokemon';
import { TogglePokeBallProvider } from '@/di/togglePokeBall';

import type { Container } from './types';

/** 組み立てた実装を、依存ごとの受け口に渡す */
export function DependenciesProvider({
  container,
  children,
}: {
  container: Container;
  children: ReactNode;
}) {
  return (
    <PokemonRepositoryProvider value={container.pokemonRepository}>
      <PokeBallReaderProvider value={container.pokeBallReader}>
        <TogglePokeBallProvider value={container.togglePokeBall}>
          <ReleasePokemonProvider value={container.releasePokemon}>
            <RegisterUserProvider value={container.registerUser}>
              <BatteryReaderProvider value={container.batteryReader}>{children}</BatteryReaderProvider>
            </RegisterUserProvider>
          </ReleasePokemonProvider>
        </TogglePokeBallProvider>
      </PokeBallReaderProvider>
    </PokemonRepositoryProvider>
  );
}
