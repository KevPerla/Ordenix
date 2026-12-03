import { describe, expect, it } from "vitest";
import { esNombreVerosimil, esTextoDeRelleno, TELEFONO_EL_SALVADOR } from "./datos-verosimiles";
import { fechaDelEstado, folio, puedeAvanzarA, totalVendido, validarDireccion, type Pedido } from "./pedido";

function pedido(parcial: Partial<Pedido>): Pedido {
  return {
    id: "d7e0ba83-3f19-4686-a390-7ad7f0400c89",
    clienteId: "cliente-1",
    repartidorId: null,
    estado: "CREADO",
    estadosPosibles: ["PAGADO", "CANCELADO"],
    cerrado: false,
    subtotal: 2.9,
    impuesto: 0.38,
    total: 3.28,
    unidades: 3,
    notas: null,
    entrega: { direccion: "Colonia Escalón, Calle La Reforma 245", referencia: null, cliente: "Mariana López", telefono: "7123-4567" },
    lineas: [],
    historial: [{ estado: "CREADO", fecha: "2026-12-01T10:00:00Z" }],
    createdAt: "2026-12-01T10:00:00Z",
    updatedAt: "2026-12-01T10:00:00Z",
    ...parcial,
  };
}

describe("pedido", () => {
  it("solo ofrece los estados que permite la API", () => {
    expect(puedeAvanzarA(pedido({}), "PAGADO")).toBe(true);
    expect(puedeAvanzarA(pedido({}), "ENTREGADO")).toBe(false);
  });

  it("muestra un folio corto y legible", () => {
    expect(folio(pedido({}))).toBe("#D7E0BA83");
  });

  it("encuentra la hora de cada estado en el historial", () => {
    expect(fechaDelEstado(pedido({}), "CREADO")).toBe("2026-12-01T10:00:00Z");
    expect(fechaDelEstado(pedido({}), "PAGADO")).toBeUndefined();
  });

  it("no suma los pedidos cancelados en las ventas", () => {
    expect(totalVendido([pedido({ total: 3.28 }), pedido({ total: 5, estado: "CANCELADO" })])).toBe(3.28);
  });

  it("exige una dirección exacta y real", () => {
    expect(validarDireccion("Col. Centro")).not.toBeNull();
    expect(validarDireccion("Calle test 123, colonia asdf")).not.toBeNull();
    expect(validarDireccion("Colonia Escalón, Calle La Reforma 245, San Salvador")).toBeNull();
  });
});

describe("datos verosímiles", () => {
  it("rechaza textos de relleno y acepta datos reales", () => {
    expect(esTextoDeRelleno("foo")).toBe(true);
    expect(esTextoDeRelleno("Bar El Rincón")).toBe(false);
    expect(esNombreVerosimil("José Martínez")).toBe(true);
    expect(esNombreVerosimil("Test User")).toBe(false);
    expect(TELEFONO_EL_SALVADOR.test("7123-4567")).toBe(true);
    expect(TELEFONO_EL_SALVADOR.test("1234-5678")).toBe(false);
  });
});
