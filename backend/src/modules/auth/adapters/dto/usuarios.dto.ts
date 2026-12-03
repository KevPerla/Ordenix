import { IsBoolean, IsEnum, IsOptional } from 'class-validator';
import { UserRole } from '../../domain/enums/user-role.enum';

export class FiltrarUsuariosDto {
  @IsOptional()
  @IsEnum(UserRole, { message: 'El rol no es válido.' })
  rol?: UserRole;
}

export class CambiarActivoDto {
  @IsBoolean({ message: 'El estado activo debe ser verdadero o falso.' })
  activo!: boolean;
}
