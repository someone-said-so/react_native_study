import { z } from 'zod';

import type { PokemonDetail } from '@/domain/pokemon/pokemon';

export const pokemonPageDto = z.object({
  count: z.number(),
  results: z.array(z.object({ name: z.string(), url: z.string() })),
});

export const pokemonDetailDto = z.object({
  id: z.number(),
  name: z.string(),
  sprites: z.object({ front_default: z.string().nullable() }),
});

/** API の形が変わっても、影響をこの変換で止める */
export function toPokemonDetail(dto: z.infer<typeof pokemonDetailDto>): PokemonDetail {
  return { id: dto.id, name: dto.name, imageUrl: dto.sprites.front_default };
}
