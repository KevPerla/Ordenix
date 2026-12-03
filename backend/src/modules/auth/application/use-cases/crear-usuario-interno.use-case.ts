import { User } from '../../domain/entities/user.entity';
import type { UserRole } from '../../domain/enums/user-role.enum';
import { CorreoRegistradoError } from '../errors/correo-registrado.error';
import { EmailAlreadyExistsError } from '../errors/email-already-exists.error';
import type { IdGenerator } from '../ports/id-generator.port';
import type { PasswordHasher } from '../ports/password-hasher.port';
import type { UserRepository } from '../ports/user.repository.port';

export interface CrearUsuarioInternoInput {
  nombreCompleto: string;
  correo: string;
  telefono: string;
  password: string;
  rol: UserRole.REPARTIDOR | UserRole.ADMINISTRADOR;
}

export class CrearUsuarioInternoUseCase {
  constructor(
    private readonly repositorio: UserRepository,
    private readonly hasher: PasswordHasher,
    private readonly ids: IdGenerator,
  ) {}

  async execute(input: CrearUsuarioInternoInput): Promise<User> {
    const correo = input.correo.trim().toLowerCase();

    if (await this.repositorio.findByEmail(correo)) {
      throw new CorreoRegistradoError(correo);
    }

    const ahora = new Date();
    const usuario = new User(
      this.ids.generate(),
      input.nombreCompleto.trim(),
      correo,
      input.telefono.trim(),
      await this.hasher.hash(input.password),
      input.rol,
      true,
      ahora,
      ahora,
    );

    try {
      return await this.repositorio.save(usuario);
    } catch (error: unknown) {
      if (error instanceof EmailAlreadyExistsError) {
        throw new CorreoRegistradoError(correo);
      }

      throw error;
    }
  }
}
