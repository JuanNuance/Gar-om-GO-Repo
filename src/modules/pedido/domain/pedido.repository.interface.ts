import type { OperadorPedido } from './autorizacao-pedido';
import { Pedido } from './pedido.entity';

export interface IPedidoRepository {
  criar(pedido: Pedido, operador: OperadorPedido): Promise<Pedido>;
  adicionarItem(
    pedidoId: string,
    itemId: string,
    quantidade: number,
    operador: OperadorPedido,
  ): Promise<void>;
  listarPorRestaurante(restauranteId: string): Promise<Pedido[]>;
}

export const PEDIDO_REPOSITORY = Symbol('PEDIDO_REPOSITORY');
