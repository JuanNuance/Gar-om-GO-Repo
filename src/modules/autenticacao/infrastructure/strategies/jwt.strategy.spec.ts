import { ConfigService } from '@nestjs/config';
import { UnauthorizedException } from '@nestjs/common';
import { JwtStrategy } from './jwt.strategy';

const strategy = new JwtStrategy(
  new ConfigService({ JWT_SECRET: 'a'.repeat(32) }),
);
const claims = {
  sub: 'operador',
  restauranteId: 'restaurante',
  email: 'a@example.org',
  role: 'ADMIN',
  exp: 2000000000,
};
it.each(['ADMIN', 'GARCOM', 'COZINHEIRO'])('aceita o papel %s', (role) => {
  expect(strategy.validate({ ...claims, role })).toMatchObject({
    usuarioId: 'operador',
    restauranteId: 'restaurante',
    role,
  });
});
it.each([
  { role: 'DESCONHECIDO' },
  { role: ['ADMIN'] },
  { sub: ' ' },
  { restauranteId: ' ' },
  { email: '' },
])('exige identidade e papel válidos', (parcial) => {
  expect(() => strategy.validate({ ...claims, ...parcial })).toThrow(
    UnauthorizedException,
  );
});
