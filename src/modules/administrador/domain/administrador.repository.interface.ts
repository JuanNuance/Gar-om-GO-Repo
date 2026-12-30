import { Restaurante } from '../../restaurante/domain/restaurante.entity';
import { Administrador } from './administrador.entity';

export abstract class IAdministradorRepository {
  abstract save(administrador: Administrador): Promise<void>;
  abstract criarComRestaurante(
    restaurante: Restaurante,
    administrador: Administrador,
  ): Promise<void>;
  abstract criarCredencialGarcom(
    garcomId: string,
    restauranteId: string,
    passwordHash: string,
  ): Promise<Administrador | null>;
  abstract findByEmail(email: string): Promise<Administrador | null>;
}
