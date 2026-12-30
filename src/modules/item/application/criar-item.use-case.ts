import { Injectable, Inject } from '@nestjs/common';
import type { IItemRepository } from '../domain/item.repository.interface';
import { ITEM_REPOSITORY } from '../domain/item.repository.interface';
import { CriarItemDto } from './dto/criar-item.dto';
import { Item } from '../domain/item.entity';
import { exigirMesmoRestaurante } from '../../../common/decorators/restaurante-atual.decorator';
import { gerarId } from '../../../common/utils/gerador-id.util';

@Injectable()
export class CriarItemUseCase {
  constructor(
    @Inject(ITEM_REPOSITORY)
    private readonly itemRepository: IItemRepository,
  ) {}

  async executar(dados: CriarItemDto, restauranteId: string): Promise<Item> {
    if (dados.restauranteId !== undefined) {
      exigirMesmoRestaurante(restauranteId, dados.restauranteId);
    }
    const id = await gerarId();
    const item = new Item(
      id,
      dados.nome,
      dados.descricao || null,
      dados.preco,
      dados.categoria,
      restauranteId,
    );
    return this.itemRepository.criar(item);
  }
}
