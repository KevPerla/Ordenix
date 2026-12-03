import { IsIn } from 'class-validator';
import { UserRole } from '../../domain/enums/user-role.enum';
import { RegisterUserDto } from './register-user.dto';

export class CrearUsuarioDto extends RegisterUserDto {
  @IsIn([UserRole.REPARTIDOR, UserRole.ADMINISTRADOR], {
    message: 'El rol debe ser REPARTIDOR o ADMINISTRADOR.',
  })
  rol!: UserRole.REPARTIDOR | UserRole.ADMINISTRADOR;
}
