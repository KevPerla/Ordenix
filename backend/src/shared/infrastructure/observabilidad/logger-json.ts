import type { LoggerService, LogLevel } from '@nestjs/common';
import { correlacionActual } from './contexto-correlacion';

const SERVICIO = 'ordenix-api';

type Nivel = 'error' | 'warn' | 'info' | 'debug' | 'trace' | 'fatal';

const NIVEL_POR_METODO: Record<LogLevel, Nivel> = {
  log: 'info',
  error: 'error',
  warn: 'warn',
  debug: 'debug',
  verbose: 'trace',
  fatal: 'fatal',
};

export type CamposLog = Record<string, unknown>;

function separar(parametros: unknown[]): { contexto?: string; campos: CamposLog; traza?: string } {
  const resultado: { contexto?: string; campos: CamposLog; traza?: string } = { campos: {} };

  for (const parametro of parametros) {
    if (typeof parametro === 'string') {
      if (parametro.includes('\n    at ')) resultado.traza = parametro;
      else resultado.contexto = parametro;
    } else if (parametro && typeof parametro === 'object') {
      Object.assign(resultado.campos, parametro);
    }
  }

  return resultado;
}

export class LoggerJson implements LoggerService {
  constructor(private niveles: LogLevel[] = ['log', 'error', 'warn', 'fatal']) {}

  log(mensaje: unknown, ...parametros: unknown[]): void {
    this.escribir('log', mensaje, parametros);
  }

  error(mensaje: unknown, ...parametros: unknown[]): void {
    this.escribir('error', mensaje, parametros);
  }

  warn(mensaje: unknown, ...parametros: unknown[]): void {
    this.escribir('warn', mensaje, parametros);
  }

  debug(mensaje: unknown, ...parametros: unknown[]): void {
    this.escribir('debug', mensaje, parametros);
  }

  verbose(mensaje: unknown, ...parametros: unknown[]): void {
    this.escribir('verbose', mensaje, parametros);
  }

  fatal(mensaje: unknown, ...parametros: unknown[]): void {
    this.escribir('fatal', mensaje, parametros);
  }

  setLogLevels(niveles: LogLevel[]): void {
    this.niveles = niveles;
  }

  private escribir(metodo: LogLevel, mensaje: unknown, parametros: unknown[]): void {
    if (!this.niveles.includes(metodo)) {
      return;
    }

    const { contexto, campos, traza } = separar(parametros);
    const esObjeto = mensaje !== null && typeof mensaje === 'object' && !(mensaje instanceof Error);

    const linea = {
      timestamp: new Date().toISOString(),
      level: NIVEL_POR_METODO[metodo],
      service: SERVICIO,
      context: contexto,
      correlationId: correlacionActual(),
      message: esObjeto ? undefined : mensaje instanceof Error ? mensaje.message : String(mensaje),
      ...(esObjeto ? (mensaje as CamposLog) : {}),
      ...campos,
      ...(traza ? { stack: traza } : {}),
    };

    const salida = metodo === 'error' || metodo === 'fatal' ? process.stderr : process.stdout;
    salida.write(`${JSON.stringify(linea)}\n`);
  }
}
