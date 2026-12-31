import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  exigirAutorOuAdmin,
  type OperadorPedido,
} from '../../pedido/domain/autorizacao-pedido';
import { DatabaseService } from '../../../common/infrastructure/database/database.service';
import type { EstadoPedido } from '../../pedido/infrastructure/repositories/linha-pedido';
import {
  agruparPedido,
  consultaPedidoCozinha,
  type PedidoCozinha,
} from './consulta-pedido';
import { EventosRestauranteService } from './eventos-restaurante.service';

import { StatusPedido } from '../../pedido/domain/pedido.entity';

@Injectable()
export class EnviarPedidoUseCase {
  constructor(
    private readonly banco: DatabaseService,
    private readonly eventos: EventosRestauranteService,
  ) {}

  async executar(id: string, operador: OperadorPedido) {
    const { restauranteId } = operador;
    const resultado = await this.banco.transaction(async (client) => {
      const params = [id, restauranteId];
      const lock = await client.query<EstadoPedido>(
        'SELECT p.status, p.garcom_id FROM pedido p JOIN mesa m ON m.id=p.mesa_id WHERE p.id=$1 AND m.restaurante_id=$2 FOR UPDATE OF p',
        params,
      );
      if (!lock.rowCount) throw new NotFoundException('Pedido não encontrado');
      exigirAutorOuAdmin(operador, lock.rows[0].garcom_id);
      const detalhe = await client.query<PedidoCozinha>(
        `${consultaPedidoCozinha} WHERE p.id=$1 AND m.restaurante_id=$2 ${agruparPedido}`,
        params,
      );
      if (!detalhe.rowCount)
        throw new ConflictException('Adicione itens antes de enviar');
      const novo = lock.rows[0].status === StatusPedido.RASCUNHO;
      if (novo) {
        await client.query("UPDATE pedido SET status='PENDENTE' WHERE id=$1", [
          id,
        ]);
        detalhe.rows[0].status = StatusPedido.PENDENTE;
      }
      return { novo, pedido: detalhe.rows[0] };
    });
    if (resultado.novo)
      this.eventos.publicar(restauranteId, 'novoPedido', resultado.pedido);
    return resultado.pedido;
  }
}
