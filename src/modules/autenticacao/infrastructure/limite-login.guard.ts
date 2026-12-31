import {
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request, Response } from 'express';

@Injectable()
export class LimiteLoginGuard implements CanActivate {
  private readonly origens = new Map<string, { usadas: number; fim: number }>();
  private readonly maximo: number;
  private readonly janelaMs: number;

  constructor(config: ConfigService) {
    this.maximo = config.getOrThrow<number>('LOGIN_MAX_TENTATIVAS');
    this.janelaMs = config.getOrThrow<number>('LOGIN_JANELA_SEGUNDOS') * 1000;
  }

  canActivate(context: ExecutionContext): boolean {
    const http = context.switchToHttp();
    const req = http.getRequest<Request>();
    const ip = req.ip ?? req.socket.remoteAddress ?? 'desconhecido';
    const agora = Date.now();
    // Com duração fixa, a ordem de inserção também é a ordem de expiração.
    for (const [chave, janela] of this.origens) {
      if (janela.fim > agora) break;
      this.origens.delete(chave);
    }
    let janela = this.origens.get(ip);
    if (!janela && this.origens.size < 10000) {
      janela = { usadas: 0, fim: agora + this.janelaMs };
      this.origens.set(ip, janela);
    }
    if (!janela || janela.usadas >= this.maximo) {
      const fim = janela?.fim ?? agora + this.janelaMs;
      http
        .getResponse<Response>()
        .setHeader('Retry-After', Math.ceil((fim - agora) / 1000));
      throw new HttpException(
        'Limite de tentativas de login atingido',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    janela.usadas++;
    return true;
  }
}
