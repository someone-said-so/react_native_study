import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { usePokeBallReader } from '@/di/pokeBallReader';
import { useReleasePokemon } from '@/di/releasePokemon';
import { useTogglePokeBall } from '@/di/togglePokeBall';
import { PokeBallFullError } from '@/domain/errors';
import type { PokeBallReader } from '@/domain/pokeball/pokeBallRepository';
import type { PokemonResource } from '@/domain/pokemon/pokemon';

import { useSnackbar } from '../stores/snackbarStore';

export const pokeBallKey = ['pokeBall'] as const;

// 同じ scope の mutation は直列に実行される(上限チェックの競合を防ぐ)
const pokeBallScope = { id: 'pokeBall' };

export const pokeBallOptions = (reader: PokeBallReader) =>
  queryOptions({
    queryKey: pokeBallKey,
    queryFn: () => reader.getAll(),
    networkMode: 'always', // ローカル DB はオフラインでも読める
    staleTime: Infinity, // 書き込みは command の mutation だけなので、invalidate で更新する
  });

export function useCapturedPokemons() {
  const reader = usePokeBallReader();
  return useQuery(pokeBallOptions(reader));
}

function usePokeBallErrorHandler() {
  const show = useSnackbar((state) => state.show);
  return (error: Error) => {
    if (!(error instanceof PokeBallFullError)) console.error(error);
    show(error instanceof PokeBallFullError ? error.message : '操作に失敗しました。');
  };
}

export function useTogglePokeBallMutation() {
  const togglePokeBall = useTogglePokeBall();
  const queryClient = useQueryClient();
  const show = useSnackbar((state) => state.show);
  const handleError = usePokeBallErrorHandler();

  return useMutation({
    mutationFn: (pokemon: PokemonResource) => togglePokeBall(pokemon),
    networkMode: 'always',
    scope: pokeBallScope,
    onSuccess: (result, pokemon) => {
      if (result === 'captured') show(`${pokemon.name}を捕獲しました。`);
    },
    onError: handleError,
    // Promise を返すと、読み直しが終わるまで mutation が完了しない
    onSettled: () => queryClient.invalidateQueries({ queryKey: pokeBallKey }),
  });
}

export function useReleasePokemonMutation() {
  const releasePokemon = useReleasePokemon();
  const queryClient = useQueryClient();
  const show = useSnackbar((state) => state.show);
  const handleError = usePokeBallErrorHandler();

  return useMutation({
    mutationFn: (name: string) => releasePokemon(name),
    networkMode: 'always',
    scope: pokeBallScope,
    onSuccess: (released) => {
      if (released) show('リリースしました。');
    },
    onError: handleError,
    onSettled: () => queryClient.invalidateQueries({ queryKey: pokeBallKey }),
  });
}
