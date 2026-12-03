import { AsyncLocalStorage } from 'node:async_hooks';
import { randomUUID } from 'node:crypto';

export const CABECERA_CORRELACION = 'x-correlation-id';

const FORMATO_VALIDO = /^[A-Za-z0-9._:-]{8,128}$/;

interface ContextoCorrelacion {
  correlationId: string;
}

const almacen = new AsyncLocalStorage<ContextoCorrelacion>();

export function normalizarCorrelacion(valor: unknown): string {
  return typeof valor === 'string' && FORMATO_VALIDO.test(valor)
    ? valor
    : randomUUID();
}

export function ejecutarConCorrelacion<T>(correlationId: string, trabajo: () => T): T {
  return almacen.run({ correlationId }, trabajo);
}

export function correlacionActual(): string | undefined {
  return almacen.getStore()?.correlationId;
}
