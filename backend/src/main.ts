import { ValidationPipe, type LogLevel } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { ExcepcionGlobalFilter } from './shared/adapters/filters/excepcion-global.filter';
import { AdaptadorSocket } from './shared/adapters/gateways/adaptador-socket';
import { EnvelopeInterceptor } from './shared/adapters/interceptors/envelope.interceptor';
import { CABECERA_CORRELACION } from './shared/infrastructure/observabilidad/contexto-correlacion';
import { LoggerJson } from './shared/infrastructure/observabilidad/logger-json';

const DEFAULT_PORT = 3001;
const DEFAULT_FRONTEND_ORIGIN = 'http://localhost:3000';
const NIVELES_BASE: LogLevel[] = ['log', 'warn', 'error', 'fatal'];

function parsePort(value: string | undefined): number {
  const port = Number(value?.trim());

  if (!Number.isInteger(port) || port <= 0 || port > 65_535) {
    return DEFAULT_PORT;
  }

  return port;
}

function getFrontendOrigins(value: string | undefined): string[] {
  const origins = (value ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);

  return origins.length > 0 ? origins : [DEFAULT_FRONTEND_ORIGIN];
}

function nivelesDeLog(valor: string | undefined): LogLevel[] {
  return valor?.trim().toLowerCase() === 'debug'
    ? [...NIVELES_BASE, 'debug', 'verbose']
    : NIVELES_BASE;
}

function configurarSwagger(app: Awaited<ReturnType<typeof NestFactory.create>>): void {
  const documento = new DocumentBuilder()
    .setTitle('Ordenix API')
    .setDescription(
      'API REST del sistema de pedidos y delivery. Todas las respuestas usan el Envelope { exito, datos | error, meta } y devuelven la cabecera x-correlation-id. Los eventos en tiempo real se publican por Socket.IO en el namespace /tiempo-real (evento "pedido.evento").',
    )
    .setVersion('3.0.0')
    .addBearerAuth()
    .addGlobalParameters({
      name: CABECERA_CORRELACION,
      in: 'header',
      required: false,
      description: 'Identificador de correlación; si no se envía, la API genera uno.',
      schema: { type: 'string' },
    })
    .build();

  SwaggerModule.setup('docs', app, SwaggerModule.createDocument(app, documento), {
    jsonDocumentUrl: 'docs/openapi.json',
  });
}

async function bootstrap(): Promise<void> {
  const logger = new LoggerJson(nivelesDeLog(process.env.LOG_LEVEL));
  const app = await NestFactory.create(AppModule, { logger });
  const port = parsePort(process.env.PORT);
  const frontendOrigins = getFrontendOrigins(process.env.FRONTEND_ORIGIN);

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      stopAtFirstError: true,
    }),
  );

  app.useGlobalInterceptors(new EnvelopeInterceptor());
  app.useGlobalFilters(new ExcepcionGlobalFilter());
  app.useWebSocketAdapter(new AdaptadorSocket(app, frontendOrigins));
  app.enableShutdownHooks();

  app.enableCors({
    origin: frontendOrigins,
    allowedHeaders: ['Content-Type', 'Authorization', CABECERA_CORRELACION],
    exposedHeaders: [CABECERA_CORRELACION],
  });

  configurarSwagger(app);

  await app.listen(port, '0.0.0.0');

  logger.log({ event: 'app_started', port, origins: frontendOrigins }, 'Bootstrap');
}

void bootstrap();
