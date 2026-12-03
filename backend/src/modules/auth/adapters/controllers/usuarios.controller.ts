import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { AuthTokenPayload } from '../../application/ports/token-service.port';
import { CambiarActivoUsuarioUseCase } from '../../application/use-cases/cambiar-activo-usuario.use-case';
import { CrearUsuarioInternoUseCase } from '../../application/use-cases/crear-usuario-interno.use-case';
import { ListarUsuariosUseCase } from '../../application/use-cases/listar-usuarios.use-case';
import { UserRole } from '../../domain/enums/user-role.enum';
import { CurrentAuth } from '../decorators/current-auth.decorator';
import { Roles } from '../decorators/roles.decorator';
import { CrearUsuarioDto } from '../dto/crear-usuario.dto';
import { CambiarActivoDto, FiltrarUsuariosDto } from '../dto/usuarios.dto';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { RolesGuard } from '../guards/roles.guard';
import { presentarUsuario, type UsuarioResponse } from './presentador-usuario';

@ApiTags('Usuarios')
@ApiBearerAuth()
@Controller('usuarios')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMINISTRADOR)
export class UsuariosController {
  constructor(
    private readonly listar: ListarUsuariosUseCase,
    private readonly crear: CrearUsuarioInternoUseCase,
    private readonly cambiarActivo: CambiarActivoUsuarioUseCase,
  ) {}

  @Get()
  async list(@Query() filtro: FiltrarUsuariosDto): Promise<UsuarioResponse[]> {
    const usuarios = await this.listar.execute({ rol: filtro.rol });
    return usuarios.map(presentarUsuario);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(@Body() dto: CrearUsuarioDto): Promise<UsuarioResponse> {
    return presentarUsuario(await this.crear.execute(dto));
  }

  @Patch(':id/activo')
  async toggle(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CambiarActivoDto,
    @CurrentAuth() auth: AuthTokenPayload,
  ): Promise<UsuarioResponse> {
    return presentarUsuario(
      await this.cambiarActivo.execute({
        solicitanteId: auth.sub,
        usuarioId: id,
        activo: dto.activo,
      }),
    );
  }
}
