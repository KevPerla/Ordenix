import { StockInsuficienteError } from '../../../catalogo/domain/errors/stock-insuficiente.error';
import { EstadoPedido } from '../../domain/enums/estado-pedido.enum';
import { LineasDuplicadasError } from '../errors/lineas-duplicadas.error';
import { ProductoNoDisponibleError } from '../errors/producto-no-disponible.error';
import type { EventoPedido, NotificadorPedidos } from '../ports/notificador-pedidos.port';
import type {
  ContextoTransaccional,
  ProductoBloqueado,
  UnidadDeTrabajo,
} from '../ports/unidad-de-trabajo.port';
import { CrearPedidoUseCase, type CrearPedidoInput } from './crear-pedido.use-case';

class UnidadEnMemoria implements UnidadDeTrabajo {
  readonly stock = new Map<string, number>();
  readonly descuentos: [string, number][] = [];
  confirmada = false;

  constructor(private readonly productos: ProductoBloqueado[]) {
    for (const producto of productos) this.stock.set(producto.id, producto.stock);
  }

  async ejecutar<T>(trabajo: (contexto: ContextoTransaccional) => Promise<T>): Promise<T> {
    const respaldo = new Map(this.stock);

    const contexto: ContextoTransaccional = {
      bloquearProductos: async (ids) =>
        this.productos
          .filter((producto) => ids.includes(producto.id))
          .map((producto) => ({ ...producto, stock: this.stock.get(producto.id) ?? 0 })),
      descontarStock: async (id, cantidad) => {
        this.descuentos.push([id, cantidad]);
        this.stock.set(id, (this.stock.get(id) ?? 0) - cantidad);
      },
      asegurarDireccion: async () => 'direccion-1',
      insertarPedido: async () => 'pedido-1',
      insertarLineas: async () => undefined,
      registrarCambioEstado: async () => undefined,
    };

    try {
      const resultado = await trabajo(contexto);
      this.confirmada = true;
      return resultado;
    } catch (error) {
      this.stock.clear();
      respaldo.forEach((valor, clave) => this.stock.set(clave, valor));
      throw error;
    }
  }
}

class NotificadorEspia implements NotificadorPedidos {
  readonly eventos: EventoPedido[] = [];
  publicar(evento: EventoPedido): void {
    this.eventos.push(evento);
  }
}

const PRODUCTOS: ProductoBloqueado[] = [
  { id: 'revuelta', nombre: 'Pupusa revuelta', precio: 1, stock: 10, disponible: true },
  { id: 'horchata', nombre: 'Horchata', precio: 1.25, stock: 1, disponible: true },
  { id: 'tamal', nombre: 'Tamal de elote', precio: 0.9, stock: 5, disponible: false },
];

function solicitud(lineas: CrearPedidoInput['lineas']): CrearPedidoInput {
  return {
    clienteId: 'cliente-1',
    direccionCompleta: 'Colonia Escalón, Calle La Reforma 245, San Salvador',
    referencia: 'Portón negro frente al parque',
    notas: null,
    lineas,
  };
}

describe('CrearPedidoUseCase', () => {
  let unidad: UnidadEnMemoria;
  let notificador: NotificadorEspia;
  let casoDeUso: CrearPedidoUseCase;

  beforeEach(() => {
    unidad = new UnidadEnMemoria(PRODUCTOS);
    notificador = new NotificadorEspia();
    casoDeUso = new CrearPedidoUseCase(unidad, notificador);
  });

  it('crea el pedido, descuenta stock, calcula IVA y notifica en tiempo real', async () => {
    const pedido = await casoDeUso.execute(
      solicitud([
        { productoId: 'revuelta', cantidad: 2 },
        { productoId: 'horchata', cantidad: 1 },
      ]),
    );

    expect(pedido).toMatchObject({ estado: EstadoPedido.CREADO, subtotal: 3.25, impuesto: 0.42, total: 3.67 });
    expect(unidad.stock.get('revuelta')).toBe(8);
    expect(unidad.stock.get('horchata')).toBe(0);
    expect(notificador.eventos).toEqual([
      expect.objectContaining({ tipo: 'PEDIDO_CREADO', pedidoId: 'pedido-1', estado: EstadoPedido.CREADO }),
    ]);
  });

  it('revierte todo si una línea no tiene stock y no notifica', async () => {
    await expect(
      casoDeUso.execute(
        solicitud([
          { productoId: 'revuelta', cantidad: 3 },
          { productoId: 'horchata', cantidad: 5 },
        ]),
      ),
    ).rejects.toBeInstanceOf(StockInsuficienteError);

    expect(unidad.stock.get('revuelta')).toBe(10);
    expect(unidad.confirmada).toBe(false);
    expect(notificador.eventos).toHaveLength(0);
  });

  it('rechaza productos no disponibles', async () => {
    await expect(casoDeUso.execute(solicitud([{ productoId: 'tamal', cantidad: 1 }]))).rejects.toBeInstanceOf(
      ProductoNoDisponibleError,
    );
  });

  it('rechaza el mismo producto repetido en varias líneas', async () => {
    await expect(
      casoDeUso.execute(
        solicitud([
          { productoId: 'revuelta', cantidad: 1 },
          { productoId: 'revuelta', cantidad: 2 },
        ]),
      ),
    ).rejects.toBeInstanceOf(LineasDuplicadasError);
  });
});
