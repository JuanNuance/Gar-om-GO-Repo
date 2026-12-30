import {
  Body,
  Controller,
  Delete,
  Put,
  Get,
  Param,
  UseGuards,
  Inject,
} from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { Cargos } from '../../../common/decorators/cargos.decorator';
import {
  RestauranteAtual,
  exigirMesmoRestaurante,
} from '../../../common/decorators/restaurante-atual.decorator';
import { CargosGuard } from '../../../common/guards/cargos.guard';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { AtualizarRestauranteDto } from '../application/dto/atualizar-restaurante.dto';
import type { IRestauranteRepository } from '../domain/restaurante.repository.interface';
import { RESTAURANTE_REPOSITORY } from '../domain/restaurante.repository.interface';

@ApiBearerAuth()
@UseGuards(JwtAuthGuard, CargosGuard)
@Cargos('ADMIN')
@Controller('restaurantes')
export class RestauranteController {
  constructor(
    @Inject(RESTAURANTE_REPOSITORY)
    private readonly restauranteRepository: IRestauranteRepository,
  ) {}

  @Get()
  listar(@RestauranteAtual() restauranteId: string) {
    return this.restauranteRepository.listarPorRestaurante(restauranteId);
  }

  @Put(':id')
  atualizar(
    @Param('id') id: string,
    @Body() dados: AtualizarRestauranteDto,
    @RestauranteAtual() restauranteId: string,
  ) {
    exigirMesmoRestaurante(restauranteId, id);
    return this.restauranteRepository.atualizar(restauranteId, dados);
  }

  @Delete(':id')
  deletar(@Param('id') id: string, @RestauranteAtual() restauranteId: string) {
    exigirMesmoRestaurante(restauranteId, id);
    return this.restauranteRepository.deletar(restauranteId);
  }
}
