import type { User } from '../../domain/entities/user.entity';
import type { FiltroUsuarios, UserRepository } from '../ports/user.repository.port';

export class ListarUsuariosUseCase {
  constructor(private readonly repositorio: UserRepository) {}

  execute(filtro: FiltroUsuarios): Promise<User[]> {
    return this.repositorio.findAll(filtro);
  }
}
