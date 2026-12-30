import { Module } from '@nestjs/common';
import { CozinhaController } from './presentation/cozinha.controller';
import { EventosController } from './presentation/eventos.controller';
import { EventosRestauranteService } from './application/eventos-restaurante.service';
import { EnviarPedidoUseCase } from './application/enviar-pedido.use-case';
import { VisualizarPedidosCozinhaUseCase } from './application/visualizar-pedidos-cozinha.use-case';
import { AlterarStatusPedidoCozinhaUseCase } from './application/alterar-status-pedido-cozinha.use-case';
import { DatabaseService } from '../../common/infrastructure/database/database.service';

@Module({
  controllers: [CozinhaController, EventosController],
  providers: [
    EventosRestauranteService,
    EnviarPedidoUseCase,
    VisualizarPedidosCozinhaUseCase,
    AlterarStatusPedidoCozinhaUseCase,
    DatabaseService,
  ],
  exports: [EnviarPedidoUseCase, AlterarStatusPedidoCozinhaUseCase],
})
export class CozinhaModule {}
