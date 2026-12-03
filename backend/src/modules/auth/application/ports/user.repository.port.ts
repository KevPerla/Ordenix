import { User } from '../../domain/entities/user.entity';
import type { UserRole } from '../../domain/enums/user-role.enum';

export interface FiltroUsuarios {
  rol?: UserRole;
}

export interface UserRepository {
  findById(id: string): Promise<User | null>;
  findByEmail(correo: string): Promise<User | null>;
  findAll(filtro: FiltroUsuarios): Promise<User[]>;
  save(user: User): Promise<User>;
}
