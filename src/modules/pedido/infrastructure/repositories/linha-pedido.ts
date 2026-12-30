import type { StatusPedido } from '../../domain/pedido.entity';

export interface LinhaPedido {
  id: string;
  mesa_id: string;
  garcom_id: string;
  status: StatusPedido;
  valor_total: string;
  created_at: Date;
  tempo_preparo: number | null;
  tempo_espera: number | null;
}

export type EstadoPedido = Pick<LinhaPedido, 'status' | 'garcom_id'>;
