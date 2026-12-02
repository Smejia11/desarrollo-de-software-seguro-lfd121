# 14 · Procesamiento seguro de datos

> Parte 2 del curso: **implementación**. Presenta: David A. Wheeler.

Después de validar la entrada, hay que **procesar los datos con la seguridad en mente**. Este capítulo cubre:

- **Tratar los datos no confiables como peligrosos**, incluso después de validarlos.
- **Evitar credenciales por defecto y credenciales escritas en el código** (*hard-coded*).
- **Evitar problemas de seguridad de memoria**, como los desbordamientos de búfer (*buffer overflows*).
- **Evitar el comportamiento indefinido** (*undefined behavior*).

## Procesar en un entorno confiable

Igual que con la validación de entrada: **si te importa el resultado, procesa los datos en un sistema en el que confíes**.

- Si los procesas con un script en el **navegador** o en una **app móvil** que el atacante puede controlar, no puedes confiar en nada de lo que hagan: el atacante **ve todos los datos** y puede **forzar otros resultados**.
- Que el atacante solo pueda atacarse **a sí mismo** no es un problema, pero asegúrate de que el daño se quede ahí.
- Si un sistema no confiable procesa datos y te envía el resultado, **ese resultado es dato no confiable**.

> En Node/Express: cualquier precio, total, rol o "validado: true" calculado en el frontend debe **recalcularse o verificarse en el servidor**.

## Regla práctica: usa los datos más confiables

Cuando puedas elegir, **usa el dato más confiable**. Si ya verificaste un dato, úsalo; no vuelvas a pedirlo ni reutilices la versión que viene de una fuente no confiable, porque se puede falsificar o manipular.

### Caso real: el reset de contraseña de GitHub (2016)

1. GitHub pedía al usuario (no confiable) su **email**.
2. Si coincidía con uno de la base de datos **ignorando mayúsculas/minúsculas con las reglas del inglés**, enviaba el reset **al email tal como lo escribió el atacante**.

**El problema:**
- El estándar de correo (**RFC 5321, sección 2.3.11**) **no garantiza** que la parte local (antes de la `@`) ignore mayúsculas. Pasar a minúsculas no asegura llegar a la misma cuenta.
- **El giro:** muchos servidores sí ignoran mayúsculas, pero **no con reglas del inglés**. En sistemas de idiomas túrquicos, `MIKE@example.org` se normaliza a `mıke@example.org` (con **ı sin punto**), que es **otra cuenta distinta** de `mike@example.org`. El atacante registraba esa cuenta y recibía el reset → vulnerabilidad explotable.

(Es el mismo problema de la "i turca" que vimos en Unicode y *locale* en la nota 13.)

```mermaid
flowchart LR
    A["Atacante escribe<br/>MIKE@example.org"] --> B["GitHub compara<br/>ignorando mayúsculas"]
    B -->|"coincide con mike@example.org"| C{"¿A dónde envía el reset?"}
    C -->|"Mal: al email que escribió el atacante"| D["Llega a mıke@example.org<br/>(cuenta del atacante)"]
    C -->|"Bien: al email ya confirmado en la BD"| E["Llega a mike@example.org<br/>(dueño real)"]
```

**La lección:** envía el correo de confirmación **exactamente al email ya confirmado que tienes en tu base de datos**. Ya verificaste que es el correcto, así que merece más confianza. Esta regla sencilla evita muchos ataques sutiles sin que tengas que conocerlos todos.

```js
// Mal: usar el dato que mandó el usuario
const user = await User.findOne({ email: req.body.email.toLowerCase() });
if (user) await sendReset(req.body.email);   // ← email del atacante

// Bien: usar el dato confiable de la base de datos
if (user) await sendReset(user.email);       // ← email ya verificado
```

## Tratar los datos no confiables como radiactivos

Muchas aplicaciones **tienen** que procesar datos no confiables. En ese caso, trátalos como **radiactivos**: ten cuidado con cualquier cosa que hagas con ellos, recordando que pueden venir de un atacante.

## Credenciales: entrantes y salientes

Muchos programas manejan **secretos**. El más común es una **credencial**: una contraseña, una clave secreta, un token de API, etc. Cómo protegerla depende de **en qué dirección** se usa:

| Dirección | Qué hace el software | Ejemplo en Node/Express |
| --- | --- | --- |
| **Entrante** (*inbound*) | **Recibe** una credencial y comprueba si coincide, para autenticar a otro (un usuario, otro sistema) | Login: el usuario envía su contraseña y se compara con el hash guardado (bcrypt/argon2) |
| **Saliente** (*outbound*) | **Envía** su propia credencial a otro sistema para demostrar su identidad y obtener acceso | La API se conecta a MongoDB, Redis, Azure Blob Storage o a otra API con una clave o token |

```mermaid
flowchart LR
    U["Usuario / cliente"] -->|"credencial entrante"| S["Tu software"]
    S -->|"credencial saliente"| D["Base de datos / API externa"]
```

**Sea cual sea la dirección, las credenciales deben protegerse.** Las siguientes lecciones tratan cómo **evitar credenciales por defecto** y cómo **no dejar credenciales escritas en el código**.

## Evitar credenciales por defecto

**El software nunca debe entregarse con credenciales por defecto.** Hay infinidad de páginas web que recopilan credenciales por defecto como `admin/admin`. En cuanto alguien encuentra las tuyas, tarde o temprano acaban en esas listas.

| Si la credencial por defecto es... | El atacante puede entrar a... |
| --- | --- |
| **Entrante** | **Tu** software |
| **Saliente** | El software **de otros** al que tu sistema se conecta |

