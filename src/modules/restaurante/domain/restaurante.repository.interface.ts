import { Restaurante } from './restaurante.entity';

export type AlteracoesRestaurante = Partial<Omit<Restaurante, 'id'>>;

export interface IRestauranteRepository {
  criar(restaurante: Restaurante): Promise<Restaurante>;
  listarPorRestaurante(restauranteId: string): Promise<Restaurante[]>;
  atualizar(
    restauranteId: string,
    dados: AlteracoesRestaurante,
  ): Promise<Restaurante>;
  deletar(restauranteId: string): Promise<void>;
}

export const RESTAURANTE_REPOSITORY = Symbol('RESTAURANTE_REPOSITORY');
