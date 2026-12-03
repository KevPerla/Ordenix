import { Injectable, Logger, type NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import {
  CABECERA_CORRELACION,
  ejecutarConCorrelacion,
  normalizarCorrelacion,
} from '../../infrastructure/observabilidad/contexto-correlacion';

@Injectable()
export class CorrelacionMiddleware implements NestMiddleware {
  private readonly logger = new Logger('HTTP');

  use(peticion: Request, respuesta: Response, siguiente: NextFunction): void {
    const correlationId = normalizarCorrelacion(peticion.header(CABECERA_CORRELACION));
    const inicio = process.hrtime.bigint();

    respuesta.setHeader(CABECERA_CORRELACION, correlationId);

    ejecutarConCorrelacion(correlationId, () => {
      respuesta.on('finish', () => {
        const duracionMs = Number(process.hrtime.bigint() - inicio) / 1e6;
        const campos = {
          event: 'http_request',
          correlationId,
          method: peticion.method,
          path: peticion.originalUrl.split('?')[0],
          statusCode: respuesta.statusCode,
          durationMs: Math.round(duracionMs * 10) / 10,
          userAgent: peticion.header('user-agent'),
        };

        if (respuesta.statusCode >= 500) this.logger.error(campos);
        else if (respuesta.statusCode >= 400) this.logger.warn(campos);
        else this.logger.log(campos);
      });

      siguiente();
    });
  }
}
