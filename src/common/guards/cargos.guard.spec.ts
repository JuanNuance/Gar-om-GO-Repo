import { Reflector } from '@nestjs/core';
import { Cargos, CHAVE_CARGOS } from '../decorators/cargos.decorator';
import { Roles } from '../decorators/roles.decorator';
import { RolesGuard } from './roles.guard';
import { CargosGuard } from './cargos.guard';

@Roles('ADMIN')
class Equipe {
  @Cargos('GARCOM')
  listar(this: void) {}
}

it('resolve declarações de papel antigas e atuais com a mesma política', () => {
  const reflector = new Reflector();
  expect(RolesGuard).toBe(CargosGuard);
  expect(reflector.get(CHAVE_CARGOS, Equipe)).toEqual(['ADMIN']);
  expect(
    reflector.getAllAndOverride(CHAVE_CARGOS, [
      Equipe.prototype.listar,
      Equipe,
    ]),
  ).toEqual(['GARCOM']);
});
