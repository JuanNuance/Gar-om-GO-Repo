import { Item } from './item.entity';

export type AlteracoesItem = Partial<Omit<Item, 'id' | 'restauranteId'>>;

export interface IItemRepository {
  criar(item: Item): Promise<Item>;
  listarPorRestaurante(restauranteId: string): Promise<Item[]>;
  findById(id: string, restauranteId: string): Promise<Item | null>;
  atualizar(
    id: string,
    restauranteId: string,
    dados: AlteracoesItem,
  ): Promise<Item>;
  deletar(id: string, restauranteId: string): Promise<void>;
}

export const ITEM_REPOSITORY = Symbol('ITEM_REPOSITORY');
