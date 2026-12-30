import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../../../../common/infrastructure/database/database.service';
import { gravarCadastro } from '../../../../common/infrastructure/database/gravar-cadastro';
import type {
  AlteracoesRestaurante,
  IRestauranteRepository,
} from '../../domain/restaurante.repository.interface';
import { Restaurante } from '../../domain/restaurante.entity';

@Injectable()
export class PgRestauranteRepository implements IRestauranteRepository {
  constructor(private readonly banco: DatabaseService) {}

  criar(restaurante: Restaurante): Promise<Restaurante> {
    return gravarCadastro(
      this.banco.query<Restaurante>(
        `INSERT INTO restaurante (id, nome, cnpj, endereco)
         VALUES ($1, $2, $3, $4) RETURNING id, nome, cnpj, endereco`,
        [
          restaurante.id,
          restaurante.nome,
          restaurante.cnpj,
          restaurante.endereco,
        ],
      ),
    );
  }

  async listarPorRestaurante(restauranteId: string): Promise<Restaurante[]> {
    const { rows } = await this.banco.query<Restaurante>(
      'SELECT id, nome, cnpj, endereco FROM restaurante WHERE id = $1',
      [restauranteId],
    );
    return rows;
  }

  atualizar(
    restauranteId: string,
    dados: AlteracoesRestaurante,
  ): Promise<Restaurante> {
    return gravarCadastro(
      this.banco.query<Restaurante>(
        `UPDATE restaurante SET nome = COALESCE($2, nome), cnpj = COALESCE($3, cnpj),
         endereco = COALESCE($4, endereco) WHERE id = $1 RETURNING id, nome, cnpj, endereco`,
        [restauranteId, dados.nome, dados.cnpj, dados.endereco],
      ),
    );
  }

  async deletar(restauranteId: string): Promise<void> {
    await gravarCadastro(
      this.banco.query('DELETE FROM restaurante WHERE id = $1 RETURNING id', [
        restauranteId,
      ]),
    );
  }
}
