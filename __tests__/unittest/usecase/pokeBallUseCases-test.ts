import { PokeBallFullError } from '@/domain/errors';
import { createReleasePokemonUseCase } from '@/usecase/pokeball/releasePokemonUseCase';
import { createTogglePokeBallUseCase } from '@/usecase/pokeball/togglePokeBallUseCase';

import { createFakeAnalytics, createInMemoryPokeBallRepository, pokemon } from '../support/fakes';

const setup = (ids: number[] = []) => {
  const repository = createInMemoryPokeBallRepository(ids.map(pokemon));
  const analytics = createFakeAnalytics();
  const release = createReleasePokemonUseCase(repository, analytics);
  const toggle = createTogglePokeBallUseCase(repository, analytics, release);
  return { repository, analytics, release, toggle };
};

describe('捕獲と解放の usecase', () => {
  it('捕獲してイベントを送る', async () => {
    const { toggle, repository, analytics } = setup();

    await expect(toggle(pokemon(1))).resolves.toBe('captured');

    await expect(repository.getAll()).resolves.toEqual([pokemon(1)]);
    expect(analytics.logEvent).toHaveBeenCalledWith({
      name: 'PokeBall',
      params: { name: 'pokemon-1', capturing: 1 },
    });
  });

  it('4匹目はエラーになり、保存もイベント送信もしない', async () => {
    const { toggle, repository, analytics } = setup([1, 2, 3]);

    await expect(toggle(pokemon(4))).rejects.toThrow(PokeBallFullError);

    await expect(repository.getAll()).resolves.toHaveLength(3);
    expect(analytics.logEvent).not.toHaveBeenCalled();
  });

  it('満杯でも、捕獲済みなら解放できる', async () => {
    const { toggle, repository } = setup([1, 2, 3]);

    await expect(toggle(pokemon(2))).resolves.toBe('released');

    await expect(repository.getAll()).resolves.toEqual([pokemon(1), pokemon(3)]);
  });

  it('解放は2回呼んでも再捕獲せず、イベントは1回だけ', async () => {
    const { release, repository, analytics } = setup([1]);

    await expect(release('pokemon-1')).resolves.toBe(true);
    await expect(release('pokemon-1')).resolves.toBe(false);

    await expect(repository.getAll()).resolves.toEqual([]);
    expect(analytics.logEvent).toHaveBeenCalledTimes(1);
  });
});
