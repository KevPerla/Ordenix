import type { User } from '../../domain/entities/user.entity';
import { UsuarioNoEncontradoError } from '../errors/usuario-no-encontrado.error';
import type { UserRepository } from '../ports/user.repository.port';

export interface ActualizarPerfilInput {
  usuarioId: string;
  nombreCompleto?: string;
  telefono?: string;
}

export class ActualizarPerfilUseCase {
  constructor(private readonly repositorio: UserRepository) {}

  async execute(input: ActualizarPerfilInput): Promise<User> {
    const usuario = await this.repositorio.findById(input.usuarioId);

    if (!usuario) {
      throw new UsuarioNoEncontradoError(input.usuarioId);
    }

    if (input.nombreCompleto !== undefined) usuario.nombreCompleto = input.nombreCompleto.trim();
    if (input.telefono !== undefined) usuario.telefono = input.telefono.trim();
    usuario.updatedAt = new Date();

    return this.repositorio.save(usuario);
  }
}
