import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../../../../common/infrastructure/database/database.service';
import { gravarCadastro } from '../../../../common/infrastructure/database/gravar-cadastro';
import type {
  AlteracoesGarcom,
  IGarcomRepository,
} from '../../domain/garcom.repository.interface';
import { Garcom } from '../../domain/garcom.entity';

type LinhaGarcom = Omit<Garcom, 'restauranteId'> & { restaurante_id: string };

function mapear(row: LinhaGarcom): Garcom {
  return new Garcom(row.id, row.nome, row.email, row.restaurante_id, row.role);
}

@Injectable()
export class PgGarcomRepository implements IGarcomRepository {
  constructor(private readonly banco: DatabaseService) {}

  async criar(garcom: Garcom): Promise<Garcom> {
    const row = await gravarCadastro(
      this.banco.query<LinhaGarcom>(
        `INSERT INTO garcom (id, nome, email, restaurante_id, role)
       VALUES ($1, $2, $3, $4, 'GARCOM')
       RETURNING *`,
        [garcom.id, garcom.nome, garcom.email, garcom.restauranteId],
      ),
    );
    return mapear(row);
  }

  async listarPorRestaurante(restauranteId: string): Promise<Garcom[]> {
    const { rows } = await this.banco.query<LinhaGarcom>(
      'SELECT * FROM garcom WHERE restaurante_id = $1 ORDER BY nome ASC',
      [restauranteId],
    );
    return rows.map(mapear);
  }

  async atualizar(
    id: string,
    restauranteId: string,
    dados: AlteracoesGarcom,
  ): Promise<Garcom> {
    const row = await gravarCadastro(
      this.banco.transaction(async (client) => {
        const result = await client.query<LinhaGarcom>(
          `UPDATE garcom SET nome = COALESCE($3, nome), email = COALESCE($4, email)
         WHERE id = $1 AND restaurante_id = $2 RETURNING *`,
          [id, restauranteId, dados.nome, dados.email],
        );
        // A credencial, quando provisionada, compartilha o ID do garçom.
        const garcom = result.rows[0];
        if (garcom) {
          await client.query(
            `UPDATE administrador SET nome = $3, email = $4
           WHERE id = $1 AND restaurante_id = $2 AND role = 'GARCOM'`,
            [id, restauranteId, garcom.nome, garcom.email],
          );
        }
        return result;
      }),
    );
    return mapear(row);
  }

  async deletar(id: string, restauranteId: string): Promise<void> {
    await gravarCadastro(
      this.banco.query(
        'DELETE FROM garcom WHERE id = $1 AND restaurante_id = $2 RETURNING id',
        [id, restauranteId],
      ),
    );
  }
}
