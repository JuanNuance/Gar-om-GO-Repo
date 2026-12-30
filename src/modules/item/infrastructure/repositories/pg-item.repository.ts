import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../../../../common/infrastructure/database/database.service';
import { gravarCadastro } from '../../../../common/infrastructure/database/gravar-cadastro';
import type {
  AlteracoesItem,
  IItemRepository,
} from '../../domain/item.repository.interface';
import { Item } from '../../domain/item.entity';

type LinhaItem = Omit<Item, 'restauranteId' | 'preco'> & {
  restaurante_id: string;
  preco: string;
};

function mapear(row: LinhaItem): Item {
  return new Item(
    row.id,
    row.nome,
    row.descricao,
    Number(row.preco),
    row.categoria,
    row.restaurante_id,
  );
}

@Injectable()
export class PgItemRepository implements IItemRepository {
  constructor(private readonly banco: DatabaseService) {}

  async criar(item: Item): Promise<Item> {
    const row = await gravarCadastro(
      this.banco.query<LinhaItem>(
        `INSERT INTO item (id, nome, descricao, preco, categoria, restaurante_id)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
        [
          item.id,
          item.nome,
          item.descricao,
          item.preco,
          item.categoria,
          item.restauranteId,
        ],
      ),
    );
    return mapear(row);
  }

  async listarPorRestaurante(restauranteId: string): Promise<Item[]> {
    const { rows } = await this.banco.query<LinhaItem>(
      'SELECT * FROM item WHERE restaurante_id = $1 ORDER BY nome ASC',
      [restauranteId],
    );
    return rows.map(mapear);
  }

  async findById(id: string, restauranteId: string): Promise<Item | null> {
    const { rows } = await this.banco.query<LinhaItem>(
      'SELECT * FROM item WHERE id = $1 AND restaurante_id = $2',
      [id, restauranteId],
    );
    return rows[0] ? mapear(rows[0]) : null;
  }

  async atualizar(
    id: string,
    restauranteId: string,
    dados: AlteracoesItem,
  ): Promise<Item> {
    const row = await gravarCadastro(
      this.banco.query<LinhaItem>(
        `UPDATE item SET nome = COALESCE($3, nome),
         descricao = CASE WHEN $4 THEN $5 ELSE descricao END,
         preco = COALESCE($6, preco), categoria = COALESCE($7, categoria)
       WHERE id = $1 AND restaurante_id = $2 RETURNING *`,
        [
          id,
          restauranteId,
          dados.nome,
          dados.descricao !== undefined,
          dados.descricao,
          dados.preco,
          dados.categoria,
        ],
      ),
    );
    return mapear(row);
  }

  async deletar(id: string, restauranteId: string): Promise<void> {
    await gravarCadastro(
      this.banco.query(
        'DELETE FROM item WHERE id = $1 AND restaurante_id = $2 RETURNING id',
        [id, restauranteId],
      ),
    );
  }
}
