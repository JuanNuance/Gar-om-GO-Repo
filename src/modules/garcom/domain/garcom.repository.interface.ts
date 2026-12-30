import { Garcom } from './garcom.entity';

export type AlteracoesGarcom = Partial<
  Omit<Garcom, 'id' | 'restauranteId' | 'role'>
>;

export interface IGarcomRepository {
  criar(garcom: Garcom): Promise<Garcom>;
  listarPorRestaurante(restauranteId: string): Promise<Garcom[]>;
  atualizar(
    id: string,
    restauranteId: string,
    dados: AlteracoesGarcom,
  ): Promise<Garcom>;
  deletar(id: string, restauranteId: string): Promise<void>;
}

export const GARCOM_REPOSITORY = Symbol('GARCOM_REPOSITORY');
