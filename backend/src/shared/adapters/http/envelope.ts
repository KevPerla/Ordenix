export interface MetaSobre {
  marcaTiempo: string;
  ruta: string;
  correlationId?: string;
}

export interface SobreExito<T> {
  exito: true;
  datos: T;
  meta: MetaSobre;
}

export interface SobreError {
  exito: false;
  error: {
    tipo: 'DOMINIO' | 'SEGURIDAD' | 'INFRAESTRUCTURA';
    codigo: string;
    mensaje: string;
    detalles?: unknown;
  };
  meta: MetaSobre;
}

export type Sobre<T> = SobreExito<T> | SobreError;
