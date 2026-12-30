import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { AlterarStatusPedidoDto } from './alterar-status-pedido.dto';

describe('Corpo do PATCH de status', () => {
  const pipe = new ValidationPipe({
    transform: true,
    whitelist: true,
    forbidNonWhitelisted: true,
  });
  const validar = (campos: object) =>
    pipe.transform(
      { status: 'PREPARANDO', ...campos },
      { type: 'body', metatype: AlterarStatusPedidoDto },
    );

  it.each(['tempoPreparo', 'tempoEspera'])(
    'valida %s pelo tipo e limite da coluna',
    async (campo) => {
      for (const valor of [null, false, '1', -1, 0.5, 2147483648])
        await expect(validar({ [campo]: valor })).rejects.toBeInstanceOf(
          BadRequestException,
        );
      for (const valor of [0, 2147483647])
        await expect(validar({ [campo]: valor })).resolves.toHaveProperty(
          campo,
          valor,
        );
    },
  );

  it('aceita tempos omitidos e rejeita status desconhecido', async () => {
    await expect(validar({})).resolves.toHaveProperty('status', 'PREPARANDO');
    await expect(validar({ status: 'PRONTO' })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });
});
