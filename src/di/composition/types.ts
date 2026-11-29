import type { BatteryReader } from '@/domain/battery/batteryReader';
import type { PokeBallReader } from '@/domain/pokeball/pokeBallRepository';
import type { PokemonRepository } from '@/domain/pokemon/pokemonRepository';
import type { ReleasePokemon } from '@/usecase/pokeball/releasePokemonUseCase';
import type { TogglePokeBall } from '@/usecase/pokeball/togglePokeBallUseCase';
import type { RegisterUser } from '@/usecase/user/registerUserUseCase';

/** 組み立て結果。query は読み取り用の port、command は usecase */
export type Container = {
  // query
  pokemonRepository: PokemonRepository;
  pokeBallReader: PokeBallReader;
  batteryReader: BatteryReader;
  // command
  togglePokeBall: TogglePokeBall;
  releasePokemon: ReleasePokemon;
  registerUser: RegisterUser;
};
