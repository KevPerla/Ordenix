import { registerDecorator, type ValidationOptions } from 'class-validator';
import {
  esNombreVerosimil,
  esTextoDeRelleno,
  TELEFONO_EL_SALVADOR,
} from '../../domain/datos-verosimiles';

function decorador(
  nombre: string,
  validar: (valor: string) => boolean,
  mensaje: string,
  opciones?: ValidationOptions,
): PropertyDecorator {
  return (objetivo, propiedad) =>
    registerDecorator({
      name: nombre,
      target: objetivo.constructor,
      propertyName: propiedad as string,
      options: { message: mensaje, ...opciones },
      validator: {
        validate: (valor: unknown) => typeof valor !== 'string' || validar(valor),
      },
    });
}

export const SinTextoDeRelleno = (opciones?: ValidationOptions) =>
  decorador(
    'sinTextoDeRelleno',
    (valor) => !esTextoDeRelleno(valor),
    'Escribe un dato real: no se aceptan textos de prueba como "test", "asdf" o "foo".',
    opciones,
  );

export const NombreVerosimil = (opciones?: ValidationOptions) =>
  decorador(
    'nombreVerosimil',
    esNombreVerosimil,
    'Escribe tu nombre y apellido reales.',
    opciones,
  );

export const TelefonoElSalvador = (opciones?: ValidationOptions) =>
  decorador(
    'telefonoElSalvador',
    (valor) => TELEFONO_EL_SALVADOR.test(valor.trim()),
    'Escribe un teléfono de El Salvador de 8 dígitos que empiece con 2, 6 o 7 (ej. 7123-4567).',
    opciones,
  );
