import { esNombreVerosimil, TELEFONO_EL_SALVADOR } from "./datos-verosimiles";

export type Rol = "CLIENTE" | "ADMINISTRADOR" | "REPARTIDOR";

export interface Usuario {
  id: string;
  nombre: string;
  email: string;
  rol: Rol;
}

export interface Credenciales {
  correo: string;
  password: string;
}

export interface DatosRegistro extends Credenciales {
  nombreCompleto: string;
  telefono: string;
}

export interface AreaDeRol {
  rol: Rol;
  area: string;
  lema: string;
  permisos: string[];
}

export function primerNombre(usuario: Usuario | null): string | undefined {
  return usuario?.nombre.split(" ")[0];
}

export interface Cuenta {
  id: string;
  nombreCompleto: string;
  correo: string;
  telefono: string;
  rol: Rol;
  activo: boolean;
  createdAt: string;
}

export interface DatosPerfil {
  nombreCompleto: string;
  telefono: string;
}

export interface DatosNuevaCuenta extends DatosRegistro {
  rol: Exclude<Rol, "CLIENTE">;
}

export const LONGITUD_MINIMA_CONTRASENA = 8;

export function validarPerfil(datos: DatosPerfil): Partial<Record<keyof DatosPerfil, string>> {
  const errores: Partial<Record<keyof DatosPerfil, string>> = {};

  if (!esNombreVerosimil(datos.nombreCompleto)) {
    errores.nombreCompleto = "Escribe nombre y apellido reales";
  }

  if (!TELEFONO_EL_SALVADOR.test(datos.telefono.trim())) {
    errores.telefono = "Usa un número de El Salvador, ej. 7123-4567";
  }

  return errores;
}

export function aUsuarioDeSesion(cuenta: Cuenta): Usuario {
  return { id: cuenta.id, nombre: cuenta.nombreCompleto, email: cuenta.correo, rol: cuenta.rol };
}

export const NOMBRE_ROL: Record<Rol, string> = {
  CLIENTE: "Cliente",
  ADMINISTRADOR: "Administrador",
  REPARTIDOR: "Repartidor",
};

export function iniciales(nombre: string): string {
  return nombre
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((parte) => parte[0].toUpperCase())
    .join("");
}
