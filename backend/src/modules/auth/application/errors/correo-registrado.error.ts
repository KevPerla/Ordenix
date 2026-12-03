import { ErrorConflicto } from '../../../../shared/domain/errors/error-dominio';

export class CorreoRegistradoError extends ErrorConflicto {
  readonly codigo = 'CORREO_REGISTRADO';

  constructor(correo: string) {
    super('Ya existe una cuenta con ese correo.', { correo });
  }
}
