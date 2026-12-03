import type { INestApplicationContext } from '@nestjs/common';
import { IoAdapter } from '@nestjs/platform-socket.io';
import type { ServerOptions } from 'socket.io';
import { CABECERA_CORRELACION } from '../../infrastructure/observabilidad/contexto-correlacion';

export class AdaptadorSocket extends IoAdapter {
  constructor(
    aplicacion: INestApplicationContext,
    private readonly origenes: string[],
  ) {
    super(aplicacion);
  }

  createIOServer(puerto: number, opciones?: ServerOptions): unknown {
    return super.createIOServer(puerto, {
      ...opciones,
      cors: {
        origin: this.origenes,
        allowedHeaders: [CABECERA_CORRELACION, 'authorization'],
      },
    });
  }
}
