import {
  papelReconhecido,
  type UsuarioAutenticado,
} from '../../../../common/interfaces/sessao';
import { segredoJwt } from '../segredo-jwt';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(configService: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      algorithms: ['HS256'],
      secretOrKey: segredoJwt(configService.getOrThrow<string>('JWT_SECRET')),
    });
  }

  validate(payload: Record<string, unknown>): UsuarioAutenticado {
    if (
      !payload ||
      typeof payload.restauranteId !== 'string' ||
      !payload.restauranteId.trim() ||
      typeof payload.exp !== 'number' ||
      !Number.isFinite(payload.exp) ||
      typeof payload.sub !== 'string' ||
      !payload.sub.trim() ||
      typeof payload.email !== 'string' ||
      !payload.email.trim() ||
      !papelReconhecido(payload.role)
    )
      throw new UnauthorizedException();
    return {
      exp: payload.exp,
      usuarioId: payload.sub,
      email: payload.email,
      role: payload.role,
      restauranteId: payload.restauranteId,
    };
  }
}
