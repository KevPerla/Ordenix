import { esNombreVerosimil, esTextoDeRelleno, TELEFONO_EL_SALVADOR } from './datos-verosimiles';

describe('datos verosímiles', () => {
  it.each(['test', 'asdf', 'Foo Bar', 'Calle test 123', 'aaaaaa', 'qwerty123', 'lorem ipsum'])(
    'rechaza el texto de relleno "%s"',
    (texto) => expect(esTextoDeRelleno(texto)).toBe(true),
  );

  it.each([
    'Colonia Escalón, Calle La Reforma 245, San Salvador',
    'Bar El Rincón',
    'Pupusa de queso con loroco',
    'Residencial Santa Teresa, pasaje 3, casa 14',
    'carlos.hernandez.1796402177309999@ordenix.app',
    'Colonia Los Pinos, casa 1111',
  ])('acepta el texto real "%s"', (texto) => expect(esTextoDeRelleno(texto)).toBe(false));

  it.each(['Mariana López', 'José Antonio Martínez', "María O'Connor"])('acepta el nombre "%s"', (nombre) =>
    expect(esNombreVerosimil(nombre)).toBe(true),
  );

  it.each(['Mariana', 'Test User', 'A B', 'Juan123 Pérez'])('rechaza el nombre "%s"', (nombre) =>
    expect(esNombreVerosimil(nombre)).toBe(false),
  );

  it.each(['7123-4567', '22345678', '+503 6123-4567'])('acepta el teléfono %s', (telefono) =>
    expect(TELEFONO_EL_SALVADOR.test(telefono)).toBe(true),
  );

  it.each(['1234-5678', '7123-456', '555-0000'])('rechaza el teléfono %s', (telefono) =>
    expect(TELEFONO_EL_SALVADOR.test(telefono)).toBe(false),
  );
});
