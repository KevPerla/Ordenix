"use client";

import type { EstadoConexion } from "@/application/puertos/tiempo-real";
import { useEstadoTiempoReal } from "@/presentation/contexto/TiempoRealContext";

const PRESENTACION: Record<EstadoConexion, { texto: string; punto: string; caja: string }> = {
  "en-vivo": {
    texto: "En vivo",
    punto: "bg-emerald-500",
    caja: "border-emerald-200 bg-emerald-50 text-emerald-700",
  },
  conectando: {
    texto: "Reconectando",
    punto: "bg-amber-500",
    caja: "border-amber-200 bg-amber-50 text-amber-700",
  },
  desconectado: {
    texto: "Sin conexión",
    punto: "bg-ink-400",
    caja: "border-line bg-ink-50 text-ink-500",
  },
};

export default function IndicadorEnVivo() {
  const estado = useEstadoTiempoReal();
  const { texto, punto, caja } = PRESENTACION[estado];

  return (
    <span
      role="status"
      aria-live="polite"
      title="Actualizaciones de pedidos en tiempo real"
      className={`inline-flex h-8 items-center gap-2 rounded-full border px-3 text-[12px] font-bold ${caja}`}
    >
      <span className="relative flex h-2 w-2" aria-hidden="true">
        {estado === "en-vivo" && (
          <span className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-60 motion-reduce:animate-none ${punto}`} />
        )}
        <span className={`relative inline-flex h-2 w-2 rounded-full ${punto}`} />
      </span>
      {texto}
    </span>
  );
}
