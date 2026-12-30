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
  NotFoundException,
} from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { Cargos } from '../../../common/decorators/cargos.decorator';
import { RestauranteAtual } from '../../../common/decorators/restaurante-atual.decorator';
import { CargosGuard } from '../../../common/guards/cargos.guard';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { CriarMesaUseCase } from '../application/criar-mesa.use-case';
import {
  CriarMesaDto,
  AtualizarMesaDto,
} from '../application/dto/criar-mesa.dto';
import type { IMesaRepository } from '../domain/mesa.repository.interface';
import { MESA_REPOSITORY } from '../domain/mesa.repository.interface';

@ApiBearerAuth()
@UseGuards(JwtAuthGuard, CargosGuard)
@Cargos('ADMIN')
@Controller('mesas')
export class MesaController {
  constructor(
    private readonly criarMesaUseCase: CriarMesaUseCase,
    @Inject(MESA_REPOSITORY) private readonly mesaRepository: IMesaRepository,
  ) {}

  @Post()
  criar(@Body() dto: CriarMesaDto, @RestauranteAtual() restauranteId: string) {
    return this.criarMesaUseCase.executar(dto, restauranteId);
  }

  @Cargos('ADMIN', 'GARCOM')
  @Get()
  listar(@RestauranteAtual() restauranteId: string) {
    return this.mesaRepository.listarPorRestaurante(restauranteId);
  }

  @Cargos('ADMIN', 'GARCOM')
  @Get(':id')
  async buscar(
    @Param('id') id: string,
    @RestauranteAtual() restauranteId: string,
  ) {
    const mesa = await this.mesaRepository.buscarPorId(id, restauranteId);
    if (!mesa) throw new NotFoundException('Mesa não encontrada');
    return mesa;
  }

  @Put(':id')
  atualizar(
    @Param('id') id: string,
    @Body() dados: AtualizarMesaDto,
    @RestauranteAtual() restauranteId: string,
  ) {
    return this.mesaRepository.atualizar(id, restauranteId, dados);
  }

  @Delete(':id')
  deletar(@Param('id') id: string, @RestauranteAtual() restauranteId: string) {
    return this.mesaRepository.deletar(id, restauranteId);
  }
}
