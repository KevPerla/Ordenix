import { ContrasenaActualIncorrectaError } from '../errors/contrasena-actual-incorrecta.error';
import { UsuarioNoEncontradoError } from '../errors/usuario-no-encontrado.error';
import type { PasswordHasher } from '../ports/password-hasher.port';
import type { UserRepository } from '../ports/user.repository.port';

export interface CambiarContrasenaInput {
  usuarioId: string;
  actual: string;
  nueva: string;
}

export class CambiarContrasenaUseCase {
  constructor(
    private readonly repositorio: UserRepository,
    private readonly hasher: PasswordHasher,
  ) {}

  async execute(input: CambiarContrasenaInput): Promise<void> {
    const usuario = await this.repositorio.findById(input.usuarioId);

    if (!usuario) {
      throw new UsuarioNoEncontradoError(input.usuarioId);
    }

    if (!(await this.hasher.compare(input.actual, usuario.passwordHash))) {
      throw new ContrasenaActualIncorrectaError();
    }

    usuario.passwordHash = await this.hasher.hash(input.nueva);
    usuario.updatedAt = new Date();
    await this.repositorio.save(usuario);
  }
}
