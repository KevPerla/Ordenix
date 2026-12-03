import { LineaPedido } from '../../domain/entities/linea-pedido.entity';
import { Pedido } from '../../domain/entities/pedido.entity';
import { EstadoPedido } from '../../domain/enums/estado-pedido.enum';
import { AccesoAlPedidoDenegadoError } from '../errors/acceso-al-pedido-denegado.error';
import { EstadoNoPermitidoError } from '../errors/estado-no-permitido.error';
import { PedidoModificadoError } from '../errors/pedido-modificado.error';
import { PedidoNoEncontradoError } from '../errors/pedido-no-encontrado.error';
import type { EventoPedido, NotificadorPedidos } from '../ports/notificador-pedidos.port';
import type { PedidoRepository } from '../ports/pedido.repository.port';
import { CambiarEstadoPedidoUseCase } from './cambiar-estado-pedido.use-case';

function pedidoEn(estado: EstadoPedido, repartidorId: string | null = null): Pedido {
  return new Pedido({
    id: 'pedido-1',
    clienteId: 'cliente-1',
    repartidorId,
    estado,
    lineas: [new LineaPedido('p1', 'Pupusa revuelta', 2, 1)],
    entrega: {
      direccion: 'Residencial Santa Teresa, pasaje 3, casa 14, Santa Tecla',
      referencia: null,
      cliente: 'Carlos Hernández',
      telefono: '7788-1020',
    },
    historial: [],
    notas: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  });
}

class RepositorioFalso implements PedidoRepository {
  guardado = true;
  constructor(public pedido: Pedido | null) {}
  findById = async () => this.pedido;
  findAll = async () => (this.pedido ? [this.pedido] : []);
  guardarCambioEstado = async () => this.guardado;
}

class NotificadorEspia implements NotificadorPedidos {
  readonly eventos: EventoPedido[] = [];
  publicar(evento: EventoPedido): void {
    this.eventos.push(evento);
  }
}

describe('CambiarEstadoPedidoUseCase', () => {
  it('el administrador confirma el pago y se notifica el cambio', async () => {
    const repositorio = new RepositorioFalso(pedidoEn(EstadoPedido.CREADO));
    const notificador = new NotificadorEspia();

    const pedido = await new CambiarEstadoPedidoUseCase(repositorio, notificador).execute({
      pedidoId: 'pedido-1',
      destino: EstadoPedido.PAGADO,
      usuarioId: 'admin-1',
      esRepartidor: false,
    });

    expect(pedido.estado).toBe(EstadoPedido.PAGADO);
    expect(notificador.eventos[0]).toMatchObject({
      tipo: 'ESTADO_CAMBIADO',
      estado: EstadoPedido.PAGADO,
      estadoAnterior: EstadoPedido.CREADO,
    });
  });

  it('el repartidor que sale a entregar queda asignado al pedido', async () => {
    const repositorio = new RepositorioFalso(pedidoEn(EstadoPedido.EN_PREPARACION));

    const pedido = await new CambiarEstadoPedidoUseCase(repositorio, new NotificadorEspia()).execute({
      pedidoId: 'pedido-1',
      destino: EstadoPedido.EN_CAMINO,
      usuarioId: 'moto-7',
      esRepartidor: true,
    });

    expect(pedido.repartidorId).toBe('moto-7');
  });

  it('el repartidor no puede confirmar pagos', async () => {
    const casoDeUso = new CambiarEstadoPedidoUseCase(
      new RepositorioFalso(pedidoEn(EstadoPedido.CREADO)),
      new NotificadorEspia(),
    );

    await expect(
      casoDeUso.execute({ pedidoId: 'pedido-1', destino: EstadoPedido.PAGADO, usuarioId: 'moto-7', esRepartidor: true }),
    ).rejects.toBeInstanceOf(EstadoNoPermitidoError);
  });

  it('un repartidor no puede entregar el pedido de otro', async () => {
    const casoDeUso = new CambiarEstadoPedidoUseCase(
      new RepositorioFalso(pedidoEn(EstadoPedido.EN_CAMINO, 'moto-1')),
      new NotificadorEspia(),
    );

    await expect(
      casoDeUso.execute({ pedidoId: 'pedido-1', destino: EstadoPedido.ENTREGADO, usuarioId: 'moto-2', esRepartidor: true }),
    ).rejects.toBeInstanceOf(AccesoAlPedidoDenegadoError);
  });

  it('responde conflicto si otra persona cambió el pedido primero', async () => {
    const repositorio = new RepositorioFalso(pedidoEn(EstadoPedido.PAGADO));
    repositorio.guardado = false;
    const notificador = new NotificadorEspia();

    await expect(
      new CambiarEstadoPedidoUseCase(repositorio, notificador).execute({
        pedidoId: 'pedido-1',
        destino: EstadoPedido.EN_PREPARACION,
        usuarioId: 'admin-1',
        esRepartidor: false,
      }),
    ).rejects.toBeInstanceOf(PedidoModificadoError);
    expect(notificador.eventos).toHaveLength(0);
  });

  it('informa cuando el pedido no existe', async () => {
    await expect(
      new CambiarEstadoPedidoUseCase(new RepositorioFalso(null), new NotificadorEspia()).execute({
        pedidoId: 'no-existe',
        destino: EstadoPedido.PAGADO,
        usuarioId: 'admin-1',
        esRepartidor: false,
      }),
    ).rejects.toBeInstanceOf(PedidoNoEncontradoError);
  });
});
