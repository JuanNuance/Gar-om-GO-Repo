import { Mesa } from './mesa.entity';

export type AlteracoesMesa = Partial<Omit<Mesa, 'id' | 'restauranteId'>>;

export interface IMesaRepository {
  criar(mesa: Mesa): Promise<Mesa>;
  listarPorRestaurante(restauranteId: string): Promise<Mesa[]>;
  buscarPorId(id: string, restauranteId: string): Promise<Mesa | null>;
  atualizar(
    id: string,
    restauranteId: string,
    dados: AlteracoesMesa,
  ): Promise<Mesa>;
  deletar(id: string, restauranteId: string): Promise<void>;
}

export const MESA_REPOSITORY = Symbol('MESA_REPOSITORY');
