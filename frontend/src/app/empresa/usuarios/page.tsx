"use client";

import { useState, type FormEvent } from "react";
import { mensajeDeError } from "@/application/errores";
import {
  iniciales,
  LONGITUD_MINIMA_CONTRASENA,
  NOMBRE_ROL,
  type Cuenta,
  type DatosNuevaCuenta,
  type Rol,
} from "@/domain/usuario";
import { usuarios } from "@/infrastructure/contenedor";
import PanelShell from "@/presentation/components/PanelShell";
import Campo, { CLASES_CONTROL } from "@/presentation/components/panel/Campo";
import Dialogo from "@/presentation/components/panel/Dialogo";
import EncabezadoPanel from "@/presentation/components/panel/EncabezadoPanel";
import EstadoVacio from "@/presentation/components/panel/EstadoVacio";
import Tarjeta from "@/presentation/components/panel/Tarjeta";
import {
  BOTON_COMPACTO,
  BOTON_COMPACTO_PELIGRO,
  BOTON_PRIMARIO,
  BOTON_SECUNDARIO,
} from "@/presentation/components/panel/estilos";
import { IconoUsuarios } from "@/presentation/components/panel/iconos";
import { useAuth } from "@/presentation/contexto/AuthContext";
import { useAviso } from "@/presentation/contexto/AvisoContext";
import { formatearFecha } from "@/presentation/formato/fechas";
import { useConsulta } from "@/presentation/hooks/useConsulta";

type Filtro = "TODOS" | Rol;

const FILTROS: { valor: Filtro; etiqueta: string }[] = [
  { valor: "TODOS", etiqueta: "Todos" },
  { valor: "CLIENTE", etiqueta: "Clientes" },
  { valor: "REPARTIDOR", etiqueta: "Repartidores" },
  { valor: "ADMINISTRADOR", etiqueta: "Administradores" },
];

const COLOR_ROL: Record<Rol, string> = {
  CLIENTE: "bg-ink-100 text-ink-600",
  REPARTIDOR: "bg-amber-50 text-amber-700",
  ADMINISTRADOR: "bg-brand-100 text-brand-700",
};

const VACIO: DatosNuevaCuenta = {
  nombreCompleto: "",
  correo: "",
  telefono: "",
  password: "",
  rol: "REPARTIDOR",
};

