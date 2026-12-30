import {
  ConflictException,
  NotFoundException,
  UnauthorizedException,
  ValidationPipe,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { randomUUID } from 'node:crypto';
import { DatabaseService } from '../../../common/infrastructure/database/database.service';
import { BcryptHashService } from '../../../common/infrastructure/security/bcrypt-hash.service';
import { PgAdministradorRepository } from '../../administrador/infrastructure/repositories/pg-administrador.repository';
import { NestJwtService } from '../infrastructure/nest-jwt.service';
import { CadastroUseCase } from './cadastro.use-case';
import {
  CredencialCozinheiroDto,
  CredencialGarcomDto,
  OnboardingDto,
} from './dto/cadastro.dto';
import { LoginDto } from './dto/login.dto';
import { LoginUseCase } from './login.use-case';

jest.mock('../../../common/utils/gerador-id.util', () => ({
  gerarId: jest.fn(() => 'a'.repeat(21)),
}));

const pipe = new ValidationPipe({
  whitelist: true,
  forbidNonWhitelisted: true,
  transform: true,
});
const senha = 'senha-ficticia';
const garcomId = 'g'.repeat(21);
const cadastroInicial = {
  nomeRestaurante: 'Restaurante',
  cnpj: '12345678901234',
  endereco: 'Rua 1',
  nomeAdministrador: 'Ana',
  emailAdministrador: ' ANA@EXAMPLE.COM ',
  senhaAdministrador: senha,
};

describe('Cadastro e credenciais', () => {
  const hash = new BcryptHashService();
  const jwt = new JwtService({
    secret: randomUUID(),
    signOptions: { expiresIn: '1d' },
  });
  const query = jest.fn<Promise<unknown>, [string, unknown[]?]>();
  const release = jest.fn();
  // Usa a transação real do serviço, substituindo apenas o cliente PostgreSQL.
  const database = Object.assign(
    Object.create(DatabaseService.prototype) as DatabaseService,
    {
      pool: { connect: () => Promise.resolve({ query, release }), query },
    },
  );
  const repo = new PgAdministradorRepository(database);
  const cadastro = new CadastroUseCase(repo, hash);
  const login = new LoginUseCase(repo, hash, new NestJwtService(jwt));

  beforeEach(() => {
    query.mockReset().mockResolvedValue({ rows: [] });
    release.mockClear();
  });

  it('cria restaurante e ADMIN em uma transação e permite login com bcrypt', async () => {
    const dto = (await pipe.transform(cadastroInicial, {
      type: 'body',
      metatype: OnboardingDto,
    })) as OnboardingDto;
    const resposta = await cadastro.onboarding(dto);
    expect(typeof resposta.administrador.id).toBe('string');
    expect(resposta.administrador).toEqual({
      id: resposta.administrador.id,
      nome: 'Ana',
      email: 'ana@example.com',
      role: 'ADMIN',
    });
    expect(query.mock.calls.map(([sql]) => sql.split(' ')[0])).toEqual([
      'BEGIN',
      'INSERT',
      'INSERT',
      'COMMIT',
    ]);
    const [id, nome, email, password_hash, restaurante_id, role] =
      query.mock.calls[2][1];
    expect(restaurante_id).toBe(resposta.restaurante.id);
    expect(password_hash).not.toBe(senha);
    query.mockResolvedValueOnce({
      rows: [{ id, nome, email, password_hash, restaurante_id, role }],
    });
    const credenciais = (await pipe.transform(
      { email: '  ANA@example.com', password: senha },
      { type: 'body', metatype: LoginDto },
    )) as LoginDto;
    expect(credenciais.email).toBe(email);
    const sessao = await login.execute(credenciais);
    expect(sessao.administrador).toEqual(resposta.administrador);
    expect(jwt.verify(sessao.accessToken)).toMatchObject({
      sub: id,
      role: 'ADMIN',
      restauranteId: restaurante_id,
    });
  });

  it('reverte o restaurante quando a segunda gravação conflita', async () => {
    query
      .mockResolvedValueOnce({})
      .mockResolvedValueOnce({})
      .mockRejectedValueOnce({ code: '23505' });
    await expect(cadastro.onboarding(cadastroInicial)).rejects.toThrow(
      ConflictException,
    );
    expect(query.mock.calls.map(([sql]) => sql.split(' ')[0])).toEqual([
      'BEGIN',
      'INSERT',
      'INSERT',
      'ROLLBACK',
    ]);
    expect(release).toHaveBeenCalledTimes(1);
  });

  it('usa o cadastro do garçom e emite o JWT com o mesmo id', async () => {
    const dados = { nome: 'Leo', email: 'leo@example.com' };
    query.mockResolvedValueOnce({}).mockResolvedValueOnce({ rows: [dados] });
    const resposta = await cadastro.criarGarcom({ garcomId, senha }, 'A');
    expect(resposta).toEqual({ id: garcomId, ...dados, role: 'GARCOM' });
    const params = query.mock.calls[2][1];
    expect(params).toEqual([
      garcomId,
      dados.nome,
      dados.email,
      expect.any(String),
      'A',
      'GARCOM',
      garcomId,
    ]);
    query.mockResolvedValueOnce({
      rows: [
        {
          ...dados,
          id: garcomId,
          role: 'GARCOM',
          restaurante_id: 'A',
          password_hash: params[3],
        },
      ],
    });
    const sessao = await login.execute({ email: dados.email, password: senha });
    expect(jwt.verify(sessao.accessToken)).toMatchObject({
      sub: garcomId,
      role: 'GARCOM',
      restauranteId: 'A',
    });
  });

  it('não cria conta se o garçom não pertence ao restaurante', async () => {
    await expect(
      cadastro.criarGarcom({ garcomId, senha }, 'B'),
    ).rejects.toThrow(NotFoundException);
    expect(query).toHaveBeenCalledWith(
      expect.stringContaining('restaurante_id = $2'),
      [garcomId, 'B'],
    );
    expect(query.mock.calls.some(([sql]) => sql.includes('INSERT'))).toBe(
      false,
    );
  });

  it('vincula o cozinheiro ao restaurante da sessão e recusa senha incorreta', async () => {
    const dados = { nome: 'Bia', email: 'bia@example.com' };
    const conta = await cadastro.criarCozinheiro({ ...dados, senha }, 'A');
    expect(typeof conta.id).toBe('string');
    expect(conta).toEqual({
      ...dados,
      id: conta.id,
      role: 'COZINHEIRO',
    });
    const params = query.mock.calls[0][1];
    expect(params).toEqual([
      conta.id,
      dados.nome,
      dados.email,
      expect.any(String),
      'A',
      'COZINHEIRO',
      null,
    ]);
    const row = { ...conta, restaurante_id: 'A', password_hash: params[3] };
    query.mockResolvedValue({ rows: [row] });
    await expect(
      login.execute({ email: dados.email, password: 'incorreta' }),
    ).rejects.toThrow(UnauthorizedException);
    const sessao = await login.execute({ email: dados.email, password: senha });
    expect(jwt.verify(sessao.accessToken)).toMatchObject({
      sub: conta.id,
      role: 'COZINHEIRO',
      restauranteId: 'A',
    });
  });

  it.each([
    [OnboardingDto, { ...cadastroInicial, cnpj: '123' }],
    [OnboardingDto, { ...cadastroInicial, emailAdministrador: 'inválido' }],
    [OnboardingDto, { ...cadastroInicial, nomeAdministrador: '   ' }],
    [OnboardingDto, { ...cadastroInicial, senhaAdministrador: 'á'.repeat(37) }],
    [CredencialGarcomDto, { garcomId, senha, restauranteId: 'B' }],
    [CredencialGarcomDto, { garcomId, senha, email: 'outro@example.com' }],
    [
      CredencialCozinheiroDto,
      { nome: 'Ana', email: 'ana@example.com', senha, role: 'ADMIN' },
    ],
  ])('rejeita corpo inválido de %p', async (metatype, body) => {
    await expect(
      pipe.transform(body, { type: 'body', metatype }),
    ).rejects.toMatchObject({ status: 400 });
  });
});
