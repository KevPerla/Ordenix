import { ErrorReglaNegocio } from '../../../../shared/domain/errors/error-dominio';

export class AutodesactivacionError extends ErrorReglaNegocio {
  readonly codigo = 'AUTODESACTIVACION';

  constructor() {
    super('No puedes desactivar tu propia cuenta.');
  }
}
