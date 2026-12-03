import { io, type Socket } from "socket.io-client";
import type { AlmacenSesion } from "@/application/puertos/autenticacion";
import type { CanalTiempoReal, EstadoConexion } from "@/application/puertos/tiempo-real";
import type { EventoPedido } from "@/domain/pedido";
import { nuevaCorrelacion } from "../http/correlacion";

const EVENTO_PEDIDO = "pedido.evento";

export class CanalSocket implements CanalTiempoReal {
  private socket: Socket | null = null;
  private estadoActual: EstadoConexion = "desconectado";
  private readonly oyentesPedido = new Set<(evento: EventoPedido) => void>();
  private readonly oyentesEstado = new Set<(estado: EstadoConexion) => void>();

  constructor(
    private readonly baseUrl: string,
    private readonly sesion: AlmacenSesion,
  ) {}

  conectar(): void {
    if (this.socket || !this.sesion.leer()) {
      return;
    }

    this.cambiarEstado("conectando");

    const socket = io(`${this.baseUrl}/tiempo-real`, {
      transports: ["websocket", "polling"],
      auth: (responder) =>
        responder({ token: this.sesion.leer(), correlationId: nuevaCorrelacion() }),
      reconnectionDelayMax: 5_000,
    });

    socket.on("connect", () => this.cambiarEstado("en-vivo"));
    socket.on("disconnect", () => this.cambiarEstado("conectando"));
    socket.on("connect_error", () => this.cambiarEstado("conectando"));
    socket.on(EVENTO_PEDIDO, (evento: EventoPedido) =>
      this.oyentesPedido.forEach((oyente) => oyente(evento)),
    );

    this.socket = socket;
  }

  desconectar(): void {
    this.socket?.removeAllListeners();
    this.socket?.disconnect();
    this.socket = null;
    this.cambiarEstado("desconectado");
  }

  alEventoPedido(oyente: (evento: EventoPedido) => void): () => void {
    this.oyentesPedido.add(oyente);
    return () => this.oyentesPedido.delete(oyente);
  }

  alCambiarEstado(oyente: (estado: EstadoConexion) => void): () => void {
    this.oyentesEstado.add(oyente);
    return () => this.oyentesEstado.delete(oyente);
  }

  estado(): EstadoConexion {
    return this.estadoActual;
  }

  private cambiarEstado(estado: EstadoConexion): void {
    if (estado === this.estadoActual) return;
    this.estadoActual = estado;
    this.oyentesEstado.forEach((oyente) => oyente(estado));
  }
}
