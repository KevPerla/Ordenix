const PALABRAS_DE_RELLENO = [
  "test",
  "testing",
  "asdf",
  "qwerty",
  "foo",
  "baz",
  "lorem",
  "ipsum",
  "dummy",
  "fake",
  "xxx",
  "abc",
  "aaa",
];

const RELLENO = new RegExp(`(^|[^a-záéíóúñ])(${PALABRAS_DE_RELLENO.join("|")})([^a-záéíóúñ]|$)`, "i");
const CARACTER_REPETIDO = /([a-záéíóúñ])\1{3,}/i;
const TECLADO = /(asdf|qwer|zxcv|hjkl|jklñ)/i;

export const TELEFONO_EL_SALVADOR = /^(\+503[\s-]?)?[267]\d{3}-?\d{4}$/;

export function esTextoDeRelleno(valor: string): boolean {
  const texto = valor.trim();
  return RELLENO.test(texto) || CARACTER_REPETIDO.test(texto) || TECLADO.test(texto);
}

export function esNombreVerosimil(valor: string): boolean {
  const partes = valor.trim().split(/\s+/);
  return (
    partes.length >= 2 &&
    partes.every((parte) => /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ'.-]{2,}$/.test(parte)) &&
    !esTextoDeRelleno(valor)
  );
}
