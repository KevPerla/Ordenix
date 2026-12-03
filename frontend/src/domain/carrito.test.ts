import { describe, expect, it } from "vitest";
import {
  agregarProducto,
  cambiarCantidad,
  CARRITO_VACIO,
  resumirCarrito,
  sincronizarConCatalogo,
} from "./carrito";
import type { Producto } from "./catalogo";

function producto(id: string, nombre: string, precio: number, stock: number, disponible = true): Producto {
  return {
    id,
    categoriaId: "pupusas",
    nombre,
    descripcion: null,
    precioSinIva: precio,
    iva: 0,
    precioConIva: 0,
    imagenUrl: null,
    stock,
    disponible,
    createdAt: "2026-12-01T10:00:00Z",
    updatedAt: "2026-12-01T10:00:00Z",
  };
}

const revuelta = producto("revuelta", "Pupusa revuelta", 1, 3);
const horchata = producto("horchata", "Horchata de morro", 1.25, 10);

describe("carrito", () => {
  it("calcula subtotal sin IVA, IVA del 13 % y total", () => {
    let carrito = agregarProducto(CARRITO_VACIO, revuelta, 2);
    carrito = agregarProducto(carrito, horchata);

    expect(resumirCarrito(carrito)).toEqual({ unidades: 3, subtotal: 3.25, iva: 0.42, total: 3.67 });
  });

  it("no deja pasar del stock disponible", () => {
    const carrito = agregarProducto(CARRITO_VACIO, revuelta, 10);
    expect(carrito[0].cantidad).toBe(3);
    expect(agregarProducto(carrito, revuelta)).toBe(carrito);
  });

  it("quita la línea cuando la cantidad llega a cero", () => {
    const carrito = cambiarCantidad(agregarProducto(CARRITO_VACIO, revuelta), "revuelta", 0);
    expect(carrito).toEqual([]);
  });

  it("se sincroniza con el catálogo: nuevo precio, stock menor y productos retirados", () => {
    const carrito = agregarProducto(agregarProducto(CARRITO_VACIO, revuelta, 3), horchata, 2);
    const sincronizado = sincronizarConCatalogo(carrito, [
      { ...revuelta, precioSinIva: 1.1, stock: 1 },
      { ...horchata, disponible: false },
    ]);

    expect(sincronizado).toEqual([
      expect.objectContaining({ productoId: "revuelta", precioSinIva: 1.1, cantidad: 1 }),
    ]);
  });
});
