import { IsNotEmpty, IsString, MinLength } from 'class-validator';

export class CambiarContrasenaDto {
  @IsString({ message: 'La contraseña actual no es válida.' })
  @IsNotEmpty({ message: 'Escribe tu contraseña actual.' })
  actual!: string;

  @MinLength(8, { message: 'La nueva contraseña debe tener al menos 8 caracteres.' })
  @IsString({ message: 'La nueva contraseña no es válida.' })
  nueva!: string;
}
