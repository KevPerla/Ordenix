import { ErrorReglaNegocio } from '../../../../shared/domain/errors/error-dominio';

export class ContrasenaActualIncorrectaError extends ErrorReglaNegocio {
  readonly codigo = 'CONTRASENA_ACTUAL_INCORRECTA';

  constructor() {
    super('La contraseña actual no es correcta.');
  }
}
