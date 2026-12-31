import type { UsuarioAutenticado } from '../../../common/interfaces/sessao';
import { Injectable, MessageEvent } from '@nestjs/common';
import { filter, map, Subject, takeUntil, timer } from 'rxjs';

export type Operador = Pick<
  UsuarioAutenticado,
  'exp' | 'role' | 'restauranteId'
>;

type TipoEvento = 'novoPedido' | 'statusPedidoAlterado';

@Injectable()
export class EventosRestauranteService {
  private readonly eventos = new Subject<{
    restauranteId: string;
    tipo: TipoEvento;
    dados: object;
  }>();

  publicar(restauranteId: string, tipo: TipoEvento, dados: object) {
    this.eventos.next({ restauranteId, tipo, dados });
  }

  acompanhar(usuario: Operador) {
    return this.eventos.pipe(
      filter((evento) => evento.restauranteId === usuario.restauranteId),
      filter(
        (evento) =>
          usuario.role === 'ADMIN' ||
          (usuario.role === 'COZINHEIRO' && evento.tipo === 'novoPedido') ||
          (usuario.role === 'GARCOM' && evento.tipo === 'statusPedidoAlterado'),
      ),
      map(
        (evento): MessageEvent => ({ type: evento.tipo, data: evento.dados }),
      ),
      takeUntil(timer(new Date(usuario.exp * 1000))),
    );
  }
}
