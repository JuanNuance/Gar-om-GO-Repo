import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../../../common/infrastructure/database/database.service';

import {
  agruparPedido,
  consultaPedidoCozinha,
  type PedidoCozinha,
} from './consulta-pedido';

@Injectable()
export class VisualizarPedidosCozinhaUseCase {
  constructor(private readonly databaseService: DatabaseService) {}

  async executar(restauranteId: string) {
    const result = await this.databaseService.query<PedidoCozinha>(
      `${consultaPedidoCozinha}
       WHERE m.restaurante_id = $1 AND p.status IN ('PENDENTE', 'PREPARANDO')
       ${agruparPedido} ORDER BY p.created_at ASC, p.id`,
      [restauranteId],
    );
    return result.rows;
  }
}
