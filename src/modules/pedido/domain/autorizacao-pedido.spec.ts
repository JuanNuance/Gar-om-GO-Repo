import { ConflictException, ForbiddenException } from '@nestjs/common';
import { autorizarAlteracao } from './autorizacao-pedido';
import { StatusPedido } from './pedido.entity';

const { RASCUNHO, PENDENTE, PREPARANDO, ENTREGUE, FINALIZADO, CANCELADO } =
  StatusPedido;
const salao = {
  restauranteId: 'A',
  usuarioId: 'autor',
  role: 'GARCOM',
} as const;
const cozinha = { ...salao, role: 'COZINHEIRO' } as const;
const admin = { ...salao, role: 'ADMIN' } as const;
const colega = { ...salao, usuarioId: 'outro' };

describe('Transições do pedido', () => {
  it.each([
    [RASCUNHO, CANCELADO, salao],
    [PENDENTE, CANCELADO, salao],
    [PENDENTE, PREPARANDO, cozinha],
    [PREPARANDO, ENTREGUE, salao],
    [ENTREGUE, FINALIZADO, salao],
  ] as const)('%s → %s', (origem, destino, operador) => {
    expect(() =>
      autorizarAlteracao(operador, 'autor', origem, destino, false),
    ).not.toThrow();
    expect(() =>
      autorizarAlteracao(admin, 'outro', origem, destino, false),
    ).not.toThrow();
    const papelIncorreto = operador === salao ? cozinha : salao;
    expect(() =>
      autorizarAlteracao(papelIncorreto, 'autor', origem, destino, false),
    ).toThrow(ForbiddenException);
    expect(() =>
      autorizarAlteracao(colega, 'autor', origem, destino, false),
    ).toThrow(ForbiddenException);
  });

  it.each([
    [RASCUNHO, PENDENTE],
    [PENDENTE, FINALIZADO],
    [PREPARANDO, PENDENTE],
    [PREPARANDO, CANCELADO],
    [FINALIZADO, RASCUNHO],
    [CANCELADO, ENTREGUE],
  ] as const)('impede %s → %s até para o administrador', (origem, destino) => {
    expect(() =>
      autorizarAlteracao(admin, 'autor', origem, destino, false),
    ).toThrow(ConflictException);
  });

  it('reserva os tempos ao preparo e aos seus operadores', () => {
    expect(() =>
      autorizarAlteracao(cozinha, 'autor', PREPARANDO, PREPARANDO, true),
    ).not.toThrow();
    expect(() =>
      autorizarAlteracao(salao, 'autor', PREPARANDO, PREPARANDO, true),
    ).toThrow(ForbiddenException);
    expect(() =>
      autorizarAlteracao(admin, 'autor', PREPARANDO, ENTREGUE, true),
    ).toThrow(ConflictException);
    expect(() =>
      autorizarAlteracao(cozinha, 'autor', PREPARANDO, PREPARANDO, false),
    ).toThrow(ConflictException);
  });
});
