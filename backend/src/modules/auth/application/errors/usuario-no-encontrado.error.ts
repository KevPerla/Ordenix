import { ErrorNoEncontrado } from '../../../../shared/domain/errors/error-dominio';

export class UsuarioNoEncontradoError extends ErrorNoEncontrado {
  readonly codigo = 'USUARIO_NO_ENCONTRADO';

  constructor(id: string) {
    super('El usuario no existe.', { id });
  }
}
