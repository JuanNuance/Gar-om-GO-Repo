import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../../../../common/infrastructure/database/database.service';
import { Restaurante } from '../../../restaurante/domain/restaurante.entity';
import { Administrador, Papel } from '../../domain/administrador.entity';
import { IAdministradorRepository } from '../../domain/administrador.repository.interface';

interface LinhaConta {
  id: string;
  nome: string;
  email: string;
  password_hash: string;
  restaurante_id: string;
  role: Papel;
}

@Injectable()
export class PgAdministradorRepository implements IAdministradorRepository {
  constructor(private readonly databaseService: DatabaseService) {}

  private async inserir(
    conta: Administrador,
    client: Pick<DatabaseService, 'query'>,
  ) {
    await client.query(
      `INSERT INTO administrador (id, nome, email, password_hash, restaurante_id, role, garcom_id)
       VALUES ($1, $2, lower(btrim($3)), $4, $5, $6, $7)`,
      [
        conta.id,
        conta.nome,
        conta.email,
        conta.passwordHash,
        conta.restauranteId,
        conta.role,
        conta.role === 'GARCOM' ? conta.id : null,
      ],
    );
  }

  save(conta: Administrador) {
    return this.inserir(conta, this.databaseService);
  }

  criarComRestaurante(restaurante: Restaurante, administrador: Administrador) {
    return this.databaseService.transaction(async (client) => {
      await client.query(
        'INSERT INTO restaurante (id, nome, cnpj, endereco) VALUES ($1, $2, $3, $4)',
        [
          restaurante.id,
          restaurante.nome,
          restaurante.cnpj,
          restaurante.endereco,
        ],
      );
      await this.inserir(administrador, client);
    });
  }

  criarCredencialGarcom(
    garcomId: string,
    restauranteId: string,
    passwordHash: string,
  ) {
    return this.databaseService.transaction(async (client) => {
      const { rows } = await client.query<Pick<LinhaConta, 'nome' | 'email'>>(
        `SELECT nome, lower(btrim(email)) AS email FROM garcom
         WHERE id = $1 AND restaurante_id = $2 AND role = 'GARCOM'
         FOR UPDATE`,
        [garcomId, restauranteId],
      );
      const garcom = rows[0];
      if (!garcom) return null;
      const conta = new Administrador(
        garcomId,
        garcom.nome,
        garcom.email,
        passwordHash,
        restauranteId,
        'GARCOM',
      );
      await this.inserir(conta, client);
      return conta;
    });
  }

  async findByEmail(email: string): Promise<Administrador | null> {
    const result = await this.databaseService.query<LinhaConta>(
      `SELECT a.id, a.nome, a.email, a.password_hash, a.restaurante_id, a.role
       FROM administrador a
       WHERE lower(btrim(a.email)) = lower(btrim($1))
         AND a.restaurante_id IS NOT NULL
         AND a.role IN ('ADMIN', 'GARCOM', 'COZINHEIRO')
         AND (a.garcom_id IS NULL OR EXISTS (
           SELECT 1 FROM garcom g
           WHERE g.id = a.garcom_id AND g.restaurante_id = a.restaurante_id
             AND g.role = 'GARCOM' AND lower(btrim(g.email)) = lower(btrim(a.email))
         ))`,
      [email],
    );
    if (result.rows.length !== 1) return null;
    const row = result.rows[0];
    return new Administrador(
      row.id,
      row.nome,
      row.email,
      row.password_hash,
      row.restaurante_id,
      row.role,
    );
  }
}
