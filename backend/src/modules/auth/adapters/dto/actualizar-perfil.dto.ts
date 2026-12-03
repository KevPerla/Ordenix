import { IsOptional, IsString, MaxLength } from 'class-validator';
import { NombreVerosimil, TelefonoElSalvador } from '../../../../shared/adapters/validation/datos-verosimiles.validators';

export class ActualizarPerfilDto {
  @IsOptional()
  @NombreVerosimil()
  @MaxLength(150, { message: 'El nombre no puede superar los 150 caracteres.' })
  @IsString({ message: 'El nombre no es válido.' })
  nombreCompleto?: string;

  @IsOptional()
  @TelefonoElSalvador()
  @IsString({ message: 'El teléfono no es válido.' })
  telefono?: string;
}
