"use client";

import { useState, type FormEvent } from "react";
import { mensajeDeError } from "@/application/errores";
import {
  aUsuarioDeSesion,
  iniciales,
  LONGITUD_MINIMA_CONTRASENA,
  NOMBRE_ROL,
  validarPerfil,
  type Cuenta,
  type DatosPerfil,
} from "@/domain/usuario";
import { autenticacion } from "@/infrastructure/contenedor";
import PanelShell from "@/presentation/components/PanelShell";
import type { Area } from "@/presentation/components/Sidebar";
import Campo, { CLASES_CONTROL } from "@/presentation/components/panel/Campo";
import EncabezadoPanel from "@/presentation/components/panel/EncabezadoPanel";
import Tarjeta from "@/presentation/components/panel/Tarjeta";
import { BOTON_PRIMARIO, BOTON_SECUNDARIO } from "@/presentation/components/panel/estilos";
import { useAuth } from "@/presentation/contexto/AuthContext";
import { useAviso } from "@/presentation/contexto/AvisoContext";
import { formatearFecha } from "@/presentation/formato/fechas";
import { useConsulta } from "@/presentation/hooks/useConsulta";

const DESCRIPCION: Record<Area, string> = {
  cliente: "Mantén tu nombre y teléfono al día para que el repartidor pueda contactarte al entregar.",
  repartidor: "Tus datos de contacto los ve el cliente cuando llevas su pedido en camino.",
  empresa: "Datos de tu cuenta de administración y seguridad de acceso.",
};

type ErroresPerfil = Partial<Record<keyof DatosPerfil, string>>;

function FormularioDatos({
  cuenta,
  alGuardar,
}: {
  cuenta: Cuenta;
  alGuardar: (cuenta: Cuenta) => void;
}) {
  const { mostrarAviso } = useAviso();
  const [valores, setValores] = useState<DatosPerfil>({
    nombreCompleto: cuenta.nombreCompleto,
    telefono: cuenta.telefono,
  });
  const [errores, setErrores] = useState<ErroresPerfil>({});
  const [guardando, setGuardando] = useState(false);

  const sinCambios =
    valores.nombreCompleto.trim() === cuenta.nombreCompleto &&
    valores.telefono.trim() === cuenta.telefono;

  function cambiar(campo: keyof DatosPerfil, valor: string) {
    setValores((previos) => ({ ...previos, [campo]: valor }));
    setErrores((previos) => ({ ...previos, [campo]: undefined }));
  }

  async function guardar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();

    const encontrados = validarPerfil(valores);
    setErrores(encontrados);
    if (Object.keys(encontrados).length > 0) return;

    setGuardando(true);

    try {
      alGuardar(await autenticacion.actualizarPerfil(valores));
      mostrarAviso("Datos actualizados");
    } catch (error: unknown) {
      mostrarAviso(mensajeDeError(error, "No se pudieron guardar tus datos"), "error");
    } finally {
      setGuardando(false);
    }
  }

  return (
    <form onSubmit={guardar} noValidate className="space-y-4 p-5">
      <Campo etiqueta="Nombre completo" htmlFor="nombreCompleto" error={errores.nombreCompleto}>
        <input
          id="nombreCompleto"
          autoComplete="name"
          value={valores.nombreCompleto}
          onChange={(evento) => cambiar("nombreCompleto", evento.target.value)}
          className={CLASES_CONTROL}
        />
      </Campo>

      <Campo
        etiqueta="Teléfono"
        htmlFor="telefono"
        error={errores.telefono}
        ayuda="Número de El Salvador, ej. 7123-4567"
      >
        <input
          id="telefono"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          value={valores.telefono}
          onChange={(evento) => cambiar("telefono", evento.target.value)}
          className={CLASES_CONTROL}
        />
      </Campo>

      <Campo
        etiqueta="Correo"
        htmlFor="correo"
        ayuda="Es tu usuario de acceso y no se puede cambiar"
      >
        <input id="correo" value={cuenta.correo} disabled className={CLASES_CONTROL} />
      </Campo>

      <button type="submit" disabled={guardando || sinCambios} className={BOTON_PRIMARIO}>
        {guardando ? "Guardando…" : "Guardar cambios"}
      </button>
    </form>
  );
}

