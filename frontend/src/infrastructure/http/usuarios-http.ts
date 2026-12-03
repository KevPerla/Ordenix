import type { UsuariosRepositorio } from "@/application/puertos/usuarios";
import type { Cuenta, DatosNuevaCuenta, Rol } from "@/domain/usuario";
import type { ClienteHttp } from "./cliente-http";

export class UsuariosHttp implements UsuariosRepositorio {
  constructor(private readonly http: ClienteHttp) {}

  listar(rol?: Rol): Promise<Cuenta[]> {
    return this.http.get(`/usuarios${rol ? `?rol=${rol}` : ""}`);
  }

  crear(datos: DatosNuevaCuenta): Promise<Cuenta> {
    return this.http.post("/usuarios", datos);
  }

  cambiarActivo(id: string, activo: boolean): Promise<Cuenta> {
    return this.http.patch(`/usuarios/${id}/activo`, { activo });
  }
}