- Si el software tiene **muchas instalaciones**, todas quedan vulnerables **a la vez**.
- **Los usuarios casi siempre aceptan el valor por defecto**: si el valor por defecto es inseguro, el software es inseguro.
- **Ofuscar el código no basta**: muchos atacantes son muy hábiles extrayendo y analizando ejecutables.

### La solución habitual: modo "primer inicio de sesión"

El software **detecta que todavía no hay credencial** (contraseña o clave) y **obliga al usuario a crear una única**. Y eso suponiendo que haga falta guardarla: a veces basta con **pedirla cada vez**.

```mermaid
flowchart TD
    A["Arranque / primer acceso"] --> B{"¿Ya existe una credencial?"}
    B -->|"No"| C["Modo primer inicio:<br/>el usuario crea una credencial única"]
    B -->|"Sí"| D["Login normal"]
    C --> D
```

> En Node: en vez de `const ADMIN_PASS = 'admin'`, al arrancar comprueba si existe un admin. Si no, exige crearlo (por ejemplo con un script de instalación o un token de configuración de un solo uso) y guarda solo el **hash** de la contraseña.

## Evitar credenciales escritas en el código (*hardcoded*)

Una **credencial *hardcoded*** es la que está guardada en el código fuente, en el código compilado o en cualquier lugar que **una persona autorizada no pueda cambiar rápidamente**.

**Siempre son un error.** Las credenciales deben cambiarse al instalar el software por primera vez y deben ser **fáciles y rápidas de cambiar**.

- El código vive en un sistema de control de versiones: cualquier credencial que esté ahí la ve **todo el que tenga acceso al repo**, que suele ser mucha más gente de la que necesita conocerla (y queda en el **historial de git** aunque la borres después).
- Disfrazarlas con codificaciones reversibles como **Base64** o **ROT13** **no las hace seguras**.

| ❌ No hagas esto | ✅ Haz esto |
| --- | --- |
| Guardar contraseñas o claves en el código | Mantener las credenciales **separadas del código** |
| Codificarlas con esquemas reversibles (Base64, ROT13…) | Usar un **almacén de secretos** o **algoritmos de hash** adecuados |
| Reutilizar las mismas credenciales en todos los entornos | Exigir **credenciales nuevas al instalar** (y distintas por entorno) |

- Los **certificados de clave pública** normalmente no son secretos, pero puede que haya que **actualizarlos**.
- Las demás credenciales suelen ser secretas y hay que protegerlas **al menos tanto como sea necesario**.
- Existen **herramientas que detectan credenciales *hardcoded*** en el código (se verán más adelante; por ejemplo, el *secret scanning* de GitHub o gitleaks).

### Autenticación entrante (contraseñas)

Guarda las credenciales **aparte** y usa un algoritmo **diseñado específicamente** para ellas: un **hash criptográfico iterado, con sal (*salt*) por usuario**, como **Argon2id**. (Se profundiza en el capítulo de Criptografía, parte 3.)

```js
const argon2 = require('argon2');
const hash = await argon2.hash(password, { type: argon2.argon2id }); // guarda solo el hash
const ok = await argon2.verify(hash, intento);                       // login
```

### Autenticación saliente (tu software se identifica ante otros)

Guarda las credenciales **fuera del código**, en un almacenamiento **protegido de todos los externos**, incluidos otros usuarios locales del mismo servidor o *host* de la nube.

```mermaid
flowchart LR
    A["En el código fuente<br/>(CWE-798)"] --> B["Variable de entorno<br/>(más débil, aceptable a veces)"] --> C["Archivo / tabla con<br/>permisos mínimos"] --> D["Almacén cifrado o<br/>gestor de secretos"]
```

*(de peor a mejor)*

- **Lo ideal:** un archivo o base de datos **cifrado**. A menudo es difícil (*¿dónde guardas la clave que abre la clave?*); los gestores de secretos en la nube, como **Azure Key Vault** con identidad administrada en AKS, resuelven ese problema porque la identidad la da la plataforma.
- **Como mínimo:** un archivo o tabla con **permisos tan restrictivos como sea posible**.
- **Variables de entorno:** son **más débiles**, porque su valor está disponible para **todo el proceso** que las carga (cualquier dependencia puede leer `process.env`). En algunos casos es aceptable, y **siempre es mucho mejor que dejarlas en el código**.

> Detalle práctico: por eso la librería `express-validator-regex-timeout-sm` arranca sus workers con `env: {}`; el código que evalúa la regex no necesita ver los secretos de `process.env`.

### Por qué importa (CWE)

