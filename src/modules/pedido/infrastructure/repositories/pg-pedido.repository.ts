import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PoolClient } from 'pg';
import { DatabaseService } from '../../../../common/infrastructure/database/database.service';
import {
  exigirAutorOuAdmin,
  type OperadorPedido,
} from '../../domain/autorizacao-pedido';
import { IPedidoRepository } from '../../domain/pedido.repository.interface';
import { Pedido, StatusPedido } from '../../domain/pedido.entity';

import type { EstadoPedido, LinhaPedido } from './linha-pedido';

@Injectable()
export class PgPedidoRepository implements IPedidoRepository {
  constructor(private readonly databaseService: DatabaseService) {}

  private mapToDomain(row: LinhaPedido): Pedido {
    return new Pedido(
      row.id,
      row.status,
      Number(row.valor_total),
      row.mesa_id,
      row.garcom_id,
      row.created_at,
    );
  }

  async criar(pedido: Pedido, operador: OperadorPedido): Promise<Pedido> {
    exigirAutorOuAdmin(operador, pedido.garcomId);
    const result = await this.databaseService.query<LinhaPedido>(
      `INSERT INTO pedido (id, mesa_id, garcom_id, status, valor_total, created_at)
       SELECT $1, m.id, g.id, $4, $5, $6 FROM mesa m JOIN garcom g ON g.restaurante_id=m.restaurante_id WHERE m.id=$2 AND g.id=$3 AND g.role='GARCOM' AND m.restaurante_id=$7
       RETURNING *`,
      [
        pedido.id,
        pedido.mesaId,
        pedido.garcomId,
        pedido.status,
        pedido.valorTotal,
        pedido.createdAt,
        operador.restauranteId,
      ],
    );

    if (!result.rowCount)
      throw new NotFoundException('Mesa ou garçom não encontrado');
    return this.mapToDomain(result.rows[0]);
  }

  async adicionarItem(
    pedidoId: string,
    itemId: string,
    quantidade: number,
    operador: OperadorPedido,
  ): Promise<void> {
    await this.databaseService.transaction(async (client: PoolClient) => {
      const atual = await client.query<EstadoPedido & { preco: string }>(
        'SELECT p.status, p.garcom_id, i.preco FROM pedido p JOIN mesa m ON m.id=p.mesa_id JOIN item i ON i.restaurante_id=m.restaurante_id WHERE p.id=$1 AND i.id=$2 AND m.restaurante_id=$3 FOR UPDATE OF p',
        [pedidoId, itemId, operador.restauranteId],
      );
      if (!atual.rowCount)
        throw new NotFoundException('Pedido ou item não encontrado');
      exigirAutorOuAdmin(operador, atual.rows[0].garcom_id);
      if (atual.rows[0].status !== StatusPedido.RASCUNHO) {
        const legado = await client.query(
          "UPDATE pedido SET status='RASCUNHO' WHERE id=$1 AND status='PENDENTE' AND NOT EXISTS (SELECT 1 FROM pedido_item WHERE pedido_id=$1)",
          [pedidoId],
        );
        if (!legado.rowCount) throw new ConflictException('Pedido já enviado');
      }
      await client.query(
        `INSERT INTO pedido_item (id, pedido_id, item_id, quantidade, preco_unitario)
         VALUES (gen_random_uuid(), $1, $2, $3, $4)`,
        [pedidoId, itemId, quantidade, atual.rows[0].preco],
      );

      await client.query(
        `UPDATE pedido SET valor_total = valor_total + $2::integer * $3::numeric WHERE id = $1`,
        [pedidoId, quantidade, atual.rows[0].preco],
      );
    });
  }

  async listarPorRestaurante(restauranteId: string): Promise<Pedido[]> {
    const result = await this.databaseService.query<LinhaPedido>(
      `SELECT p.* FROM pedido p
       JOIN mesa m ON p.mesa_id = m.id
       WHERE m.restaurante_id = $1
       ORDER BY p.created_at DESC`,
      [restauranteId],
    );
    return result.rows.map((row) => this.mapToDomain(row));
  }
}
