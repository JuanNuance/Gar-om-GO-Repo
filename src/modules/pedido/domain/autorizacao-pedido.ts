import type { UsuarioAutenticado } from '../../../common/interfaces/sessao';
import { ConflictException, ForbiddenException } from '@nestjs/common';
import { StatusPedido } from './pedido.entity';

export type OperadorPedido = Pick<
  UsuarioAutenticado,
  'usuarioId' | 'role' | 'restauranteId'
>;

export function exigirAutorOuAdmin(operador: OperadorPedido, garcomId: string) {
  if (operador.role === 'ADMIN') return;
  if (
    operador.role !== 'GARCOM' ||
    !operador.usuarioId ||
    operador.usuarioId !== garcomId
  )
    throw new ForbiddenException(
      'Operação reservada ao garçom do pedido ou ao administrador',
    );
}

const { RASCUNHO, PENDENTE, PREPARANDO, ENTREGUE, FINALIZADO, CANCELADO } =
  StatusPedido;

// O envio de um rascunho tem uma operação própria que exige itens.
const transicoes: Record<
  StatusPedido,
  Partial<Record<StatusPedido, 'cozinha' | 'salão'>>
> = {
  [RASCUNHO]: { [CANCELADO]: 'salão' },
  [PENDENTE]: { [PREPARANDO]: 'cozinha', [CANCELADO]: 'salão' },
  [PREPARANDO]: { [ENTREGUE]: 'salão' },
  [ENTREGUE]: { [FINALIZADO]: 'salão' },
  [FINALIZADO]: {},
  [CANCELADO]: {},
};

export function autorizarAlteracao(
  operador: OperadorPedido,
  garcomId: string,
  atual: StatusPedido,
  destino: StatusPedido,
  informouTempo: boolean,
) {
  if (operador.role === 'GARCOM') exigirAutorOuAdmin(operador, garcomId);
  // A cozinha pode ajustar os tempos durante o preparo.
  const ajusteDeTempo =
    atual === PREPARANDO && destino === PREPARANDO && informouTempo;
  const grupo = ajusteDeTempo ? 'cozinha' : transicoes[atual]?.[destino];
  if (!grupo) throw new ConflictException('Transição de status não permitida');
  if (informouTempo && grupo !== 'cozinha')
    throw new ConflictException(
      'Os tempos só podem ser informados durante o preparo',
    );
  if (grupo === 'salão') exigirAutorOuAdmin(operador, garcomId);
  else if (operador.role !== 'COZINHEIRO' && operador.role !== 'ADMIN')
    throw new ForbiddenException(
      'Operação reservada à cozinha ou ao administrador',
    );
}
