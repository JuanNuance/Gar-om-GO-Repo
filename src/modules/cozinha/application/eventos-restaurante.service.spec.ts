import type { Papel } from '../../../common/interfaces/sessao';
import { EventosRestauranteService } from './eventos-restaurante.service';

describe('Eventos SSE por restaurante', () => {
  it('distribui cada evento ao perfil certo e encerra as assinaturas na expiração', () => {
    jest.useFakeTimers();
    try {
      const eventos = new EventosRestauranteService();
      const exp = Math.floor(Date.now() / 1000) + 2;
      const observar = (restauranteId: string, role: Papel) => {
        const next = jest.fn();
        const complete = jest.fn();
        eventos
          .acompanhar({ restauranteId, role, exp })
          .subscribe({ next, complete });
        return { next, complete };
      };
      const cozinha = observar('A', 'COZINHEIRO');
      const salao = observar('A', 'GARCOM');
      const outro = observar('B', 'ADMIN');
      eventos.publicar('A', 'novoPedido', { id: '1' });
      eventos.publicar('A', 'statusPedidoAlterado', { id: '1' });
      expect(cozinha.next.mock.calls).toEqual([
        [{ type: 'novoPedido', data: { id: '1' } }],
      ]);
      expect(salao.next.mock.calls).toEqual([
        [{ type: 'statusPedidoAlterado', data: { id: '1' } }],
      ]);
      expect(outro.next).not.toHaveBeenCalled();
      jest.advanceTimersByTime(2000);
      expect(salao.complete).toHaveBeenCalledTimes(1);
      eventos.publicar('A', 'statusPedidoAlterado', { id: '2' });
      expect(salao.next).toHaveBeenCalledTimes(1);
    } finally {
      jest.useRealTimers();
    }
  });
});
