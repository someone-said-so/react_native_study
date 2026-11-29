import type { TogglePokeBall } from '@/usecase/pokeball/togglePokeBallUseCase';

import { createDependency } from './createDependency';

export const [TogglePokeBallProvider, useTogglePokeBall] = createDependency<TogglePokeBall>('TogglePokeBall');
