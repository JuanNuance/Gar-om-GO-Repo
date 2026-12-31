import { ConflictException, ForbiddenException } from '@nestjs/common';
import { DatabaseService } from '../../../common/infrastructure/database/database.service';
import { StatusPedido, Pedido } from '../../pedido/domain/pedido.entity';
import { PgPedidoRepository } from '../../pedido/infrastructure/repositories/pg-pedido.repository';
import { EnviarPedidoUseCase } from './enviar-pedido.use-case';
import { AlterarStatusPedidoCozinhaUseCase } from './alterar-status-pedido-cozinha.use-case';
import { EventosRestauranteService } from './eventos-restaurante.service';

const salao = {
  restauranteId: 'A',
  usuarioId: 'autor',
  role: 'GARCOM',
} as const;
const outroGarcom = { ...salao, usuarioId: 'outro' };
const cozinha = { ...salao, role: 'COZINHEIRO' } as const;
const { RASCUNHO, PENDENTE, PREPARANDO } = StatusPedido;
const linha = (dados: object) => ({ rowCount: 1, rows: [dados] });

function prepararBanco() {
  const query = jest.fn();
  const fim = jest.fn();
  const banco = {
    query,
    transaction: async (
      trabalho: (client: { query: typeof query }) => Promise<unknown>,
    ) => {
      const resultado = await trabalho({ query });
      fim();
      return resultado;
    },
  } as unknown as DatabaseService;
  const eventos = new EventosRestauranteService();
  const publicar = jest.spyOn(eventos, 'publicar');
  return {
    query,
    fim,
    publicar,
    enviar: new EnviarPedidoUseCase(banco, eventos),
    alterar: new AlterarStatusPedidoCozinhaUseCase(banco, eventos),
    pedidos: new PgPedidoRepository(banco),
  };
}

describe('Autoria, transação e eventos do pedido', () => {
  it('impede atribuição a colega e alterações por outro garçom', async () => {
    const { pedidos, enviar, alterar, query, publicar } = prepararBanco();
    const pedido = new Pedido('p', RASCUNHO, 0, 'm', 'autor', new Date());
    await expect(pedidos.criar(pedido, outroGarcom)).rejects.toThrow(
      ForbiddenException,
    );
    expect(query).not.toHaveBeenCalled();
    query.mockResolvedValue(linha({ status: RASCUNHO, garcom_id: 'autor' }));
    await expect(
      pedidos.adicionarItem('p', 'i', 1, outroGarcom),
    ).rejects.toThrow(ForbiddenException);
    await expect(enviar.executar('p', outroGarcom)).rejects.toThrow(
      ForbiddenException,
    );
    await expect(
      alterar.executar('p', { status: StatusPedido.CANCELADO }, outroGarcom),
    ).rejects.toThrow(ForbiddenException);
    expect(query).toHaveBeenCalledTimes(3);
    expect(publicar).not.toHaveBeenCalled();
  });

  it('envia uma vez e devolve o estado atual no reenvio', async () => {
    const { enviar, query, publicar, fim } = prepararBanco();
    query
      .mockResolvedValueOnce(linha({ status: RASCUNHO, garcom_id: 'autor' }))
      .mockResolvedValueOnce(linha({ id: 'p', status: RASCUNHO }))
      .mockResolvedValueOnce({})
      .mockResolvedValueOnce(linha({ status: PREPARANDO, garcom_id: 'autor' }))
      .mockResolvedValueOnce(linha({ id: 'p', status: PREPARANDO }));
    await expect(enviar.executar('p', salao)).resolves.toHaveProperty(
      'status',
      PENDENTE,
    );
    expect(fim.mock.invocationCallOrder[0]).toBeLessThan(
      publicar.mock.invocationCallOrder[0],
    );
    await expect(enviar.executar('p', salao)).resolves.toHaveProperty(
      'status',
      PREPARANDO,
    );
    expect(publicar).toHaveBeenCalledTimes(1);
    expect(query).toHaveBeenCalledTimes(5);
  });

  it('impede preparo de um pendente legado vazio', async () => {
    const { alterar, query, publicar } = prepararBanco();
    query
      .mockResolvedValueOnce(linha({ status: PENDENTE, garcom_id: 'autor' }))
      .mockResolvedValueOnce({ rowCount: 0, rows: [] });
    await expect(
      alterar.executar('p', { status: PREPARANDO }, cozinha),
    ).rejects.toThrow(ConflictException);
    expect(query).toHaveBeenCalledTimes(2);
    expect(publicar).not.toHaveBeenCalled();
  });

  it('suprime o evento se o commit da mudança de status falhar', async () => {
    const { alterar, query, publicar, fim } = prepararBanco();
    query
      .mockResolvedValueOnce(linha({ status: PENDENTE, garcom_id: 'autor' }))
      .mockResolvedValueOnce(linha({}))
      .mockResolvedValueOnce(linha({ id: 'p', status: PREPARANDO }));
    fim.mockImplementationOnce(() => {
      throw new Error('commit falhou');
    });
    await expect(
      alterar.executar('p', { status: PREPARANDO }, cozinha),
    ).rejects.toThrow('commit falhou');
    expect(publicar).not.toHaveBeenCalled();
  });
});
