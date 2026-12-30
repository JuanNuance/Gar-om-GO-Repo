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

// Mesma projeção para a fila e para o evento que a atualiza.
export const consultaPedidoCozinha = `
  SELECT p.*, m.numero AS numero_mesa, linhas.itens
  FROM pedido p
  JOIN mesa m ON m.id = p.mesa_id
  JOIN LATERAL (
    SELECT jsonb_agg(jsonb_build_object(
      'itemId', i.id, 'nome', i.nome, 'quantidade', pi.quantidade,
      'precoUnitario', pi.preco_unitario
    ) ORDER BY pi.id) AS itens
    FROM pedido_item pi JOIN item i ON i.id = pi.item_id
    WHERE pi.pedido_id = p.id AND i.restaurante_id = m.restaurante_id
  ) linhas ON linhas.itens IS NOT NULL
`;
