import type { EventoPedido } from "@/domain/pedido";

export type EstadoConexion = "desconectado" | "conectando" | "en-vivo";

export interface CanalTiempoReal {
  conectar(): void;
  desconectar(): void;
  alEventoPedido(oyente: (evento: EventoPedido) => void): () => void;
  alCambiarEstado(oyente: (estado: EstadoConexion) => void): () => void;
  estado(): EstadoConexion;
}
