import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../../../../common/infrastructure/database/database.service';
import { gravarCadastro } from '../../../../common/infrastructure/database/gravar-cadastro';
import type {
  AlteracoesMesa,
  IMesaRepository,
} from '../../domain/mesa.repository.interface';
import { Mesa } from '../../domain/mesa.entity';

type LinhaMesa = Omit<Mesa, 'restauranteId'> & { restaurante_id: string };

function mapear(row: LinhaMesa): Mesa {
  return new Mesa(
    row.id,
    row.numero,
    row.capacidade,
    row.status,
    row.restaurante_id,
  );
}

@Injectable()
export class PgMesaRepository implements IMesaRepository {
  constructor(private readonly banco: DatabaseService) {}

  async criar(mesa: Mesa): Promise<Mesa> {
    const row = await gravarCadastro(
      this.banco.query<LinhaMesa>(
        `INSERT INTO mesa (id, numero, capacidade, status, restaurante_id)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
        [
          mesa.id,
          mesa.numero,
          mesa.capacidade,
          mesa.status,
          mesa.restauranteId,
        ],
      ),
    );
    return mapear(row);
  }

  async listarPorRestaurante(restauranteId: string): Promise<Mesa[]> {
    const { rows } = await this.banco.query<LinhaMesa>(
      'SELECT * FROM mesa WHERE restaurante_id = $1 ORDER BY numero ASC',
      [restauranteId],
    );
    return rows.map(mapear);
  }

  async buscarPorId(id: string, restauranteId: string): Promise<Mesa | null> {
    const { rows } = await this.banco.query<LinhaMesa>(
      'SELECT * FROM mesa WHERE id = $1 AND restaurante_id = $2',
      [id, restauranteId],
    );
    return rows[0] ? mapear(rows[0]) : null;
  }

  async atualizar(
    id: string,
    restauranteId: string,
    dados: AlteracoesMesa,
  ): Promise<Mesa> {
    const row = await gravarCadastro(
      this.banco.query<LinhaMesa>(
        `UPDATE mesa SET numero = COALESCE($3, numero), capacidade = COALESCE($4, capacidade),
         status = COALESCE($5, status) WHERE id = $1 AND restaurante_id = $2 RETURNING *`,
        [id, restauranteId, dados.numero, dados.capacidade, dados.status],
      ),
    );
    return mapear(row);
  }

  async deletar(id: string, restauranteId: string): Promise<void> {
    await gravarCadastro(
      this.banco.query(
        'DELETE FROM mesa WHERE id = $1 AND restaurante_id = $2 RETURNING id',
        [id, restauranteId],
      ),
    );
  }
}
