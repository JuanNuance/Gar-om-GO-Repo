import { Module } from '@nestjs/common';
import { PedidoController } from './presentation/pedido.controller';
import { CriarPedidoUseCase } from './application/criar-pedido.use-case';
import { AdicionarItemPedidoUseCase } from './application/adicionar-item-pedido.use-case';
import { PgPedidoRepository } from './infrastructure/repositories/pg-pedido.repository';
import { PEDIDO_REPOSITORY } from './domain/pedido.repository.interface';
import { DatabaseService } from '../../common/infrastructure/database/database.service';
import { CozinhaModule } from '../cozinha/cozinha.module';

@Module({
  imports: [CozinhaModule],
  controllers: [PedidoController],
  providers: [
    DatabaseService,
    CriarPedidoUseCase,
    AdicionarItemPedidoUseCase,
    {
      provide: PEDIDO_REPOSITORY,
      useClass: PgPedidoRepository,
    },
  ],
})
export class PedidoModule {}
