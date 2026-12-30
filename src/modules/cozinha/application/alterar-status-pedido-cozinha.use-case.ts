import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DatabaseService } from '../../../common/infrastructure/database/database.service';
import { EventosRestauranteService } from './eventos-restaurante.service';
import {
  autorizarAlteracao,
  type OperadorPedido,
} from '../../pedido/domain/autorizacao-pedido';
import { StatusPedido } from '../../pedido/domain/pedido.entity';
import { AlterarStatusPedidoDto } from '../../pedido/application/dto/alterar-status-pedido.dto';

import type {
  EstadoPedido,
  LinhaPedido,
} from '../../pedido/infrastructure/repositories/linha-pedido';

@Injectable()
export class AlterarStatusPedidoCozinhaUseCase {
  constructor(
    private readonly banco: DatabaseService,
    private readonly eventos: EventosRestauranteService,
  ) {}

  async executar(
    id: string,
    dados: AlterarStatusPedidoDto,
    operador: OperadorPedido,
  ) {
    const { status, tempoPreparo, tempoEspera } = dados;
    const { restauranteId } = operador;
    const resultado = await this.banco.transaction(async (client) => {
      const atual = await client.query<EstadoPedido>(
        'SELECT p.status, p.garcom_id FROM pedido p JOIN mesa m ON m.id=p.mesa_id WHERE p.id=$1 AND m.restaurante_id=$2 FOR UPDATE OF p',
        [id, restauranteId],
      );
      if (!atual.rowCount) throw new NotFoundException('Pedido não encontrado');
      autorizarAlteracao(
        operador,
        atual.rows[0].garcom_id,
        atual.rows[0].status,
        status,
        tempoPreparo !== undefined || tempoEspera !== undefined,
      );
      if (
        atual.rows[0].status === StatusPedido.PENDENTE &&
        status === StatusPedido.PREPARANDO
      ) {
        const itens = await client.query(
          `SELECT 1 FROM pedido_item pi JOIN item i ON i.id = pi.item_id
           WHERE pi.pedido_id = $1 AND i.restaurante_id = $2 LIMIT 1`,
          [id, restauranteId],
        );
        if (!itens.rowCount)
          throw new ConflictException('Pedido sem itens para preparo');
      }
      const result = await client.query<LinhaPedido>(
        'UPDATE pedido SET status=$2, tempo_preparo=COALESCE($3,tempo_preparo), tempo_espera=COALESCE($4,tempo_espera) WHERE id=$1 RETURNING *',
        [id, status, tempoPreparo, tempoEspera],
      );
      return { pedido: result.rows[0], mudou: atual.rows[0].status !== status };
    });
    if (resultado.mudou)
      this.eventos.publicar(
        restauranteId,
        'statusPedidoAlterado',
        resultado.pedido,
      );
    return resultado.pedido;
  }
}
