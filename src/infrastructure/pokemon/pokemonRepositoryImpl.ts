import { FetchError } from '@/domain/errors';
import type { PokemonRepository } from '@/domain/pokemon/pokemonRepository';

import type { HttpClient } from '../http/httpClient';
import { pokemonDetailDto, pokemonPageDto, toPokemonDetail } from './pokemonDto';

const BASE_URL = 'https://pokeapi.co/api/v2/pokemon';

export function createPokemonRepository(http: HttpClient): PokemonRepository {
  const wrap = async <T>(request: () => Promise<T>) => {
    try {
      return await request();
    } catch (error) {
      throw new FetchError(error);
    }
  };

  return {
    getList: (limit, offset, signal) =>
      wrap(async () =>
        pokemonPageDto.parse(
          await http.getJson(`${BASE_URL}/?limit=${limit}&offset=${offset}`, { signal }),
        ),
      ),

    getPokemon: (id, signal) =>
      wrap(async () =>
        toPokemonDetail(
          pokemonDetailDto.parse(await http.getJson(`${BASE_URL}/${id}/`, { signal })),
        ),
      ),
  };
}
