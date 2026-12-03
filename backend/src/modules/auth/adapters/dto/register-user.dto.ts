import {
  IsEmail,
  IsNotEmpty,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import {
  NombreVerosimil,
  SinTextoDeRelleno,
  TelefonoElSalvador,
} from '../../../../shared/adapters/validation/datos-verosimiles.validators';

export class RegisterUserDto {
  @NombreVerosimil()
  @MaxLength(150, { message: 'El nombre no puede superar los 150 caracteres.' })
  @IsString({ message: 'El nombre no es válido.' })
  @IsNotEmpty({ message: 'Escribe tu nombre completo.' })
  nombreCompleto!: string;

  @SinTextoDeRelleno({ message: 'Usa un correo real, sin palabras de prueba.' })
  @MaxLength(255, { message: 'El correo no puede superar los 255 caracteres.' })
  @IsEmail({}, { message: 'El correo no tiene un formato válido.' })
  @IsNotEmpty({ message: 'Escribe tu correo.' })
  correo!: string;

  @TelefonoElSalvador()
  @MaxLength(30, { message: 'El teléfono no puede superar los 30 caracteres.' })
  @IsString({ message: 'El teléfono no es válido.' })
  @IsNotEmpty({ message: 'Escribe tu teléfono.' })
  telefono!: string;

  @MinLength(8, { message: 'La contraseña debe tener al menos 8 caracteres.' })
  @IsString({ message: 'La contraseña no es válida.' })
  @IsNotEmpty({ message: 'Crea una contraseña.' })
  password!: string;
}
