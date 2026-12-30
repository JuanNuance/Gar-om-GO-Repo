import { randomBytes } from 'node:crypto';
import { segredoJwt } from './segredo-jwt';

it.each([undefined, '', ' '.repeat(32), 'jwtdokaraioroxo'])(
  'rejeita configuração JWT insuficiente',
  (valor) => {
    expect(() => segredoJwt(valor)).toThrow('JWT_SECRET');
  },
);
it('preserva os bytes da chave configurada', () => {
  const chave = randomBytes(32).toString('hex');
  expect(segredoJwt(chave)).toBe(chave);
});
