import type { ReleasePokemon } from '@/usecase/pokeball/releasePokemonUseCase';

import { createDependency } from './createDependency';

export const [ReleasePokemonProvider, useReleasePokemon] = createDependency<ReleasePokemon>('ReleasePokemon');
