import { Injectable, Inject } from '@nestjs/common';
import type { IPedidoRepository } from '../domain/pedido.repository.interface';
import { PEDIDO_REPOSITORY } from '../domain/pedido.repository.interface';
import type { OperadorPedido } from '../domain/autorizacao-pedido';
import { AdicionarItemPedidoDto } from './dto/adicionar-item-pedido.dto';

@Injectable()
export class AdicionarItemPedidoUseCase {
  constructor(
    @Inject(PEDIDO_REPOSITORY)
    private readonly pedidoRepository: IPedidoRepository,
  ) {}

  executar(
    dados: AdicionarItemPedidoDto,
    operador: OperadorPedido,
  ): Promise<void> {
    return this.pedidoRepository.adicionarItem(
      dados.pedidoId,
      dados.itemId,
      dados.quantidade,
      operador,
    );
  }
}
