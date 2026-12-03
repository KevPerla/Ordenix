import { EstadoPedido } from '../enums/estado-pedido.enum';
import { PedidoSinLineasError } from '../errors/pedido-sin-lineas.error';
import { TransicionInvalidaError } from '../errors/transicion-invalida.error';
import { LineaPedido } from './linea-pedido.entity';
import { Pedido } from './pedido.entity';

function crearPedido(estado = EstadoPedido.CREADO, lineas = [new LineaPedido('p1', 'Pupusa revuelta', 3, 1)]) {
  return new Pedido({
    id: 'pedido-1',
    clienteId: 'cliente-1',
    repartidorId: null,
    estado,
    lineas,
    entrega: {
      direccion: 'Colonia Escalón, Calle La Reforma 245, San Salvador',
      referencia: null,
      cliente: 'Mariana López',
      telefono: '7123-4567',
    },
    historial: [],
    notas: null,
    createdAt: new Date('2026-12-01T10:00:00Z'),
    updatedAt: new Date('2026-12-01T10:00:00Z'),
  });
}

describe('Pedido (máquina de estados)', () => {
  it('recorre el flujo completo hasta ENTREGADO y registra cada cambio', () => {
    const pedido = crearPedido();

    for (const destino of [
      EstadoPedido.PAGADO,
      EstadoPedido.EN_PREPARACION,
      EstadoPedido.EN_CAMINO,
      EstadoPedido.ENTREGADO,
    ]) {
      pedido.cambiarEstado(destino);
    }

    expect(pedido.estado).toBe(EstadoPedido.ENTREGADO);
    expect(pedido.estaCerrado()).toBe(true);
    expect(pedido.historial.map((cambio) => cambio.estado)).toEqual([
      EstadoPedido.PAGADO,
      EstadoPedido.EN_PREPARACION,
      EstadoPedido.EN_CAMINO,
      EstadoPedido.ENTREGADO,
    ]);
  });

  it('devuelve el estado anterior al cambiar', () => {
    expect(crearPedido().cambiarEstado(EstadoPedido.PAGADO)).toBe(EstadoPedido.CREADO);
  });

  it('rechaza saltos que la máquina de estados no permite', () => {
    const pedido = crearPedido();

    expect(() => pedido.cambiarEstado(EstadoPedido.ENTREGADO)).toThrow(TransicionInvalidaError);
    expect(pedido.estado).toBe(EstadoPedido.CREADO);
  });

  it.each([EstadoPedido.ENTREGADO, EstadoPedido.CANCELADO])(
    'no admite cambios desde el estado final %s',
    (final) => {
      const pedido = crearPedido(final);

      expect(pedido.transicionesPosibles()).toEqual([]);
      expect(() => pedido.cambiarEstado(EstadoPedido.PAGADO)).toThrow(TransicionInvalidaError);
    },
  );

  it('no permite cancelar un pedido que ya va en camino', () => {
    expect(crearPedido(EstadoPedido.EN_CAMINO).puedeTransicionarA(EstadoPedido.CANCELADO)).toBe(false);
  });

  it('calcula subtotal, IVA del 13 % y total', () => {
    const pedido = crearPedido(EstadoPedido.CREADO, [
      new LineaPedido('p1', 'Pupusa revuelta', 2, 1),
      new LineaPedido('p2', 'Horchata', 1, 1.25),
    ]);

    expect(pedido.subtotal).toBe(3.25);
    expect(pedido.impuesto).toBe(0.42);
    expect(pedido.total).toBe(3.67);
    expect(pedido.unidades).toBe(3);
  });

  it('no existe un pedido sin líneas', () => {
    expect(() => crearPedido(EstadoPedido.CREADO, [])).toThrow(PedidoSinLineasError);
  });
});
