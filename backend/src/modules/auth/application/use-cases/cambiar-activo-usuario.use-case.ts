import type { User } from '../../domain/entities/user.entity';
import { AutodesactivacionError } from '../errors/autodesactivacion.error';
import { UsuarioNoEncontradoError } from '../errors/usuario-no-encontrado.error';
import type { UserRepository } from '../ports/user.repository.port';

export interface CambiarActivoInput {
  solicitanteId: string;
  usuarioId: string;
  activo: boolean;
}

export class CambiarActivoUsuarioUseCase {
  constructor(private readonly repositorio: UserRepository) {}

  async execute(input: CambiarActivoInput): Promise<User> {
    if (!input.activo && input.solicitanteId === input.usuarioId) {
      throw new AutodesactivacionError();
    }

    const usuario = await this.repositorio.findById(input.usuarioId);

    if (!usuario) {
      throw new UsuarioNoEncontradoError(input.usuarioId);
    }

    usuario.activo = input.activo;
    usuario.updatedAt = new Date();

    return this.repositorio.save(usuario);
  }
}
