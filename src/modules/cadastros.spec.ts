import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types';
import { DatabaseService } from '../common/infrastructure/database/database.service';
import { JwtStrategy } from './autenticacao/infrastructure/strategies/jwt.strategy';
import { GarcomModule } from './garcom/garcom.module';
import { ItemModule } from './item/item.module';
import { MesaModule } from './mesa/mesa.module';
import { RestauranteModule } from './restaurante/restaurante.module';

jest.mock('../common/utils/gerador-id.util', () => ({
  gerarId: () => Promise.resolve('N'.repeat(21)),
}));

describe('Cadastros por restaurante', () => {
  let app: INestApplication<App>;
  const a = 'A'.repeat(21);
  const b = 'B'.repeat(21);
  const secret = 'segredo-exclusivo-do-teste-de-cadastros';
  const jwt = new JwtService({ secret, signOptions: { expiresIn: '5m' } });
  function token(role: string, restauranteId = a) {
    return jwt.sign({
      sub: 'U'.repeat(21),
      email: 'operador@example.org',
      role,
      restauranteId,
    });
  }
  const query = jest.fn<Promise<{ rows: object[] }>, [string, unknown[]]>();
  const banco = {
    query,
    transaction: (
      work: (client: { query: typeof query }) => Promise<unknown>,
    ) => work({ query }),
  };
  function http() {
    return request(app.getHttpServer());
  }

  beforeAll(async () => {
    const modulo = await Test.createTestingModule({
      imports: [RestauranteModule, GarcomModule, ItemModule, MesaModule],
      providers: [
        JwtStrategy,
        { provide: ConfigService, useValue: { getOrThrow: () => secret } },
      ],
    })
      .overrideProvider(DatabaseService)
      .useValue(banco)
      .compile();
    app = modulo.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        transform: true,
        whitelist: true,
        forbidNonWhitelisted: true,
      }),
    );
    await app.listen(0, '127.0.0.1');
  });
  afterAll(async () => app.close());
  beforeEach(() => {
    query.mockReset().mockResolvedValue({ rows: [] });
  });

  it.each([
    '/restaurantes',
    '/garcom/restaurante/' + a,
    '/itens/restaurante/' + a,
    '/mesas',
  ])('exige autenticação em GET %s', async (rota) => {
    await http().get(rota).expect(401);
    expect(query).not.toHaveBeenCalled();
  });

  it('limita a gestão de restaurante e equipe ao próprio admin', async () => {
    await http()
      .get('/restaurantes')
      .auth(token('GARCOM'), { type: 'bearer' })
      .expect(403);
    await http()
      .get('/garcom/restaurante/' + a)
      .auth(token('COZINHEIRO'), { type: 'bearer' })
      .expect(403);
    const admin = token('ADMIN');
    await http()
      .get('/garcom/restaurante/' + b)
      .auth(admin, { type: 'bearer' })
      .expect(403);
    await http()
      .get('/itens/restaurante/' + b)
      .auth(admin, { type: 'bearer' })
      .expect(403);
    await http()
      .put('/restaurantes/' + b)
      .auth(admin, { type: 'bearer' })
      .send({ nome: 'Outro' })
      .expect(403);
    await http()
      .delete('/restaurantes/' + b)
      .auth(admin, { type: 'bearer' })
      .expect(403);
    expect(query).not.toHaveBeenCalled();

    query.mockResolvedValueOnce({ rows: [{ id: b }] });
    await http()
      .get('/restaurantes')
      .auth(token('ADMIN', b), { type: 'bearer' })
      .expect(200, [{ id: b }]);
    expect(query).toHaveBeenCalledWith(
      expect.stringContaining('WHERE id = $1'),
      [b],
    );
  });

  it('permite ler o cardápio e selecionar mesas no salão', async () => {
    const garcom = token('GARCOM', b);
    query.mockResolvedValueOnce({
      rows: [{ id: 'item', preco: '9.90', restaurante_id: b }],
    });
    await http()
      .get('/itens/restaurante/' + b)
      .auth(garcom, { type: 'bearer' })
      .expect(200, [{ id: 'item', preco: 9.9, restauranteId: b }]);
    query.mockResolvedValueOnce({
      rows: [{ id: 'mesa', numero: 2, restaurante_id: b }],
    });
    await http()
      .get('/mesas')
      .auth(garcom, { type: 'bearer' })
      .expect(200, [{ id: 'mesa', numero: 2, restauranteId: b }]);
    expect(query).toHaveBeenCalledTimes(2);
    for (const [sql, params] of query.mock.calls) {
      expect(sql).toContain('WHERE restaurante_id = $1');
      expect(params).toEqual([b]);
    }
    await http()
      .get('/mesas/mesa')
      .auth(token('GARCOM', a), { type: 'bearer' })
      .expect(404);
    expect(query).toHaveBeenLastCalledWith(
      expect.stringContaining('WHERE id = $1 AND restaurante_id = $2'),
      ['mesa', a],
    );
  });

  it.each([
    ['garcom', { nome: 'João', email: 'joao@example.org' }],
    ['itens', { nome: 'Chá', preco: 3, categoria: 'BEBIDAS' }],
    ['mesas', { numero: 1, capacidade: 4 }],
  ] as const)(
    'protege as mutações de /%s e usa o escopo do JWT',
    async (rota, dados) => {
      const admin = token('ADMIN');
      const url = '/' + rota;
      const recurso = url + '/registroB';
      await http().post(url).send(dados).expect(401);
      await http()
        .post(url)
        .auth(token('GARCOM'), { type: 'bearer' })
        .send(dados)
        .expect(403);
      await http()
        .post(url)
        .auth(admin, { type: 'bearer' })
        .send({ ...dados, restauranteId: b })
        .expect(403);
      await http()
        .put(recurso)
        .auth(admin, { type: 'bearer' })
        .send({ restauranteId: b })
        .expect(400);
      await http()
        .put(recurso)
        .auth(admin, { type: 'bearer' })
        .send({ role: 'ADMIN' })
        .expect(400);
      await http()
        .delete(recurso)
        .auth(token('COZINHEIRO'), { type: 'bearer' })
        .expect(403);
      expect(query).not.toHaveBeenCalled();

      await http()
        .put(recurso)
        .auth(admin, { type: 'bearer' })
        .send(dados)
        .expect(404);
      await http().delete(recurso).auth(admin, { type: 'bearer' }).expect(404);
      expect(query).toHaveBeenCalledTimes(2);
      for (const [sql, params] of query.mock.calls) {
        expect(sql).toContain('WHERE id = $1 AND restaurante_id = $2');
        expect(params.slice(0, 2)).toEqual(['registroB', a]);
      }

      query.mockResolvedValueOnce({ rows: [{ ...dados, restaurante_id: a }] });
      await http()
        .post(url)
        .auth(admin, { type: 'bearer' })
        .send(dados)
        .expect(201, { ...dados, restauranteId: a });
      expect(query.mock.calls[2][1]).toContain(a);
    },
  );

  it.each([
    ['/garcom/g', { senha: 'ignorada' }],
    ['/itens/i', { preco: 0.001 }],
    ['/itens/i', { categoria: null }],
    ['/mesas/m', { status: 'INVALIDO' }],
    ['/mesas/m', { capacidade: -1 }],
    ['/restaurantes/' + a, { cnpj: 'invalido' }],
    ['/restaurantes/' + a, { id: b }],
  ])(
    'rejeita atualizações inválidas em %s',
    async (rota: string, dados: object) => {
      await http()
        .put(rota)
        .auth(token('ADMIN'), { type: 'bearer' })
        .send(dados)
        .expect(400);
      expect(query).not.toHaveBeenCalled();
    },
  );

  it('sincroniza a credencial de garçom no mesmo restaurante e traduz conflitos', async () => {
    const admin = token('ADMIN');
    const email = 'ana@example.org';
    query
      .mockResolvedValueOnce({
        rows: [
          { id: 'g', nome: 'Ana', email, role: 'GARCOM', restaurante_id: a },
        ],
      })
      .mockRejectedValueOnce({ code: '23505' });
    await http()
      .put('/garcom/g')
      .auth(admin, { type: 'bearer' })
      .send({ email: ' ANA@example.org ' })
      .expect(409);
    expect(query.mock.calls[0][1]).toEqual(['g', a, undefined, email]);
    expect(query).toHaveBeenLastCalledWith(
      expect.stringContaining(
        "WHERE id = $1 AND restaurante_id = $2 AND role = 'GARCOM'",
      ),
      ['g', a, 'Ana', email],
    );
    query.mockRejectedValueOnce({ code: '23503' });
    await http().delete('/mesas/m').auth(admin, { type: 'bearer' }).expect(409);
  });
});
