import type { EstadoPedido } from '../../domain/enums/estado-pedido.enum';

export const NOTIFICADOR_PEDIDOS_TOKEN = Symbol('NotificadorPedidos');

export type TipoEventoPedido = 'PEDIDO_CREADO' | 'ESTADO_CAMBIADO';

export interface EventoPedido {
  tipo: TipoEventoPedido;
  pedidoId: string;
  clienteId: string;
  repartidorId: string | null;
  estado: EstadoPedido;
  estadoAnterior: EstadoPedido | null;
  total: number;
}

export interface NotificadorPedidos {
  publicar(evento: EventoPedido): void;
}
