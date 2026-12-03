import type { Cuenta, DatosNuevaCuenta, Rol } from "@/domain/usuario";

export interface UsuariosRepositorio {
  listar(rol?: Rol): Promise<Cuenta[]>;
  crear(datos: DatosNuevaCuenta): Promise<Cuenta>;
  cambiarActivo(id: string, activo: boolean): Promise<Cuenta>;
}
