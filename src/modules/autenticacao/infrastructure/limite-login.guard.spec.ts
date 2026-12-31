import { Controller, INestApplication, Post, UseGuards } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types';
import { LimiteLoginGuard } from './limite-login.guard';

@Controller()
class LoginTeste {
  @Post('login') @UseGuards(LimiteLoginGuard) login() {
    return {};
  }
}

it('limita a origem, informa o prazo e libera ao expirar a janela', async () => {
  const modulo = await Test.createTestingModule({
    controllers: [LoginTeste],
    providers: [
      LimiteLoginGuard,
      {
        provide: ConfigService,
        useValue: new ConfigService({
          LOGIN_MAX_TENTATIVAS: 1,
          LOGIN_JANELA_SEGUNDOS: 60,
        }),
      },
    ],
  }).compile();
  const app: INestApplication<App> = modulo.createNestApplication();
  const relogio = jest.spyOn(Date, 'now').mockReturnValue(100000);
  try {
    await app.listen(0, '127.0.0.1');
    const http = request(app.getHttpServer());
    await http.post('/login').send({ email: 'a@example.org' }).expect(201);
    await http
      .post('/login')
      .send({ email: 'b@example.org' })
      .expect(429)
      .expect('Retry-After', '60');
    relogio.mockReturnValue(160000);
    await http.post('/login').expect(201);
  } finally {
    relogio.mockRestore();
    await app.close();
  }
});
