import { User } from '../../domain/entities/user.entity';
import { UserRole } from '../../domain/enums/user-role.enum';
import { AutodesactivacionError } from '../errors/autodesactivacion.error';
import { ContrasenaActualIncorrectaError } from '../errors/contrasena-actual-incorrecta.error';
import { CorreoRegistradoError } from '../errors/correo-registrado.error';
import type { PasswordHasher } from '../ports/password-hasher.port';
import type { FiltroUsuarios, UserRepository } from '../ports/user.repository.port';
import { ActualizarPerfilUseCase } from './actualizar-perfil.use-case';
import { CambiarActivoUsuarioUseCase } from './cambiar-activo-usuario.use-case';
import { CambiarContrasenaUseCase } from './cambiar-contrasena.use-case';
import { CrearUsuarioInternoUseCase } from './crear-usuario-interno.use-case';
import { ListarUsuariosUseCase } from './listar-usuarios.use-case';

class RepositorioEnMemoria implements UserRepository {
  readonly usuarios = new Map<string, User>();

  findById = async (id: string) => this.usuarios.get(id) ?? null;
  findByEmail = async (correo: string) =>
    [...this.usuarios.values()].find((usuario) => usuario.correo === correo) ?? null;
  findAll = async (filtro: FiltroUsuarios) =>
    [...this.usuarios.values()].filter((usuario) => !filtro.rol || usuario.rol === filtro.rol);
  save = async (usuario: User) => {
    this.usuarios.set(usuario.id, usuario);
    return usuario;
  };
}

const hasher: PasswordHasher = {
  hash: async (texto) => `hash:${texto}`,
  compare: async (texto, hash) => hash === `hash:${texto}`,
};

function usuario(id: string, rol: UserRole, correo: string): User {
  const ahora = new Date();
  return new User(id, 'Ana Beatriz Guzmán', correo, '2250-1100', 'hash:Clave-segura-1', rol, true, ahora, ahora);
}

describe('Gestión de cuentas', () => {
  let repositorio: RepositorioEnMemoria;

  beforeEach(() => {
    repositorio = new RepositorioEnMemoria();
    repositorio.usuarios.set('admin', usuario('admin', UserRole.ADMINISTRADOR, 'ana.guzman@ordenix.app'));
    repositorio.usuarios.set('cliente', usuario('cliente', UserRole.CLIENTE, 'mariana.lopez@gmail.com'));
  });

  it('el usuario actualiza su nombre y teléfono', async () => {
    const actualizado = await new ActualizarPerfilUseCase(repositorio).execute({
      usuarioId: 'cliente',
      nombreCompleto: 'Mariana López Rivas',
      telefono: '7788-1020',
    });

    expect(actualizado).toMatchObject({ nombreCompleto: 'Mariana López Rivas', telefono: '7788-1020' });
  });

  it('cambia la contraseña solo si la actual es correcta', async () => {
    const casoDeUso = new CambiarContrasenaUseCase(repositorio, hasher);

    await expect(
      casoDeUso.execute({ usuarioId: 'cliente', actual: 'otra', nueva: 'Nueva-clave-2026' }),
    ).rejects.toBeInstanceOf(ContrasenaActualIncorrectaError);

    await casoDeUso.execute({ usuarioId: 'cliente', actual: 'Clave-segura-1', nueva: 'Nueva-clave-2026' });
    expect(repositorio.usuarios.get('cliente')?.passwordHash).toBe('hash:Nueva-clave-2026');
  });

  it('el administrador crea un repartidor y no repite correos', async () => {
    const casoDeUso = new CrearUsuarioInternoUseCase(repositorio, hasher, { generate: () => 'moto-1' });
    const datos = {
      nombreCompleto: 'Carlos Hernández',
      correo: 'Carlos.Hernandez@ordenix.app',
      telefono: '7123-4567',
      password: 'Reparto-2026',
      rol: UserRole.REPARTIDOR as const,
    };

    const repartidor = await casoDeUso.execute(datos);

    expect(repartidor).toMatchObject({ rol: UserRole.REPARTIDOR, correo: 'carlos.hernandez@ordenix.app', activo: true });
    await expect(casoDeUso.execute(datos)).rejects.toBeInstanceOf(CorreoRegistradoError);
    expect(await new ListarUsuariosUseCase(repositorio).execute({ rol: UserRole.REPARTIDOR })).toHaveLength(1);
  });

  it('el administrador desactiva cuentas pero no la suya', async () => {
    const casoDeUso = new CambiarActivoUsuarioUseCase(repositorio);

    await expect(
      casoDeUso.execute({ solicitanteId: 'admin', usuarioId: 'admin', activo: false }),
    ).rejects.toBeInstanceOf(AutodesactivacionError);

    const desactivado = await casoDeUso.execute({ solicitanteId: 'admin', usuarioId: 'cliente', activo: false });
    expect(desactivado.activo).toBe(false);
  });
});
