import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  Body,
  ConflictException,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { CurrentUserUnavailableError } from '../../application/errors/current-user-unavailable.error';
import { EmailAlreadyExistsError } from '../../application/errors/email-already-exists.error';
import { InvalidCredentialsError } from '../../application/errors/invalid-credentials.error';
import type { AuthTokenPayload } from '../../application/ports/token-service.port';
import { ActualizarPerfilUseCase } from '../../application/use-cases/actualizar-perfil.use-case';
import { CambiarContrasenaUseCase } from '../../application/use-cases/cambiar-contrasena.use-case';
import { GetCurrentUserUseCase } from '../../application/use-cases/get-current-user.use-case';
import { LoginUserUseCase } from '../../application/use-cases/login-user.use-case';
import { RegisterUserUseCase } from '../../application/use-cases/register-user.use-case';
import { UserRole } from '../../domain/enums/user-role.enum';
import { CurrentAuth } from '../decorators/current-auth.decorator';
import { ActualizarPerfilDto } from '../dto/actualizar-perfil.dto';
import { CambiarContrasenaDto } from '../dto/cambiar-contrasena.dto';
import { LoginUserDto } from '../dto/login-user.dto';
import { RegisterUserDto } from '../dto/register-user.dto';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { presentarUsuario, type UsuarioResponse } from './presentador-usuario';

interface RegisterUserResponse {
  id: string;
  nombreCompleto: string;
  correo: string;
  telefono: string;
  rol: UserRole;
}

interface LoginUserResponse {
  accessToken: string;
  user: {
    id: string;
    nombreCompleto: string;
    correo: string;
    rol: UserRole;
  };
}

@ApiTags('Autenticación')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly registerUserUseCase: RegisterUserUseCase,
    private readonly loginUserUseCase: LoginUserUseCase,
    private readonly getCurrentUserUseCase: GetCurrentUserUseCase,
    private readonly actualizarPerfil: ActualizarPerfilUseCase,
    private readonly cambiarContrasena: CambiarContrasenaUseCase,
  ) {}

  @Post('register')
  async register(@Body() dto: RegisterUserDto): Promise<RegisterUserResponse> {
    try {
      const user = await this.registerUserUseCase.execute(dto);

      return {
        id: user.id,
        nombreCompleto: user.nombreCompleto,
        correo: user.correo,
        telefono: user.telefono,
        rol: user.rol,
      };
    } catch (error: unknown) {
      if (error instanceof EmailAlreadyExistsError) {
        throw new ConflictException('El correo ya está registrado.');
      }

      throw error;
    }
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(@Body() dto: LoginUserDto): Promise<LoginUserResponse> {
    try {
      const result = await this.loginUserUseCase.execute(dto);

      return {
        accessToken: result.accessToken,
        user: {
          id: result.user.id,
          nombreCompleto: result.user.nombreCompleto,
          correo: result.user.correo,
          rol: result.user.rol,
        },
      };
    } catch (error: unknown) {
      if (error instanceof InvalidCredentialsError) {
        throw new UnauthorizedException('Credenciales inválidas');
      }

      throw error;
    }
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  async getCurrentUser(
    @CurrentAuth() auth: AuthTokenPayload,
  ): Promise<UsuarioResponse> {
    try {
      return presentarUsuario(
        await this.getCurrentUserUseCase.execute({ userId: auth.sub }),
      );
    } catch (error: unknown) {
      if (error instanceof CurrentUserUnavailableError) {
        throw new UnauthorizedException('No autorizado');
      }

      throw error;
    }
  }

  @Patch('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async updateCurrentUser(
    @Body() dto: ActualizarPerfilDto,
    @CurrentAuth() auth: AuthTokenPayload,
  ): Promise<UsuarioResponse> {
    return presentarUsuario(
      await this.actualizarPerfil.execute({ usuarioId: auth.sub, ...dto }),
    );
  }

  @Patch('me/contrasena')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.NO_CONTENT)
  async changePassword(
    @Body() dto: CambiarContrasenaDto,
    @CurrentAuth() auth: AuthTokenPayload,
  ): Promise<void> {
    await this.cambiarContrasena.execute({
      usuarioId: auth.sub,
      actual: dto.actual,
      nueva: dto.nueva,
    });
  }
}
