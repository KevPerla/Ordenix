import { esTextoDeRelleno } from "@/domain/datos-verosimiles";
import {
  LONGITUD_MINIMA_CONTRASENA,
  validarPerfil,
  type Cuenta,
  type DatosNuevaCuenta,
  type Rol,
} from "@/domain/usuario";
import { errorDeValidacion } from "../errores";
import type { UsuariosRepositorio } from "../puertos/usuarios";

export class CasosUsuarios {
  constructor(private readonly repositorio: UsuariosRepositorio) {}

  listar(rol?: Rol): Promise<Cuenta[]> {
    return this.repositorio.listar(rol);
  }

  crear(datos: DatosNuevaCuenta): Promise<Cuenta> {
    const primero = Object.values(validarPerfil(datos))[0];

    if (primero) throw errorDeValidacion(primero);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(datos.correo.trim()) || esTextoDeRelleno(datos.correo)) {
      throw errorDeValidacion("Escribe un correo real");
    }
    if (datos.password.length < LONGITUD_MINIMA_CONTRASENA) {
      throw errorDeValidacion(`La contraseña debe tener al menos ${LONGITUD_MINIMA_CONTRASENA} caracteres`);
    }

    return this.repositorio.crear({
      ...datos,
      nombreCompleto: datos.nombreCompleto.trim(),
      correo: datos.correo.trim().toLowerCase(),
      telefono: datos.telefono.trim(),
    });
  }

  alternarActivo(cuenta: Cuenta): Promise<Cuenta> {
    return this.repositorio.cambiarActivo(cuenta.id, !cuenta.activo);
  }
}
