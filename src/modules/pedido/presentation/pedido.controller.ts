import {
  Req,
  ForbiddenException,
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
  Inject,
} from '@nestjs/common';
import { CriarPedidoUseCase } from '../application/criar-pedido.use-case';
import { AdicionarItemPedidoUseCase } from '../application/adicionar-item-pedido.use-case';
import { AlterarStatusPedidoCozinhaUseCase } from '../../cozinha/application/alterar-status-pedido-cozinha.use-case';
import { EnviarPedidoUseCase } from '../../cozinha/application/enviar-pedido.use-case';
import { Cargos } from '../../../common/decorators/cargos.decorator';
import { CargosGuard } from '../../../common/guards/cargos.guard';
import type { OperadorPedido } from '../domain/autorizacao-pedido';
import { AlterarStatusPedidoDto } from '../application/dto/alterar-status-pedido.dto';
import { CriarPedidoDto } from '../application/dto/criar-pedido.dto';
import { AdicionarItemPedidoDto } from '../application/dto/adicionar-item-pedido.dto';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import type { IPedidoRepository } from '../domain/pedido.repository.interface';
import { PEDIDO_REPOSITORY } from '../domain/pedido.repository.interface';

type Sessao = { user: OperadorPedido };

@UseGuards(JwtAuthGuard, CargosGuard)
@Controller('pedidos')
export class PedidoController {
  constructor(
    private readonly criarPedidoUseCase: CriarPedidoUseCase,
    private readonly adicionarItemUseCase: AdicionarItemPedidoUseCase,
    private readonly alterarStatusUseCase: AlterarStatusPedidoCozinhaUseCase,
    private readonly enviarPedido: EnviarPedidoUseCase,
    @Inject(PEDIDO_REPOSITORY)
    private readonly pedidoRepository: IPedidoRepository,
  ) {}

  @Cargos('GARCOM', 'ADMIN')
  @Post()
  criar(@Req() req: Sessao, @Body() criarPedidoDto: CriarPedidoDto) {
    return this.criarPedidoUseCase.executar(criarPedidoDto, req.user);
  }

  @Cargos('GARCOM', 'ADMIN')
  @Post('item')
  adicionarItem(@Req() req: Sessao, @Body() dto: AdicionarItemPedidoDto) {
    return this.adicionarItemUseCase.executar(dto, req.user);
  }

  @Cargos('GARCOM', 'ADMIN')
  @Post(':id/enviar')
  enviar(@Param('id') id: string, @Req() req: Sessao) {
    return this.enviarPedido.executar(id, req.user);
  }

  @Cargos('GARCOM', 'COZINHEIRO', 'ADMIN')
  @Patch(':id/status')
  async alterarStatus(
    @Req() req: Sessao,
    @Param('id') id: string,
    @Body() dados: AlterarStatusPedidoDto,
  ) {
    const row = await this.alterarStatusUseCase.executar(id, dados, req.user);
    return {
      id,
      status: row.status,
      mesaId: row.mesa_id,
      garcomId: row.garcom_id,
      valorTotal: Number(row.valor_total),
      createdAt: row.created_at,
    };
  }

  @Get('restaurante/:id')
  listarPorRestaurante(@Param('id') id: string, @Req() req: Sessao) {
    if (id !== req.user.restauranteId) throw new ForbiddenException();
    return this.pedidoRepository.listarPorRestaurante(id);
  }
}
