import { Inject, Logger } from '@nestjs/common';
import {
  WebSocketGateway,
  WebSocketServer,
  type OnGatewayConnection,
  type OnGatewayDisconnect,
} from '@nestjs/websockets';
import type { Namespace, Socket } from 'socket.io';
import {
  TOKEN_SERVICE_TOKEN,
  type AuthTokenPayload,
  type TokenService,
} from '../../../auth/application/ports/token-service.port';
import { UserRole } from '../../../auth/domain/enums/user-role.enum';
import {
  CABECERA_CORRELACION,
  correlacionActual,
  ejecutarConCorrelacion,
  normalizarCorrelacion,
} from '../../../../shared/infrastructure/observabilidad/contexto-correlacion';
import type {
  EventoPedido,
  NotificadorPedidos,
} from '../../application/ports/notificador-pedidos.port';

export const EVENTO_PEDIDO = 'pedido.evento';

interface DatosConexion {
  auth: AuthTokenPayload;
  correlationId: string;
}

const salaDeRol = (rol: UserRole) => `rol:${rol}`;
const salaDeUsuario = (id: string) => `usuario:${id}`;

@WebSocketGateway({ namespace: '/tiempo-real' })
export class PedidosGateway
  implements NotificadorPedidos, OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  private readonly servidor!: Namespace;

  private readonly logger = new Logger('TiempoReal');

  constructor(
    @Inject(TOKEN_SERVICE_TOKEN)
    private readonly tokens: TokenService,
  ) {}

  async handleConnection(cliente: Socket): Promise<void> {
    const correlationId = normalizarCorrelacion(
      cliente.handshake.auth?.correlationId ?? cliente.handshake.headers[CABECERA_CORRELACION],
    );

    await ejecutarConCorrelacion(correlationId, async () => {
      const token = cliente.handshake.auth?.token;
      const auth = typeof token === 'string' ? await this.tokens.verify(token) : null;

      if (!auth) {
        this.logger.warn({ event: 'ws_rejected', socketId: cliente.id, reason: 'token invalido' });
        cliente.emit('error', { codigo: 'NO_AUTENTICADO' });
        cliente.disconnect(true);
        return;
      }

      const datos: DatosConexion = { auth, correlationId };
      cliente.data = datos;
      await cliente.join([salaDeRol(auth.rol), salaDeUsuario(auth.sub)]);

      this.logger.log({
        event: 'ws_connected',
        socketId: cliente.id,
        userId: auth.sub,
        rol: auth.rol,
        clientes: this.servidor.sockets.size,
      });
    });
  }

  handleDisconnect(cliente: Socket): void {
    const datos = cliente.data as DatosConexion | undefined;

    if (!datos) {
      return;
    }

    ejecutarConCorrelacion(datos.correlationId, () =>
      this.logger.log({
        event: 'ws_disconnected',
        socketId: cliente.id,
        userId: datos.auth.sub,
        rol: datos.auth.rol,
      }),
    );
  }

  publicar(evento: EventoPedido): void {
    const salas = [
      salaDeRol(UserRole.ADMINISTRADOR),
      salaDeRol(UserRole.REPARTIDOR),
      salaDeUsuario(evento.clienteId),
    ];

    const mensaje = {
      ...evento,
      correlationId: correlacionActual(),
      marcaTiempo: new Date().toISOString(),
    };

    this.servidor.to(salas).emit(EVENTO_PEDIDO, mensaje);

    this.logger.log({
      event: 'ws_emitted',
      tipo: evento.tipo,
      pedidoId: evento.pedidoId,
      estado: evento.estado,
      salas,
    });
  }
}
