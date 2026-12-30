import {
  Body,
  Controller,
  Delete,
  Put,
  Get,
  Param,
  Post,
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
import { CriarGarcomUseCase } from '../application/criar-garcom.use-case';
import {
  CriarGarcomDto,
  AtualizarGarcomDto,
} from '../application/dto/criar-garcom.dto';
import type { IGarcomRepository } from '../domain/garcom.repository.interface';
import { GARCOM_REPOSITORY } from '../domain/garcom.repository.interface';

@ApiBearerAuth()
@UseGuards(JwtAuthGuard, CargosGuard)
@Cargos('ADMIN')
@Controller('garcom')
export class GarcomController {
  constructor(
    private readonly criarGarcomUseCase: CriarGarcomUseCase,
    @Inject(GARCOM_REPOSITORY)
    private readonly garcomRepository: IGarcomRepository,
  ) {}

  @Post()
  criar(
    @Body() dto: CriarGarcomDto,
    @RestauranteAtual() restauranteId: string,
  ) {
    return this.criarGarcomUseCase.executar(dto, restauranteId);
  }

  @Get('restaurante/:id')
  listar(@Param('id') id: string, @RestauranteAtual() restauranteId: string) {
    exigirMesmoRestaurante(restauranteId, id);
    return this.garcomRepository.listarPorRestaurante(restauranteId);
  }

  @Put(':id')
  atualizar(
    @Param('id') id: string,
    @Body() dados: AtualizarGarcomDto,
    @RestauranteAtual() restauranteId: string,
  ) {
    return this.garcomRepository.atualizar(id, restauranteId, dados);
  }

  @Delete(':id')
  deletar(@Param('id') id: string, @RestauranteAtual() restauranteId: string) {
    return this.garcomRepository.deletar(id, restauranteId);
  }
}
