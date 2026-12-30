import {
  Controller,
  Get,
  Patch,
  Param,
  Body,
  UseGuards,
  Req,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { CargosGuard } from '../../../common/guards/cargos.guard';
import { Cargos } from '../../../common/decorators/cargos.decorator';
import { VisualizarPedidosCozinhaUseCase } from '../application/visualizar-pedidos-cozinha.use-case';
import { AlterarStatusPedidoCozinhaUseCase } from '../application/alterar-status-pedido-cozinha.use-case';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { AlterarStatusPedidoDto } from '../../pedido/application/dto/alterar-status-pedido.dto';
import type { OperadorPedido } from '../../pedido/domain/autorizacao-pedido';

@ApiTags('cozinha')
@ApiBearerAuth()
@Controller('cozinha/pedidos')
@UseGuards(JwtAuthGuard, CargosGuard)
export class CozinhaController {
  constructor(
    private readonly visualizarPedidosUseCase: VisualizarPedidosCozinhaUseCase,
    private readonly alterarStatusUseCase: AlterarStatusPedidoCozinhaUseCase,
  ) {}

  @Get()
  @Cargos('COZINHEIRO')
  @ApiOperation({
    summary: 'Visualizar pedidos da cozinha (pendentes e preparando)',
  })
  async visualizarPedidos(@Req() req: { user: OperadorPedido }) {
    const restauranteId = req.user.restauranteId;
    return this.visualizarPedidosUseCase.executar(restauranteId);
  }

  @Patch(':id/status')
  @Cargos('COZINHEIRO', 'ADMIN')
  @ApiOperation({ summary: 'Mudar status do pedido na cozinha' })
  async alterarStatus(
    @Param('id') id: string,
    @Req() req: { user: OperadorPedido },
    @Body() dados: AlterarStatusPedidoDto,
  ) {
    return this.alterarStatusUseCase.executar(id, dados, req.user);
  }
}
