import {
  createParamDecorator,
  ExecutionContext,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';

export const RestauranteAtual = createParamDecorator(
  (_: unknown, context: ExecutionContext): string => {
    const { user } = context.switchToHttp().getRequest<{
      user?: { restauranteId?: string };
    }>();
    if (typeof user?.restauranteId !== 'string' || !user.restauranteId.trim()) {
      throw new UnauthorizedException();
    }
    return user.restauranteId;
  },
);

export function exigirMesmoRestaurante(atual: string, informado: string) {
  if (informado !== atual) {
    throw new ForbiddenException('Restaurante fora do escopo do usuário');
  }
}