function FormularioContrasena() {
  const { mostrarAviso } = useAviso();
  const [actual, setActual] = useState("");
  const [nueva, setNueva] = useState("");
  const [confirmacion, setConfirmacion] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  async function guardar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();

    if (nueva !== confirmacion) {
      setError("La confirmación no coincide con la nueva contraseña");
      return;
    }

    setError(null);
    setGuardando(true);

    try {
      await autenticacion.cambiarContrasena(actual, nueva);
      setActual("");
      setNueva("");
      setConfirmacion("");
      mostrarAviso("Contraseña actualizada");
    } catch (causa: unknown) {
      setError(mensajeDeError(causa, "No se pudo cambiar la contraseña"));
    } finally {
      setGuardando(false);
    }
  }

  return (
    <form onSubmit={guardar} noValidate className="space-y-4 p-5">
      <Campo etiqueta="Contraseña actual" htmlFor="actual">
        <input
          id="actual"
          type="password"
          autoComplete="current-password"
          value={actual}
          onChange={(evento) => setActual(evento.target.value)}
          className={CLASES_CONTROL}
        />
      </Campo>

      <Campo
        etiqueta="Nueva contraseña"
        htmlFor="nueva"
        ayuda={`Mínimo ${LONGITUD_MINIMA_CONTRASENA} caracteres`}
      >
        <input
          id="nueva"
          type="password"
          autoComplete="new-password"
          value={nueva}
          onChange={(evento) => setNueva(evento.target.value)}
          className={CLASES_CONTROL}
        />
      </Campo>

      <Campo
        etiqueta="Confirmar nueva contraseña"
        htmlFor="confirmacion"
        error={error ?? undefined}
      >
        <input
          id="confirmacion"
          type="password"
          autoComplete="new-password"
          value={confirmacion}
          onChange={(evento) => setConfirmacion(evento.target.value)}
          className={CLASES_CONTROL}
        />
      </Campo>

      <button
        type="submit"
        disabled={
          guardando ||
          !actual ||
          nueva.length < LONGITUD_MINIMA_CONTRASENA ||
          !confirmacion
        }
        className={BOTON_SECUNDARIO}
      >
        {guardando ? "Actualizando…" : "Cambiar contraseña"}
      </button>
    </form>
  );
}

function Dato({ etiqueta, children }: { etiqueta: string; children: string }) {
  return (
    <div className="flex justify-between gap-3 px-5 py-3">
      <dt className="text-ink-500">{etiqueta}</dt>
      <dd className="numero-tabular text-right font-semibold text-ink-900">{children}</dd>
    </div>
  );
}

export default function PerfilCuenta({ area }: { area: Area }) {
  const { actualizarUsuario } = useAuth();
  const consulta = useConsulta(() => autenticacion.miCuenta(), [], {
    respaldo: "No se pudo cargar tu perfil",
  });
  const [editada, setEditada] = useState<Cuenta | null>(null);
  const cuenta = editada ?? consulta.datos;

  function alGuardar(nueva: Cuenta) {
    setEditada(nueva);
    actualizarUsuario(aUsuarioDeSesion(nueva));
  }

  return (
    <PanelShell area={area} titulo="Mi perfil">
      <div className="space-y-6">
        <EncabezadoPanel saludo="Mi cuenta" nombre="Perfil" descripcion={DESCRIPCION[area]} />

        {!cuenta ? (
          consulta.error ? (
            <p role="alert" className="text-[13.5px] text-red-600">
              {consulta.error}
            </p>
          ) : (
            <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
              <div className="esqueleto h-64 rounded-[var(--radius-card)]" />
              <div className="esqueleto h-96 rounded-[var(--radius-card)]" />
            </div>
          )
        ) : (
          <div className="grid items-start gap-6 lg:grid-cols-[320px_1fr]">
            <Tarjeta>
              <div className="flex flex-col items-center px-6 py-8 text-center">
                <span
                  aria-hidden="true"
                  className="grid h-20 w-20 place-items-center rounded-[24px] bg-brand-800 text-[26px] font-black tracking-[-0.04em] text-white shadow-[var(--sombra-media)]"
                >
                  {iniciales(cuenta.nombreCompleto)}
                </span>

                <p className="mt-4 text-[17px] font-extrabold tracking-[-0.02em] text-ink-900">
                  {cuenta.nombreCompleto}
                </p>
                <p className="mt-0.5 break-all text-[13px] text-ink-500">{cuenta.correo}</p>

                <span className="mt-3 rounded-full bg-brand-100 px-3 py-1 text-[11.5px] font-bold uppercase tracking-[0.06em] text-brand-700">
                  {NOMBRE_ROL[cuenta.rol]}
                </span>
              </div>

              <dl className="divide-y divide-line-soft border-t border-line-soft text-[13px]">
                <Dato etiqueta="Teléfono">{cuenta.telefono}</Dato>
                <Dato etiqueta="Estado">{cuenta.activo ? "Activa" : "Inactiva"}</Dato>
                <Dato etiqueta="Miembro desde">{formatearFecha(cuenta.createdAt)}</Dato>
              </dl>
            </Tarjeta>

            <div className="space-y-6">
              <Tarjeta titulo="Datos personales" descripcion="Nombre y teléfono de contacto">
                <FormularioDatos
                  key={`${cuenta.nombreCompleto}|${cuenta.telefono}`}
                  cuenta={cuenta}
                  alGuardar={alGuardar}
                />
              </Tarjeta>

              <Tarjeta titulo="Seguridad" descripcion="Cambia la contraseña con la que inicias sesión">
                <FormularioContrasena />
              </Tarjeta>
            </div>
          </div>
        )}
      </div>
    </PanelShell>
  );
}
