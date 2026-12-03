"use client";

import { useEffect, useEffectEvent, useSyncExternalStore, type ReactNode } from "react";
import type { EstadoConexion } from "@/application/puertos/tiempo-real";
import { ETIQUETA_ESTADO, folio, type EventoPedido } from "@/domain/pedido";
import type { Usuario } from "@/domain/usuario";
import { tiempoReal } from "@/infrastructure/contenedor";
import { useAuth } from "@/presentation/contexto/AuthContext";
import { useAviso } from "@/presentation/contexto/AvisoContext";
import { formatearMoneda } from "@/presentation/formato/moneda";

const suscribirEstado = (alCambiar: () => void) => tiempoReal.alCambiarEstado(alCambiar);
const leerEstado = () => tiempoReal.estado();
const estadoServidor = (): EstadoConexion => "desconectado";

function avisoPara(usuario: Usuario, evento: EventoPedido): string | null {
  const numero = folio({ id: evento.pedidoId });
  const estado = ETIQUETA_ESTADO[evento.estado].toLowerCase();

  if (usuario.rol === "ADMINISTRADOR" && evento.tipo === "PEDIDO_CREADO") {
    return `Nuevo pedido ${numero} por ${formatearMoneda(evento.total)}`;
  }

  if (usuario.rol === "REPARTIDOR" && evento.estado === "EN_PREPARACION") {
    return `${numero} está listo para salir`;
  }

  if (
    usuario.rol === "CLIENTE" &&
    evento.tipo === "ESTADO_CAMBIADO" &&
    evento.clienteId === usuario.id
  ) {
    return `Tu pedido ${numero} ahora está ${estado}`;
  }

  return null;
}

export function TiempoRealProvider({ children }: { children: ReactNode }) {
  const { usuario } = useAuth();
  const { mostrarAviso } = useAviso();
  const usuarioId = usuario?.id;

  useEffect(() => {
    if (!usuarioId) return;

    tiempoReal.conectar();
    return () => tiempoReal.desconectar();
  }, [usuarioId]);

  const notificar = useEffectEvent((evento: EventoPedido) => {
    const mensaje = usuario ? avisoPara(usuario, evento) : null;
    if (mensaje) mostrarAviso(mensaje);
  });

  useEffect(() => tiempoReal.alEventoPedido(notificar), []);

  return children;
}

export function useEstadoTiempoReal(): EstadoConexion {
  return useSyncExternalStore(suscribirEstado, leerEstado, estadoServidor);
}

export function useEventosPedido(alEvento: (evento: EventoPedido) => void): void {
  const manejar = useEffectEvent(alEvento);

  useEffect(() => tiempoReal.alEventoPedido(manejar), []);
}
