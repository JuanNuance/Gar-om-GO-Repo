import type { LinhaPedido } from '../../pedido/infrastructure/repositories/linha-pedido';

export interface PedidoCozinha extends LinhaPedido {
  numero_mesa: number;
  itens: {
    itemId: string;
    nome: string;
    quantidade: number;
    precoUnitario: number;
  }[];
}

export const consultaPedidoCozinha = `
  SELECT p.*, m.numero AS numero_mesa,
    jsonb_agg(jsonb_build_object(
      'itemId', i.id, 'nome', i.nome, 'quantidade', pi.quantidade,
      'precoUnitario', pi.preco_unitario
    ) ORDER BY pi.id) AS itens
  FROM pedido p
  JOIN mesa m ON m.id = p.mesa_id
  JOIN pedido_item pi ON pi.pedido_id = p.id
  JOIN item i ON i.id = pi.item_id AND i.restaurante_id = m.restaurante_id
`;
export const agruparPedido = 'GROUP BY p.id, m.numero';
