import type { User } from '../../domain/entities/user.entity';
import type { UserRole } from '../../domain/enums/user-role.enum';

export interface UsuarioResponse {
  id: string;
  nombreCompleto: string;
  correo: string;
  telefono: string;
  rol: UserRole;
  activo: boolean;
  createdAt: string;
}

export function presentarUsuario(usuario: User): UsuarioResponse {
  return {
    id: usuario.id,
    nombreCompleto: usuario.nombreCompleto,
    correo: usuario.correo,
    telefono: usuario.telefono,
    rol: usuario.rol,
    activo: usuario.activo,
    createdAt: usuario.createdAt.toISOString(),
  };
}
