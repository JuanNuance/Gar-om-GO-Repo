import { Module } from '@nestjs/common';
import { RestauranteController } from './presentation/restaurante.controller';
import { PgRestauranteRepository } from './infrastructure/repositories/pg-restaurante.repository';
import { RESTAURANTE_REPOSITORY } from './domain/restaurante.repository.interface';
import { DatabaseService } from '../../common/infrastructure/database/database.service';

@Module({
  controllers: [RestauranteController],
  providers: [
    DatabaseService,
    {
      provide: RESTAURANTE_REPOSITORY,
      useClass: PgRestauranteRepository,
    },
  ],
})
export class RestauranteModule {}
