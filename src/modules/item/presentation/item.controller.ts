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
import { CriarItemUseCase } from '../application/criar-item.use-case';
import {
  CriarItemDto,
  AtualizarItemDto,
} from '../application/dto/criar-item.dto';
import type { IItemRepository } from '../domain/item.repository.interface';
import { ITEM_REPOSITORY } from '../domain/item.repository.interface';

@ApiBearerAuth()
@UseGuards(JwtAuthGuard, CargosGuard)
@Cargos('ADMIN')
@Controller('itens')
export class ItemController {
  constructor(
    private readonly criarItemUseCase: CriarItemUseCase,
    @Inject(ITEM_REPOSITORY) private readonly itemRepository: IItemRepository,
  ) {}

  @Post()
  criar(@Body() dto: CriarItemDto, @RestauranteAtual() restauranteId: string) {
    return this.criarItemUseCase.executar(dto, restauranteId);
  }

  @Cargos('ADMIN', 'GARCOM', 'COZINHEIRO')
  @Get('restaurante/:id')
  listar(@Param('id') id: string, @RestauranteAtual() restauranteId: string) {
    exigirMesmoRestaurante(restauranteId, id);
    return this.itemRepository.listarPorRestaurante(restauranteId);
  }

  @Put(':id')
  atualizar(
    @Param('id') id: string,
    @Body() dados: AtualizarItemDto,
    @RestauranteAtual() restauranteId: string,
  ) {
    return this.itemRepository.atualizar(id, restauranteId, dados);
  }

  @Delete(':id')
  deletar(@Param('id') id: string, @RestauranteAtual() restauranteId: string) {
    return this.itemRepository.deletar(id, restauranteId);
  }
}
