import type { Papel } from '../../../common/interfaces/sessao';
export type { Papel } from '../../../common/interfaces/sessao';

export class Administrador {
  constructor(
    public readonly id: string,
    public readonly nome: string,
    public readonly email: string,
    public readonly passwordHash: string,
    public readonly restauranteId: string,
    public readonly role: Papel = 'ADMIN',
  ) {}

  dadosPublicos() {
    const { id, nome, email, role } = this;
    return { id, nome, email, role };
  }
}