export default function EmpresaUsuariosPage() {
  const { usuario } = useAuth();
  const { mostrarAviso } = useAviso();

  const [filtro, setFiltro] = useState<Filtro>("TODOS");
  const [abierto, setAbierto] = useState(false);
  const [valores, setValores] = useState<DatosNuevaCuenta>(VACIO);
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [porCambiar, setPorCambiar] = useState<Cuenta | null>(null);

  const consulta = useConsulta(() => usuarios.listar(), [], {
    respaldo: "No se pudo cargar el equipo",
  });

  const todas = consulta.datos ?? [];
  const visibles = filtro === "TODOS" ? todas : todas.filter((cuenta) => cuenta.rol === filtro);

  function contar(valor: Filtro): number {
    return valor === "TODOS" ? todas.length : todas.filter((cuenta) => cuenta.rol === valor).length;
  }

  function cambiar<K extends keyof DatosNuevaCuenta>(campo: K, valor: DatosNuevaCuenta[K]) {
    setValores((previos) => ({ ...previos, [campo]: valor }));
    setError(null);
  }

  function abrirNuevo() {
    setValores(VACIO);
    setError(null);
    setAbierto(true);
  }

  async function crear(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setGuardando(true);

    try {
      const creada = await usuarios.crear(valores);
      mostrarAviso(`${NOMBRE_ROL[creada.rol]} ${creada.nombreCompleto} registrado`);
      setAbierto(false);
      setFiltro(creada.rol);
      consulta.recargar();
    } catch (causa: unknown) {
      setError(mensajeDeError(causa, "No se pudo registrar la cuenta"));
    } finally {
      setGuardando(false);
    }
  }

  async function alternar(cuenta: Cuenta) {
    setPorCambiar(null);

    try {
      await usuarios.alternarActivo(cuenta);
      mostrarAviso(cuenta.activo ? "Cuenta desactivada" : "Cuenta reactivada");
      consulta.recargar();
    } catch (causa: unknown) {
      mostrarAviso(mensajeDeError(causa, "No se pudo cambiar el estado de la cuenta"), "error");
    }
  }

  return (
    <PanelShell area="empresa" titulo="Usuarios">
      <div className="space-y-6">
        <EncabezadoPanel
          saludo="Equipo"
          nombre="Usuarios"
          descripcion="Registra repartidores y administradores, y desactiva el acceso de quien ya no forma parte de la operación."
          accion={
            <button type="button" onClick={abrirNuevo} className={BOTON_PRIMARIO}>
              Nuevo integrante
            </button>
          }
        />

        <div role="tablist" aria-label="Filtrar por rol" className="flex flex-wrap gap-2">
          {FILTROS.map(({ valor, etiqueta }) => {
            const activo = filtro === valor;

            return (
              <button
                key={valor}
                type="button"
                role="tab"
                aria-selected={activo}
                onClick={() => setFiltro(valor)}
                className={`presionable inline-flex h-9 items-center gap-2 rounded-full border px-4 text-[13px] font-bold transition-colors ${
                  activo
                    ? "border-brand-800 bg-brand-800 text-white"
                    : "border-line bg-surface text-ink-600 hover:border-brand-300 hover:text-brand-700"
                }`}
              >
                {etiqueta}
                <span
                  className={`numero-tabular rounded-full px-1.5 text-[11px] ${
                    activo ? "bg-white/15" : "bg-ink-100 text-ink-500"
                  }`}
                >
                  {consulta.cargando ? "·" : contar(valor)}
                </span>
              </button>
            );
          })}
        </div>

        <Tarjeta
          titulo="Cuentas"
          descripcion={`${visibles.length} ${visibles.length === 1 ? "cuenta" : "cuentas"}`}
        >
          {consulta.cargando ? (
            <div className="space-y-2 p-5">
              {[0, 1, 2].map((fila) => (
                <div key={fila} className="esqueleto h-14 rounded-xl" />
              ))}
            </div>
          ) : consulta.error && todas.length === 0 ? (
            <p role="alert" className="px-5 py-6 text-[13.5px] text-red-600">
              {consulta.error}
            </p>
          ) : visibles.length === 0 ? (
            <EstadoVacio
              icono={IconoUsuarios}
              titulo="Sin cuentas en este grupo"
              descripcion="Registra un integrante nuevo para que pueda iniciar sesión con su rol."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left">
                <thead>
                  <tr className="border-b border-line-soft text-[11.5px] font-bold uppercase tracking-[0.06em] text-ink-500">
                    <th className="px-5 py-3">Persona</th>
                    <th className="px-3 py-3">Teléfono</th>
                    <th className="px-3 py-3">Rol</th>
                    <th className="px-3 py-3">Alta</th>
                    <th className="px-5 py-3 text-right">Acceso</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-line-soft">
                  {visibles.map((cuenta) => {
                    const esYo = cuenta.id === usuario?.id;

                    return (
                      <tr key={cuenta.id} className="text-[13.5px]">
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-3">
                            <span
                              aria-hidden="true"
                              className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl text-[12px] font-black ${
                                cuenta.activo ? "bg-brand-800 text-white" : "bg-ink-100 text-ink-400"
                              }`}
                            >
                              {iniciales(cuenta.nombreCompleto)}
                            </span>
                            <div className="min-w-0">
                              <p
                                className={`font-bold ${cuenta.activo ? "text-ink-900" : "text-ink-400"}`}
                              >
                                {cuenta.nombreCompleto}
                                {esYo && (
                                  <span className="ml-2 text-[11px] font-semibold text-ink-500">(tú)</span>
                                )}
                              </p>
                              <p className="truncate text-[12px] text-ink-500">{cuenta.correo}</p>
                            </div>
                          </div>
                        </td>
                        <td className="numero-tabular px-3 py-3 text-ink-700">
                          <a href={`tel:${cuenta.telefono.replace(/[^\d+]/g, "")}`} className="hover:text-brand-700">
                            {cuenta.telefono}
                          </a>
                        </td>
                        <td className="px-3 py-3">
                          <span
                            className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${COLOR_ROL[cuenta.rol]}`}
                          >
                            {NOMBRE_ROL[cuenta.rol]}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-ink-500">{formatearFecha(cuenta.createdAt)}</td>
                        <td className="px-5 py-3 text-right">
                          {esYo ? (
                            <span className="text-[12px] font-semibold text-ink-400">Tu cuenta</span>
                          ) : (
                            <button
                              type="button"
                              aria-label={`${cuenta.activo ? "Desactivar" : "Reactivar"} a ${cuenta.nombreCompleto}`}
                              onClick={() => setPorCambiar(cuenta)}
                              className={cuenta.activo ? BOTON_COMPACTO_PELIGRO : BOTON_COMPACTO}
                            >
                              {cuenta.activo ? "Desactivar" : "Reactivar"}
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Tarjeta>
      </div>

      <Dialogo
        abierto={abierto}
        onCerrar={() => setAbierto(false)}
        titulo="Nuevo integrante"
        descripcion="La persona inicia sesión con este correo y contraseña; pídele cambiarla desde su perfil."
      >
        <form onSubmit={crear} noValidate className="space-y-4">
          <Campo etiqueta="Rol" htmlFor="rol">
            <select
              id="rol"
              value={valores.rol}
              onChange={(evento) => cambiar("rol", evento.target.value as DatosNuevaCuenta["rol"])}
              className={CLASES_CONTROL}
            >
              <option value="REPARTIDOR">Repartidor</option>
              <option value="ADMINISTRADOR">Administrador</option>
            </select>
          </Campo>

          <Campo etiqueta="Nombre completo" htmlFor="nuevoNombre">
            <input
              id="nuevoNombre"
              autoComplete="off"
              value={valores.nombreCompleto}
              onChange={(evento) => cambiar("nombreCompleto", evento.target.value)}
              placeholder="Ej. Carlos Alberto Mejía"
              className={CLASES_CONTROL}
            />
          </Campo>

          <div className="grid gap-4 sm:grid-cols-2">
            <Campo etiqueta="Correo" htmlFor="nuevoCorreo">
              <input
                id="nuevoCorreo"
                type="email"
                autoComplete="off"
                value={valores.correo}
                onChange={(evento) => cambiar("correo", evento.target.value)}
                className={CLASES_CONTROL}
              />
            </Campo>

            <Campo etiqueta="Teléfono" htmlFor="nuevoTelefono">
              <input
                id="nuevoTelefono"
                type="tel"
                inputMode="tel"
                value={valores.telefono}
                onChange={(evento) => cambiar("telefono", evento.target.value)}
                placeholder="7123-4567"
                className={CLASES_CONTROL}
              />
            </Campo>
          </div>

          <Campo
            etiqueta="Contraseña inicial"
            htmlFor="nuevaContrasena"
            ayuda={`Mínimo ${LONGITUD_MINIMA_CONTRASENA} caracteres`}
            error={error ?? undefined}
          >
            <input
              id="nuevaContrasena"
              type="password"
              autoComplete="new-password"
              value={valores.password}
              onChange={(evento) => cambiar("password", evento.target.value)}
              className={CLASES_CONTROL}
            />
          </Campo>

          <div className="flex flex-col-reverse gap-2 sm:flex-row">
            <button type="button" onClick={() => setAbierto(false)} className={`${BOTON_SECUNDARIO} flex-1`}>
              Cancelar
            </button>
            <button type="submit" disabled={guardando} className={`${BOTON_PRIMARIO} flex-1`}>
              {guardando ? "Registrando…" : "Registrar"}
            </button>
          </div>
        </form>
      </Dialogo>

      <Dialogo
        abierto={porCambiar !== null}
        onCerrar={() => setPorCambiar(null)}
        titulo={
          porCambiar?.activo
            ? `¿Desactivar a ${porCambiar.nombreCompleto}?`
            : `¿Reactivar a ${porCambiar?.nombreCompleto ?? "la cuenta"}?`
        }
        descripcion={
          porCambiar?.activo
            ? "No podrá iniciar sesión. Sus pedidos e historial se conservan y puedes reactivarla cuando quieras."
            : "Podrá iniciar sesión de nuevo con su correo y contraseña."
        }
      >
        <div className="flex flex-col-reverse gap-2 sm:flex-row">
          <button type="button" onClick={() => setPorCambiar(null)} className={`${BOTON_SECUNDARIO} flex-1`}>
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => porCambiar && void alternar(porCambiar)}
            className={
              porCambiar?.activo
                ? "presionable inline-flex h-11 flex-1 items-center justify-center rounded-[var(--radius-control)] bg-red-600 px-5 text-[14px] font-bold text-white hover:bg-red-700"
                : `${BOTON_PRIMARIO} flex-1`
            }
          >
            {porCambiar?.activo ? "Desactivar cuenta" : "Reactivar cuenta"}
          </button>
        </div>
      </Dialogo>
    </PanelShell>
  );
}