| Debilidad | CWE | Ranking CWE Top 25 |
| --- | --- | --- |
| Uso de credenciales *hardcoded* | [CWE-798](https://cwe.mitre.org/data/definitions/798.html) | #16 en 2021, #19 en 2019 |
| Credenciales insuficientemente protegidas | [CWE-522](https://cwe.mitre.org/data/definitions/522.html) | #21 en 2021, #27 en 2019 |

## Tipos de datos y conversiones

Casi todos los lenguajes tienen varios **tipos de datos** (enteros, punto flotante, caracteres, strings) y algún tipo de **verificación de tipos**:

| Verificación | Cuándo | Ejemplo |
| --- | --- | --- |
| **Estática** | Antes de ejecutar | TypeScript (`tsc`), Java, Rust |
| **Dinámica** | En tiempo de ejecución | JavaScript, Python, PHP |

Estas comprobaciones ayudan a evitar operaciones no previstas entre tipos incompatibles y a veces **avisan o impiden** problemas graves.

### Conversiones y *casts*

A veces hay que **convertir** (o hacer *cast* de) un valor a otro tipo. Es necesario, pero las conversiones incorrectas causan **una cantidad desproporcionada de vulnerabilidades**:

- Pueden **perder información** (truncar, redondear, desbordar).
- Pueden producir un **valor completamente inesperado**.
- **Revisa toda conversión**, sobre todo las que pueden perder información, y pregúntate si hay riesgo.
- En lenguajes con `const`, **quitar el `const` con un *cast*** es peligroso: permite cambiar un valor del que otras partes del sistema dependen que no cambie.

```js
// Ejemplos en JavaScript de conversiones que sorprenden
parseInt('12abc');        // 12 (ignora el resto en silencio)
Number('');               // 0 (un campo vacío se vuelve 0)
Number('0x1F');           // 31
'5' * '2';                // 10, pero '5' + '2' → '52'
(2 ** 53 + 1) === 2 ** 53 // true: se pierde precisión
```

### Confusión de tipos (*type confusion*)

Caso especial: se accede a un recurso **con un tipo incompatible con su tipo original**. Es una **conversión incorrecta silenciosa**.

- En **C/C++** es fácil con los **`union`**: la misma zona de memoria admite varios tipos, y el programador debe garantizar que cada lectura o escritura use el tipo correcto.
- **No es exclusivo de C/C++**: puede pasar en cualquier lenguaje donde la misma variable pueda interpretarse de varias formas. MITRE (CWE-843) menciona **PHP** (enviar **arrays** donde se esperan **escalares**, o al revés) y **Perl** (conversión automática al usar una variable como si fuera de otro tipo).

En Node/Express pasa exactamente lo mismo:

```js
// ?role=admin&role=user  → req.query.role es un ARRAY: ['admin', 'user']
// {"password": {"$ne": ""}} → un OBJETO donde esperabas un string (inyección NoSQL en MongoDB)
User.findOne({ email: req.body.email, password: req.body.password }); // ❌ peligro

if (typeof req.body.password !== 'string') return res.status(400).end(); // ✅ comprobar el tipo
```

> Por eso tu librería `express-validator-regex-timeout-sm` rechaza todo lo que no sea string (`ERR_VALUE_NOT_STRING`) en lugar de convertirlo.

### Lo que NO cuenta como conversión: *truthy*

Comprobar si un valor es **truthy** en un `if` o `while` no se considera una conversión para este tema; es solo una forma abreviada de evaluar una condición. En JavaScript, todo es truthy **excepto** estos valores *falsy*:

`false`, `0`, `-0`, `0n`, `""`, `null`, `undefined` y `NaN`.

(Ojo de todos modos: `if (cantidad)` trata el `0` como "no hay valor".)

### Por qué importa (CWE)

| Debilidad | CWE | Ranking CWE Top 25 |
| --- | --- | --- |
| Conversión o *cast* de tipo incorrecto | [CWE-704](https://cwe.mitre.org/data/definitions/704.html) | #28 en 2019 |
| Confusión de tipos (acceso con tipo incompatible) | [CWE-843](https://cwe.mitre.org/data/definitions/843.html) | #36 en 2021 |

## Seguridad de memoria

Manejar datos no confiables es especialmente difícil en algunos lenguajes, o cuando se activan ciertos modos.

- **Lenguajes con seguridad de memoria** (*memory-safe*): impiden automáticamente leer o escribir zonas de memoria **no asignadas**. Ejemplos: JavaScript/TypeScript, Java, Python, Go, C#, Rust.
- Esa protección tiene un **costo de rendimiento**, así que algunos lenguajes orientados al rendimiento **no la tienen** o permiten **desactivarla**.

| Lenguaje | Situación |
| --- | --- |
| **C y C++** | **No** son memory-safe |
| **Rust** | Memory-safe, salvo en bloques `unsafe` |
| **C#** | Memory-safe, salvo en código `unsafe` |
| **Ada** | Memory-safe, salvo si se usa `pragma Suppress` para quitar las comprobaciones |

Desactivar la seguridad de memoria para ganar velocidad puede introducir **riesgos de seguridad graves**.

### ¿Cuánto pesa? El dato de Microsoft

Según un estudio citado por Catalin Cimpanu (ZDNet, 2019), **cerca del 70 %** de todas las vulnerabilidades de Microsoft entre **2006 y 2018** se debieron a problemas de seguridad de memoria. El porcentaje varía algo cada año, pero se ha mantenido **bastante estable** (en la gráfica oscila entre ~65 % y ~83 %, siempre alrededor del 70 %).

### Comportamiento indefinido (*undefined behavior*)

- La seguridad de memoria es un **subconjunto** de una categoría mayor: el **comportamiento indefinido**, donde **el sistema no garantiza nada**.
- La seguridad de memoria protege contra **acciones concretas**; el comportamiento indefinido significa que lo que hace el programa es **totalmente impredecible**.
- **C y C++ tienen muchísimos comportamientos indefinidos**, por eso es especialmente difícil escribir software seguro en ellos.

```mermaid
flowchart TD
    UB["Comportamiento indefinido<br/>(el sistema no garantiza nada)"] --> MS["Errores de seguridad de memoria"]
    MS --> OOB["Lecturas/escrituras fuera de límites<br/>(buffer overflow)"]
    MS --> DF["Doble liberación (double free)"]
    UB --> OTROS["Otros: desbordamiento de enteros con signo,<br/>variables sin inicializar, etc."]
```

### Aunque tu lenguaje sea seguro…

Puedes sufrir estos problemas **aunque programes en un lenguaje memory-safe**: tu código puede llamar a otro código con comportamiento indefinido. **Casi todos los programas llaman a algo escrito en C o C++**, así que pueden ser vulnerables **indirectamente**.

> En Node: el propio runtime (V8, libuv, OpenSSL, zlib) está escrito en C/C++, igual que los **addons nativos** (`bcrypt`, `sharp`, `re2`…). Por eso importa mantener Node y esas dependencias actualizados.

### Qué viene en el capítulo

1. **Lecturas y escrituras fuera de límites**, incluidos los *buffer overflows*: uno de los trucos más conocidos de los atacantes.
2. **Doble liberación** (*double free*).
3. La categoría general de los **comportamientos indefinidos**.

## Lecturas y escrituras fuera de límites (*buffer overflow*)

Una de las vulnerabilidades más comunes: una lectura o escritura que se sale **fuera de los límites** de la memoria, en código sin seguridad de memoria. Son frecuentes y **fáciles de explotar**. Se conocen desde hace mucho: Aleph One (Elias Levy) explicó en detalle cómo explotarlas en *Smashing the Stack for Fun and Profit* (**1996**).

| CWE | Debilidad | Top 25 2021 | Top 25 2019 |
| --- | --- | --- | --- |
| [CWE-787](https://cwe.mitre.org/data/definitions/787.html) | Escritura fuera de límites | **#1** | #12 |
| [CWE-125](https://cwe.mitre.org/data/definitions/125.html) | Lectura fuera de límites | #3 | #5 |
| [CWE-119](https://cwe.mitre.org/data/definitions/119.html) | Restricción incorrecta de operaciones dentro de los límites de un búfer (el problema general) | #17 | **#1** |

### ¿Qué es un búfer y qué pasa si te sales?

Casi todos los programas guardan resultados intermedios en zonas de memoria llamadas **búferes**. Leer y escribir **dentro** del búfer está bien. El problema es salirse:

```c
char x[10];   // índices válidos: 0 a 9
...
x[i] = y;     // ¿y si i vale 10, -1 o 5000?
```

Cada lenguaje lo maneja distinto:

| Comportamiento | Qué pasa | Ejemplos |
| --- | --- | --- |
| **Redimensionar** | El array crece automáticamente para que el valor quepa | JavaScript (`arr[50] = 1` agranda el array), Perl, PHP |
| **Error** | Se lanza un error (normalmente una excepción) | Java (`ArrayIndexOutOfBoundsException`), Python (`IndexError`), C#, Rust (*panic*) |
| **Acceso inseguro** | La operación **se acepta** y se convierte en una posible vulnerabilidad | C, C++, ensamblador; y Rust/C#/Ada con las comprobaciones desactivadas |

### Comportamiento indefinido en C

En C, leer o escribir fuera de un búfer (por índice o por puntero) es **comportamiento indefinido**: si se ejecuta, el código puede hacer **cualquier cosa**, incluso algo sin relación, **en cualquier momento**. Lecturas recomendadas:

- Raph Levien, *With Undefined Behavior, Anything is Possible* (2018).
- Raymond Chen, *Undefined behavior can result in time travel* (2014).
- John Regehr, *A Guide to Undefined Behavior in C and C++*, partes 1-3 (2010).

En la práctica, sin seguridad de memoria:

- Una **escritura** fuera del búfer suele **corromper estructuras internas**: puede sobrescribir variables locales o **cambiar qué código se ejecuta cuando la función retorna** (la dirección de retorno).
- Una **lectura** fuera del búfer puede **revelar información interna**, incluidos **secretos** de los que depende la seguridad (claves, mecanismos de *hardening*). Ejemplo famoso: **Heartbleed** (OpenSSL, 2014).
- Los compiladores de C/C++ pueden generar **código máquina impredecible**, porque **asumen que eso nunca ocurre**.

Los atacantes llevan **décadas** perfeccionando estos *exploits* porque son comunes y llevan rápido a ataques devastadores.

### Nombres de los ataques

El más común: escribir más allá del final de un array → **desbordamiento de búfer clásico** (*classic buffer overflow*).

| Dónde está el búfer | Nombre del ataque |
| --- | --- |
| En la **pila** (*stack*), p. ej. una variable local | ***Stack smashing*** |
| En el ***heap*** (reservado antes con `new` o `malloc`) | ***Heap smashing*** |

```mermaid
flowchart TD
    A["char buf[10] en la pila"] --> B["El atacante envía 50 bytes"]
    B --> C["Se escriben más allá de buf"]
    C --> D["Sobrescriben variables locales<br/>y la dirección de retorno"]
    D --> E["Al retornar, la función salta<br/>al código del atacante"]
```

### Las lecturas también son peligrosas: Heartbleed

- Si un atacante logra que tu programa **escriba** fuera de su búfer, el resultado suele ser una vulnerabilidad grave en la que el atacante puede hacer que el programa haga **cualquier cosa**.
- Históricamente preocupaban más las **escrituras** que las **lecturas**, pero **Heartbleed (2014)** demostró que una lectura fuera de límites también puede ser **extremadamente peligrosa**: revela información sensible y puede permitir **comprometer el sistema por completo**.
- Incluso **un solo byte** de lectura o escritura fuera de límites puede ser una vulnerabilidad crítica.

**Heartbleed ([CVE-2014-0160](https://cve.mitre.org/cgi-bin/cvename.cgi?name=cve-2014-0160))**

| | |
| --- | --- |
| **Dónde** | OpenSSL, una librería criptográfica usadísima |
| **Debilidad** | **Lectura más allá del final de un búfer** (*buffer over-read*) en el *heap*, por **validación de entrada incorrecta** |
| **Qué filtraba** | Datos muy sensibles que maneja OpenSSL, como las **claves privadas** de los servidores |
| **Impacto** | Afectó a muchísimos sitios populares: secuestro de cuentas y filtración de datos de **millones de pacientes** |

Cómo funcionaba: el mensaje *heartbeat* de TLS dice "te envío N bytes, devuélvemelos". OpenSSL **confiaba en la longitud N que declaraba el cliente** en lugar de comprobarla contra lo que realmente recibió. El atacante enviaba 1 byte y declaraba 64 KB → el servidor devolvía su byte **más ~64 KB de memoria contigua** (contraseñas, cookies, claves).

```mermaid
sequenceDiagram
    participant A as Atacante
    participant S as Servidor (OpenSSL)
    A->>S: Heartbeat: "hola" (declara longitud 64 KB)
    Note over S: No compara la longitud declarada<br/>con los 4 bytes recibidos
    S-->>A: "hola" + ~64 KB de memoria del heap<br/>(claves, cookies, contraseñas)
```

> Es un fallo de **validación de entrada** (capítulo anterior) que se convierte en un fallo de **seguridad de memoria**: nunca confíes en una longitud que te dice el atacante.

CWE relacionados: [CWE-119](https://cwe.mitre.org/data/definitions/119.html) (restricción incorrecta de operaciones dentro de los límites de un búfer) y [CWE-118](https://cwe.mitre.org/data/definitions/118.html) (acceso incorrecto a un recurso indexable, "error de rango").

## Cómo contrarrestar los desbordamientos de búfer

Hay muchos artículos y cursos sobre por qué este problema es tan peligroso, pero para desarrollar basta con una regla: **asegúrate de que toda lectura y escritura quede siempre dentro de sus límites.**

### 1. Usa lenguajes con seguridad de memoria (y no la desactives)

La solución más simple: **siempre que sea práctico, usa un lenguaje memory-safe y mantén la protección activada.** Casi todos los lenguajes lo son por defecto: si te sales del búfer, lo redimensionan o lanzan un error en vez de ceder el control al atacante. Es lo más fácil cuando escribes código desde cero.

A veces no es práctico: muchos kernels y aplicaciones críticas en rendimiento están en C o C++, y Rust, C# o Ada permiten desactivar las comprobaciones. En ese caso:

- **Limita al mínimo el código inseguro**: en Rust, C# o Ada, reduce todo lo posible el código que corre con la protección desactivada.
- En bases grandes de C/C++, **reescribe en un lenguaje seguro las partes más expuestas o riesgosas**.
- Ejemplo: **Firefox** estaba escrito sobre todo en C++; desde **2017** Mozilla fue reemplazando partes por **Rust** (proyecto *Oxidation*), y cada vez hay más Firefox en Rust.

### 2. Si tienes que programar sin seguridad de memoria

Tienes que implementar **tú mismo todas las comprobaciones**. Cada una es fácil; lo difícil es **no equivocarse nunca**, y hasta los desarrolladores expertos se equivocan.

- Apóyate en **herramientas, revisiones de código y pruebas** (se verán en la Parte 3).
- Si una comprobación falla, lo más seguro es **rechazar la entrada y no hacer nada**. **Recortar** los datos parece inofensivo, pero puede dejar que el atacante influya en lo que queda en memoria, y saber si eso es explotable es muy difícil.

### Prácticas más seguras en C

| | Qué hacer |
| --- | --- |
| ❌ **Evitar funciones propensas a desbordes** | `strcpy()` y `strcat()`. Incluso `strncpy()` y `strncat()` se usan mal fácilmente (errores *off by one*, ineficiencia) |
| ✅ **Alternativas más seguras** | `snprintf()` (escribe con formato sin pasarse de una longitud) y `memccpy()` (copia sin exceder un máximo). **Aun así, revisa su valor de retorno** por si hubo truncamiento y manéjalo de forma segura (a menudo, dejando de procesar la entrada) |
| ✅ **Memoria dinámica** | `asprintf()` / `vasprintf()` reservan un string nuevo del tamaño necesario. **Libera** la memoria cuando no se use y **solo una vez**. Si no puedes seguir esto con disciplina, probablemente no deberías usar C |

```c
char dest[16];
int n = snprintf(dest, sizeof dest, "%s", entrada);
if (n < 0 || (size_t)n >= sizeof dest) {
    return ERROR;            // no cupo: rechazar, no seguir con datos recortados
}
```

### 3. Endurecimiento (*hardening*) del compilador y del sistema operativo

| Medida | Qué hace | En gcc/clang |
| --- | --- | --- |
| **ASLR** (aleatorización del espacio de direcciones) | Coloca los objetos en posiciones aleatorias de memoria, así es más difícil apuntar a uno concreto | Requiere modo PIE: `-fPIE` |
| **Memoria no ejecutable** | La memoria con instrucciones no puede ser escribible a la vez: cuesta más modificar el programa o inyectar código | (lo aplican el SO y el enlazador) |
| **Canarios** (*canaries*) | Antes de retornar, ciertas funciones comprueban un valor "guardián"; si cambió, hubo un desbordamiento de escritura | `-fstack-protector` |
| **Inserción automática de comprobaciones de límites** | El compilador añade comprobaciones aunque el código no las pidiera | `-D_FORTIFY_SOURCE=2` |

Actívalas en **compilación, pruebas y producción** si escribes o llamas a código sin seguridad de memoria. Pero ojo: **frenan muchos ataques, no eliminan el riesgo**. En el mejor caso convierten "el atacante toma el control" en "el programa deja de funcionar"… y ese es el **mejor** caso.

> **La única forma de no tener código vulnerable es no tener código vulnerable.**

> En Node: JavaScript es memory-safe (leer fuera de un array da `undefined`, escribir lo agranda). Pero `Buffer.allocUnsafe()` devuelve memoria **sin inicializar** que puede contener datos viejos (secretos): usa `Buffer.alloc()` salvo que vayas a sobrescribirla toda.

## Doble liberación y uso después de liberar

Los programas reservan memoria (p. ej. con `new`), la usan un tiempo y luego hay que liberarla.

- **Casi todos los lenguajes la liberan solos**: es la **gestión automática de memoria** (o *garbage collection*), por conteo de referencias o por rastreo (*tracing*). No tienes que preocuparte.
- En **C** (`free`) y **C++** (`delete`) hay que liberarla **a mano**.

| Error | Qué pasa | Consecuencia |
| --- | --- | --- |
| **No liberar** (*memory leak*, [CWE-401](https://cwe.mitre.org/data/definitions/401.html)) | El programa consume cada vez más memoria | Lentitud o caída → **pérdida de disponibilidad** |
| **Doble liberación** (*double free*, [CWE-415](https://cwe.mitre.org/data/definitions/415.html)) | La misma zona de memoria se libera **dos veces** | Corrupción de estructuras internas del gestor de memoria |
| **Uso después de liberar** (*use after free*, [CWE-416](https://cwe.mitre.org/data/definitions/416.html)) | Se accede a memoria **ya liberada** | Se leen/escriben datos que ahora pertenecen a otra cosa |

En lenguajes con seguridad de memoria estos problemas **no existen**. En C/C++, una doble liberación o un uso después de liberar puede **corromper estructuras de bajo nivel** y cambiar valores que parecen no tener relación. Si el atacante puede provocarlos, puede hacer que el programa haga **cualquier cosa**: controla la infraestructura sobre la que corre tu programa.

```c
char *p = malloc(32);
free(p);
strcpy(p, datos);   // ❌ uso después de liberar: esa memoria puede ser ya de otro objeto
free(p);            // ❌ doble liberación
```

### Cómo evitarlo

1. **Lo más simple:** usa lenguajes con gestión automática de memoria (casi todos los modernos).
2. Si no es práctico:
   - **Simplifica el código** para que siempre esté claro **cuándo y dónde** se libera la memoria.
   - Asegúrate de que cada liberación ocurra **exactamente una vez**.
   - Considera **poner el puntero a `NULL`** tras liberarlo (`free(NULL)` no hace nada, y usarlo falla de forma predecible en vez de silenciosa). Los compiladores suelen eliminar las asignaciones innecesarias, así que cuesta casi nada.

```c
free(p);
p = NULL;   // ✅ un segundo free(p) ya no hace nada
```

### Por qué importa (CWE)

| Debilidad | CWE | Ranking CWE Top 25 |
| --- | --- | --- |
| Uso después de liberar | [CWE-416](https://cwe.mitre.org/data/definitions/416.html) | **#7** en 2021 y en 2019 |
| Doble liberación | [CWE-415](https://cwe.mitre.org/data/definitions/415.html) | #31 en 2019 |
| No liberar memoria al terminar su vida útil | [CWE-401](https://cwe.mitre.org/data/definitions/401.html) | #32 en 2021 |

> En Node no hay `free`, pero sí puede haber *memory leaks* (cachés o arrays que crecen sin límite, listeners que nunca se quitan) que en un pod de AKS acaban en un OOMKilled: también es un problema de disponibilidad.

## Evitar el comportamiento indefinido

Muchos lenguajes están definidos por **especificaciones formales**. Siempre que sea práctico, **escribe código que cumpla la especificación**: así funciona en todos los casos y es más probable que siga funcionando cuando cambien las implementaciones del lenguaje.

### Comportamiento no especificado (varias opciones válidas)

A veces la especificación permite **varios resultados válidos** (*comportamiento no especificado* o *dependiente del compilador*). Escribe el código para que **no importe cuál se elija**.

- En muchos lenguajes, en `f(aa, bb, cc)` **no está definido el orden** en que se evalúan los argumentos: no sabes si se calcula antes `aa` o `cc`.
- Con **hilos**, se ejecutan en paralelo y en **orden arbitrario**.
- **No dependas de lo que hacen hoy tus herramientas**: puede cambiar al actualizarlas.

### Comportamiento realmente indefinido

En C y C++ hay construcciones con comportamiento **realmente indefinido**: la especificación **no garantiza nada**. Como dice el C FAQ: puede pasar cualquier cosa; el programa puede no compilar, fallar, dar resultados incorrectos en silencio… o, por casualidad, hacer justo lo que querías.

- **Cualquier comportamiento indefinido puede ser (y a menudo es) una vulnerabilidad.** Aunque hoy no lo sea, una pequeña actualización del compilador, del sistema operativo o de la configuración puede convertirlo en una.
- C y C++ tienen **muchísimos**: en C hay **cientos**; la lista ocupa **11 páginas** en el anexo J.2 del borrador final de C18. Y es muy fácil escribirlos sin querer.

Ya vimos algunos: lecturas/escrituras fuera de límites, uso después de liberar y doble liberación. Otros dos importantes:

| Comportamiento indefinido | Ejemplo | CWE | Top 25 |
| --- | --- | --- | --- |
| **Desreferenciar un puntero nulo** | Evaluar `*p` cuando `p` es `NULL`: no tiene por qué "leer un valor inválido", puede pasar cualquier cosa | [CWE-476](https://cwe.mitre.org/data/definitions/476.html) | #15 en 2021, #14 en 2019 |
| **Desbordamiento de enteros con signo** | `INT_MAX + 1`: no hay garantía de que "dé la vuelta" a negativo | [CWE-190](https://cwe.mitre.org/data/definitions/190.html) (también cubre el desbordamiento sin signo, que en C sí está definido) | #12 en 2021, #8 en 2019 |

```c
int x = INT_MAX;
if (x + 1 < x) { /* "detectar desbordamiento" */ }
// ❌ El compilador puede ELIMINAR este if: asume que el desbordamiento
//    con signo nunca ocurre, así que la condición "siempre es falsa".
```

Por eso muchos expertos recomiendan **evitar C y C++ cuando el código tiene que ser seguro**: es más difícil escribir software seguro en ellos. Aun así, hay razones para elegirlos, y si algo ya está escrito en ellos, cambiarlo cuesta.

### Reducir el riesgo en C y C++

| Medida | Ejemplos (gcc/clang) |
| --- | --- |
| **Leer bien los estándares** para conocer los comportamientos indefinidos comunes y evitarlos activamente | — |
| **Activar avisos y detectores** de comportamiento indefinido (no lo detectan **siempre**) | `-fsanitize=signed-overflow`, `-ftrapv` (detiene el programa en desbordamientos con signo), `-fsanitize=address`, `-fsanitize=undefined`, `-fcatch-undefined-behavior` |
| **Obligar al compilador a dar un significado** a ciertos comportamientos indefinidos (no dependas de ello, pero reduce el impacto de un error) | `-fwrapv` (los enteros dan la vuelta al desbordar), `-fno-delete-null-pointer-checks`, `-fno-strict-overflow` |

> Las herramientas, en el mejor de los casos, detectan **algunos** comportamientos indefinidos, no todos. La mejor defensa es usar un lenguaje con **pocos o ningún** comportamiento indefinido. Si no es razonable, **conoce exactamente qué no está definido** y escribe el código para no depender de ello.

> En JavaScript no hay comportamiento indefinido al estilo C: `Number.MAX_SAFE_INTEGER + 2` da un resultado incorrecto pero **definido** (pérdida de precisión). Para enteros grandes usa `BigInt`.

## Desbordamiento de enteros (*integer overflow*)

Calcular enteros es muy común (por ejemplo, sumar 1 a un contador), pero **ningún ordenador maneja infinitos dígitos**. Muchos lenguajes usan un **número fijo de bits** para sus enteros, así que los valores mínimo y máximo son mucho menores de lo que el ordenador podría representar.

Si un atacante logra que un cálculo **se salga del rango** del tipo (desbordamiento hacia arriba, *overflow*, o hacia abajo, *underflow*), puede provocar un comportamiento impredecible y una **vulnerabilidad**. Es relativamente común porque los desarrolladores olvidan que los enteros tienen límites.

### Cómo lo maneja cada lenguaje

| Lenguaje | Qué pasa al salirse del rango |
| --- | --- |
| **C y C++, enteros con signo** (`int`) | **Comportamiento indefinido**: el programa puede hacer cualquier cosa. Debes asegurarte de que el atacante no pueda provocarlo |
| **C y C++, enteros sin signo** | **Dan la vuelta** (*wrap around*): el máximo + 1 suele ser **0** |
| **Otros lenguajes con enteros de tamaño fijo** (Java, C#, Go…) | Con y sin signo **dan la vuelta**. Si el atacante lo provoca y tu código no lo maneja, puede ser un problema grave |
| **Lenguajes de precisión arbitraria** (Python, Ruby, Scheme) | Pasan automáticamente a formatos de **"números grandes"**. Muchos otros lenguajes los ofrecen como librería o tipo (`BigInt`, `BigInteger`), pero hay que pedirlos |
| **JavaScript** | No tiene enteros: usa **punto flotante** y solo representa enteros exactos hasta **2⁵³** |

Sobre los números grandes:
- No son infinitos (no hay memoria infinita), pero **reducen mucho** el riesgo.
- A menudo, al superar el espacio disponible se lanza una **excepción**, y el programa debe manejarla.
- Problema común: al **llamar a código de otro lenguaje**, el número grande se convierte a un formato de ancho fijo que **no cabe**, y vuelve el problema.

### El caso especial de JavaScript

La especificación (ECMAScript) **no tiene enteros**: son números de punto flotante. Más allá de 2⁵³ pasan cosas raras, y algunos operadores solo trabajan con rangos más pequeños (de -2³¹ a 2³¹-1, o de 0 a 2¹⁶-1). **Valida la entrada antes de usarlos.**

```js
const max = 2 ** 53;
max + 1 === max;              // true: sumar 1 no cambia nada
(2 ** 31) | 0;                // -2147483648: los operadores de bits usan 32 bits con signo
(2 ** 32) >>> 0;              // 0: da la vuelta en 32 bits sin signo
String.fromCharCode(65536 + 65); // 'A': solo usa 16 bits (0 a 2¹⁶-1)
Number.isSafeInteger(n);      // ✅ comprueba que n sea un entero exacto
```

> Cuando intercambies números entre lenguajes (p. ej. JSON entre Node y Java, o un ID de 64 bits de una base de datos), verifica que la conversión no **pierda precisión ni trunque**. Un número "seguro" en un lenguaje puede desbordarse en otro.

### La defensa: validación de entrada

La forma más simple de evitar estas vulnerabilidades es **validar la entrada**:

- Impón **mínimos y máximos** a toda entrada numérica no confiable.
- **Detecta y maneja** los desbordamientos antes o después de los cálculos.

Si validas bien, ninguna operación aritmética debería producir un desbordamiento peligroso.

### Caso real: NetUSB ([CVE-2021-45608](https://cve.mitre.org/cgi-bin/cvename.cgi?name=CVE-2021-45608))

El módulo del kernel **KCodes NetUSB**, usado por muchísimos fabricantes de routers, tenía un desbordamiento de enteros:

1. Recibía del cliente (no confiable) una **longitud**.
2. Le **sumaba 0x11** y reservaba esa cantidad de memoria.
3. Si la longitud era enorme (todos los bits a 1, `0xFFFFFFFF`), la suma **daba la vuelta** y quedaba un número **pequeño** (`0xFFFFFFFF + 0x11 = 0x10` = 16 bytes).
4. Luego copiaba los datos en ese búfer **demasiado pequeño** → **desbordamiento de búfer** → ejecución remota de código en millones de routers.

```mermaid
flowchart LR
    A["Atacante: longitud = 0xFFFFFFFF"] --> B["longitud + 0x11<br/>da la vuelta → 0x10"]
    B --> C["Reserva solo 16 bytes"]
    C --> D["Copia los datos enormes"]
    D --> E["Desbordamiento de búfer<br/>(RCE)"]
```

Lecciones:
- **Comprueba si hay vuelta** (*wraparound*) cuando uses datos del atacante, sobre todo para decidir **tamaños** o **rangos**.
- **Valida siempre los datos no confiables**: no había ninguna razón para aceptar una petición de reserva tan grande.
- **Mínimo privilegio**: el módulo escuchaba en la **WAN** (Internet) en vez de solo en la **LAN**. Limitar el acceso a lo necesario reduce la probabilidad y el impacto de una vulnerabilidad.

> CWE-190 (desbordamiento o vuelta de enteros): #12 en el Top 25 de 2021 y #8 en 2019.

## Ideas clave

- Validar la entrada no basta: los datos de origen no confiable siguen siendo peligrosos mientras se procesan.
- Nada de contraseñas por defecto ni secretos dentro del código fuente.
- Los errores de memoria (como los *buffer overflows*) y el comportamiento indefinido son fuentes clásicas de vulnerabilidades.
- Procesa en un entorno confiable (el servidor), no en el navegador o la app del usuario; lo que devuelva un sistema no confiable es dato no confiable.
- Si ya tienes un dato verificado, úsalo (ej.: enviar el reset al email de la BD, no al que escribió el usuario).
- Los datos no confiables son "radiactivos": cuidado en cada operación.
- Credenciales entrantes (las recibes y verificas) y salientes (las envías para identificarte): ambas hay que protegerlas.
- Nunca entregues software con credenciales por defecto (`admin/admin`): usa un modo de primer inicio que obligue a crear una credencial única, o pídela cada vez.
- Credenciales *hardcoded* = error siempre (CWE-798): quedan en el repo y en su historial. Base64/ROT13 no protegen nada.
- Entrantes: hash iterado con sal por usuario (Argon2id). Salientes: fuera del código, idealmente cifradas o en un gestor de secretos; como mínimo con permisos restrictivos. Variables de entorno: más débiles, pero mejor que el código.
- Las conversiones y casts incorrectos causan muchas vulnerabilidades (CWE-704): revisa toda conversión, sobre todo las que pierden información. Nunca quites un `const` con un cast.
- Confusión de tipos (CWE-843): usar un dato como si fuera de otro tipo. En Express: arrays en la query y objetos en el body donde esperabas strings → comprueba el tipo.
- C y C++ no son memory-safe; Rust, C# y Ada lo son salvo que se desactive (`unsafe`, `pragma Suppress`). ~70 % de las vulnerabilidades de Microsoft (2006-2018) fueron de seguridad de memoria.
- La seguridad de memoria es parte del comportamiento indefinido (el sistema no garantiza nada). Aunque tu lenguaje sea seguro, puedes heredar estos fallos del código C/C++ al que llamas (runtime, addons nativos).
- Lecturas/escrituras fuera de límites: CWE-787 fue el #1 del Top 25 de 2021. Según el lenguaje: se redimensiona, da error, o (C/C++) se acepta como comportamiento indefinido → corrupción de memoria, fuga de secretos, ejecución de código. *Stack smashing* (pila) y *heap smashing* (heap).
- Las lecturas fuera de límites también son críticas: Heartbleed (2014) filtró claves privadas porque OpenSSL confiaba en la longitud declarada por el cliente. Basta un byte fuera de límites para una vulnerabilidad crítica.
- Contra los desbordamientos: usa lenguajes memory-safe y no desactives la protección; si no puedes, limita el código inseguro, comprueba todo, rechaza (no recortes) y evita `strcpy`/`strcat` (usa `snprintf`/`memccpy` revisando el retorno). El *hardening* (ASLR, memoria no ejecutable, canarios, `_FORTIFY_SOURCE`) ayuda, pero no elimina el riesgo.
- Sin gestión automática de memoria (C `free`, C++ `delete`): no liberar → memory leak (disponibilidad); liberar dos veces (double free, CWE-415) o usar tras liberar (use after free, CWE-416, #7 del Top 25) → el atacante puede tomar el control. Libera exactamente una vez y pon el puntero a `NULL`.
- Cumple la especificación del lenguaje y no dependas de comportamientos no especificados (orden de evaluación de argumentos, orden de hilos) ni de lo que hace hoy tu compilador.
- Comportamiento indefinido = el estándar no garantiza nada = posible vulnerabilidad (hoy o tras una actualización). C tiene cientos: punteros nulos (CWE-476), desbordamiento de enteros con signo (CWE-190)… Mitiga con sanitizers (`-fsanitize=address,undefined`) y flags como `-fwrapv`, pero lo mejor es un lenguaje sin comportamiento indefinido.
- Los enteros tienen límites: en C/C++ el desbordamiento con signo es indefinido y el sin signo da la vuelta; en Java/C#/Go da la vuelta; Python/Ruby usan números grandes; JavaScript solo es exacto hasta 2⁵³ y sus operadores de bits usan 32 bits. Defensa: validar mínimos y máximos y detectar desbordamientos (NetUSB: longitud + 0x11 dio la vuelta → búfer pequeño → RCE).
