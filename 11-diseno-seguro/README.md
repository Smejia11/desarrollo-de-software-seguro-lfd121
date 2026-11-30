# 11 · Diseño seguro

En el diseño, las decisiones de seguridad pasan a ser **estructurales** en lugar de accidentales. Un buen diseño hace que el software sea más fácil de defender, más difícil de usar indebidamente y más resistente a los ataques.

## ¿Qué es el diseño?

El software no trivial hay que **dividirlo en componentes más pequeños** que trabajen juntos. Decidir **cómo** se divide el problema y **cómo** interactúan esos componentes es el **diseño** o **diseño arquitectónico**. El resultado de esas decisiones también se llama así.

- **Ejemplo:** estás diseñando cuando decides en qué clases y métodos se divide un problema, o en qué capas (controladores, servicios, repositorios).
- **Ojo:** aquí "diseño" significa diseño de **sistema o arquitectura**, no diseño de interfaz de usuario.

## El proceso de diseño

| Idea | Qué significa |
| --- | --- |
| **El diseño es iterativo** | No se hace una sola vez: es común implementar, darse cuenta de que el diseño no funciona y ajustarlo. Cada vez que replanteas cómo interactúan los componentes, estás rediseñando |
| **Evoluciona con la funcionalidad** | Cuando cambia lo que hace el software, suele tener que cambiar el diseño. Por eso el diseño seguro es un **proceso continuo**, no un evento único |
| **Mejores diseños, más seguridad** | Unos diseños son mejores que otros (más mantenibles, más rápidos…) y algunos son **más seguros**. No hay truco mágico, pero décadas de experiencia dejaron **principios de diseño** que ayudan a elegir bien |

## Principios de diseño seguro

Los **principios de diseño** son guías generalmente acertadas, basadas en la experiencia y la práctica: **reglas prácticas** (*rules of thumb*) para evitar rápido un mal diseño y orientarte hacia uno bueno.

Lo que **no** son:

- **No garantizan la seguridad**: ayudan a pensar, pero **no reemplazan pensar**.
- **No siempre aplican**: algunos no sirven en todas las situaciones.
- **A veces chocan entre sí**: por ejemplo, un principio pide mantener las cosas simples, pero puede que necesites más complejidad para lograr otra cosa.
- **En casos raros** puede haber buenas razones de seguridad para incumplir uno por completo.

> 🔑 **Concepto clave:** tu software será en general **más seguro** si piensas en los principios de diseño seguro e intentas aplicarlos. Son **sabiduría destilada**: tenlos en cuenta en cada decisión de diseño.

## Fronteras de confianza

Al diseñar hay que pensar en qué componentes **puedes confiar** (y cuánto) y en cuáles **no necesariamente**. La **frontera de confianza** (*trust boundary*) es simplemente el límite entre los componentes en los que confías y los que no.

Dónde está esa frontera **depende del tipo de software**:

| Tipo de software | En qué confías | En qué no confías | Dónde está la frontera |
| --- | --- | --- | --- |
| **Aplicación del lado del servidor** | El equipo, el sistema operativo y el runtime de contenedores donde corre | Los clientes externos (alguno puede estar controlado por un atacante) | **Entre el servidor y los clientes** |
| **App móvil** que habla con tu servidor | El servidor remoto que controlas | El canal de comunicación (cífralo con **TLS**), Internet en general y las **otras apps** del teléfono | **Entre tu app e Internet**, y **entre tu app y las otras apps** |

### La confianza no es absoluta

En la app móvil, probablemente confías en que el sistema operativo del teléfono funcionará para ese usuario, **pero ese usuario podría ser un atacante**. Por eso, **ciertos secretos nunca deben llegar a la app móvil**.

```js
// ❌ El secreto viaja dentro de la app móvil o del frontend: cualquiera puede extraerlo
const API_KEY_PROVEEDOR = 'sk_live_...';

// ✅ El secreto vive solo en el servidor (dentro de la frontera de confianza);
//    la app llama a tu backend y es el backend quien usa la clave
app.post('/cotizar', authenticate, async (req, res) => {
  const resultado = await proveedor.cotizar(req.body, { apiKey: process.env.PROVEEDOR_API_KEY });
  res.json(resultado);
});
```

> Los principios de diseño seguro empiezan por **conocer tu estructura y tus fronteras de confianza**.

## Los principios de Saltzer y Schroeder (1975)

Muchos principios clave de diseño seguro los identificaron en **1975** Jerome H. Saltzer y Michael D. Schroeder (S&S) en el artículo [*The Protection of Information in Computer Systems*](http://web.mit.edu/Saltzer/www/publications/protection/index.html). Lo notable es que **han resistido el paso del tiempo**: siguen igual de vigentes hoy.

| # | Principio | Qué dice | Ejemplo práctico |
| --- | --- | --- | --- |
| 1 | **Mínimo privilegio** (*least privilege*) | Cada usuario y programa opera con los **menos privilegios posibles**. Limita el daño de un accidente, error o ataque, y reduce las interacciones entre programas privilegiados | El usuario de la base de datos de la API solo puede leer y escribir sus colecciones, no administrar el clúster |
| 2 | **Mediación completa** (*complete mediation*), o **no evitable** | **Se comprueba cada intento de acceso**, y el mecanismo se ubica donde **no se pueda saltar** | Un middleware de autorización que se aplica a **todas** las rutas, no solo a algunas |
| 3 | **Economía de mecanismo** (*economy of mechanism*), o **simplicidad** | El sistema, y sobre todo la parte de la que depende la seguridad, debe ser **lo más simple y pequeño posible** | Una sola función de autorización bien probada, en vez de comprobaciones repartidas por todo el código |
| 4 | **Diseño abierto** (*open design*) | La protección **no debe depender de que el atacante no la conozca**. Actúa como si el mecanismo fuera público y confía solo en el secreto de pocos elementos fáciles de cambiar (contraseñas, claves privadas). La **seguridad por oscuridad** en general no funciona | Usar algoritmos estándar (bcrypt, AES) con claves secretas, no un "cifrado propio" escondido |
| 5 | **Valores por defecto seguros** (*fail-safe defaults*) | La instalación por defecto debe ser la **segura**. Si no es seguro que algo deba permitirse, **no se permite** | Denegar por defecto: si una ruta no declara permisos, se rechaza |
| 6 | **Separación de privilegios** (*separation of privilege*) | El acceso depende de **más de una condición**: si el atacante rompe una (por ejemplo, roba una contraseña), el sistema sigue protegido | Autenticación en dos factores (2FA/MFA); aprobación de dos personas para un pase a producción |
| 7 | **Mínimo mecanismo común** (*least common mechanism*), o **minimizar lo compartido** | Reducir la cantidad y el uso de mecanismos compartidos. No compartir archivos, directorios, núcleo del sistema operativo ni equipos con algo en lo que no confías | Separar en distintos namespaces o clústeres los servicios de clientes distintos; no compartir un mismo Redis entre entornos |
| 8 | **Aceptabilidad psicológica** (*psychological acceptability*), o **fácil de usar** | La interfaz debe ser fácil de usar, para que la gente use los mecanismos de protección **correctamente y de forma rutinaria** | Inicio de sesión con passkeys o MFA por notificación, en vez de procesos tan engorrosos que la gente busque saltárselos |

> **Ojo con la confusión de nombres:** a veces se llama *"privilege separation"* a dividir un programa en partes con distintos privilegios. Eso **no** es el principio 6 (separación de privilegios), sino un ejemplo de **mínimo privilegio** (principio 1).

### Por qué siguen vigentes

Los principios de diseño seguro son atemporales porque se centran en el **comportamiento humano**, la **simplicidad del sistema** y la **confianza controlada**. Desde 1975 se han identificado otros principios, que el curso irá viendo.

Recuerda: son **reglas prácticas**. Piensa en ellos al dividir tu problema, pero puede haber buenas razones para no aplicar alguno. **No reemplazan pensar; te guían mientras piensas.**

## Mínimo privilegio en detalle

Cada usuario (persona o programa) debe operar con los **menos privilegios posibles**. En general: **no permitas leer ni escribir información si ese usuario no lo necesita**.

Esto **limita el daño** de un ataque y **reduce la complejidad** de las interacciones de seguridad. Aplica incluso dentro de un programa: idealmente, solo la **parte más pequeña** que necesita privilegios debería tenerlos (sin llegar a complicar tanto el programa que deje de ser simple).

### Diagrama 1 · La idea central: el "radio de daño"

Si un atacante compromete tu aplicación, **hereda los privilegios que tenga la aplicación**. Con mínimo privilegio, el daño posible es mucho menor.

```mermaid
flowchart LR
    A[Atacante] -->|explota una vulnerabilidad| APP[API comprometida]

    subgraph SIN["Sin mínimo privilegio"]
        APP -->|usuario admin de la BD| BD1[(Todas las bases de datos)]
        BD1 --> D1[Lee, modifica y borra TODO]
    end
```

```mermaid
flowchart LR
    A[Atacante] -->|explota una vulnerabilidad| APP[API comprometida]

    subgraph CON["Con mínimo privilegio"]
        APP -->|usuario con permisos solo sobre cotizaciones| BD2[(Colección cotizaciones)]
        BD2 --> D2[Daño limitado a esa colección]
        APP -.->|acceso denegado| OTRAS[(Usuarios, pagos, configuración)]
    end
```

### Diagrama 2 · Cómo decidir qué privilegios dar

Las técnicas, en orden de preferencia: **lo mejor es no dar privilegios**; si no se puede, darlos mínimos, quitarlos pronto o al menos acortar su duración.

```mermaid
flowchart TD
    INICIO[Un componente pide un privilegio] --> Q1{¿Se puede evitar<br/>darle privilegios especiales?}
    Q1 -->|Sí| OK1[No se los des<br/>Es la mejor opción]
    Q1 -->|No| Q2[Dale solo los mínimos<br/>usuario o rol con derechos limitados]
    Q2 --> Q3{¿Puede soltarlos<br/>de forma permanente?}
    Q3 -->|Sí| OK2[Suéltalos lo antes posible<br/>un ataque posterior ya no los aprovecha]
    Q3 -->|No| OK3[Limita cuánto tiempo<br/>están activos]
    OK2 --> FIN[Además: separa en módulos,<br/>usa sandbox y reduce la superficie de ataque]
    OK3 --> FIN
    OK1 --> FIN
```

### Diagrama 3 · Dividir en módulos con desconfianza mutua

Separa la parte que necesita privilegios del resto. El módulo privilegiado **no debe confiar del todo** en los demás (**diseño de desconfianza mutua**): así, si una parte cae, el atacante no obtiene todo de inmediato.

```mermaid
flowchart LR
    U[Usuario o atacante] --> PUB

    subgraph C1["Contenedor 1 · sin privilegios"]
        PUB[API pública<br/>interfaz y lógica general]
    end

    subgraph C2["Contenedor 2 · privilegiado"]
        PRIV[Servicio de pagos<br/>única parte con acceso a claves]
        VAL{Valida cada petición<br/>no confía en la API pública}
    end

    PUB -->|petición acotada| VAL
    VAL -->|válida| PRIV
    VAL -->|inválida| RECH[Rechazada]
    PRIV --> SECRETO[(Claves y datos sensibles)]
```

Mecanismos de separación: **contenedores, máquinas virtuales, Linux seccomp** y *wrappers* de seguridad. Hay que **configurarlos bien** y limitar los privilegios de cada parte. **No son infalibles**, pero hacen más difícil el ataque y reducen el daño.

### Diagrama 4 · Reducir la superficie de ataque

La **superficie de ataque** es el conjunto de operaciones (API, puertos de red abiertos…) a las que puede llegar un atacante. Cada operación pública es una puerta más.

**Antes:** todo expuesto a Internet.

```mermaid
flowchart LR
    I1((Internet)) --> E1["/cotizar"]
    I1 --> E2["/admin/usuarios"]
    I1 --> E3["/debug/config"]
    I1 --> E4["/reportes/internos"]
```

**Después:** a Internet solo llega lo que el público necesita; lo interno queda en la red interna y el debug desaparece.

```mermaid
flowchart LR
    I2((Internet)) --> F1["/cotizar"]
    RED[Red interna o VPN] --> F2["/admin/usuarios"]
    RED --> F4["/reportes/internos"]
    X["/debug eliminado<br/>en producción"]
```

Pregúntate en cada operación pública: **¿de verdad el público necesita acceder?** Si no, no la expongas. En especial, **no dejes operaciones de debug en producción**: son una fuente común de problemas.

### Resumen de técnicas

| # | Técnica | Ejemplo |
| --- | --- | --- |
| 1 | **Evitar dar privilegios especiales** (lo mejor) | En Linux, evitar programas `setuid`/`setgid`; usar `sudo` para pedir privilegios de forma explícita |
| 2 | **Minimizar privilegios y acceso a datos** | Ejecutar con un usuario de sistema limitado, no con `root`; limitar al usuario de BD (SQL `GRANT`, ACL de Redis, roles de MongoDB) |
| 3 | **Soltar privilegios cuanto antes**, de forma permanente | Un proceso que arranca con privilegios para abrir el puerto 443 y luego los suelta |
| 4 | **Si no se pueden soltar, limitar su duración** | Menos eficaz, pero reduce lo que puede hacer un atacante con acciones limitadas |
| 5 | **Dividir en módulos** y restringir los privilegiados | Separar la interfaz de la parte privilegiada (diagrama 3) |
| 6 | **Reducir la superficie de ataque** | No exponer endpoints internos ni de debug (diagrama 4) |
| 7 | **Validar toda la entrada** antes de aceptarla | Sin que se pueda saltar: eso es la **mediación completa** (siguiente tema) |
| 8 | **Ejecutar en un sandbox** | Un entorno con capacidades restringidas a propósito |
| 9 | **Restringir permisos de archivos y recursos** | Nada escribible por todos (y legible por todos, rara vez); en Android, otra app podría modificarlo |

#### Ejemplos en tu stack

```js
// MongoDB: usuario de la API solo con lectura y escritura en su base de datos
db.createUser({
  user: 'api_cotizador',
  pwd: passwordFromVault(),
  roles: [{ role: 'readWrite', db: 'cotizaciones' }],   // no 'root', no 'dbAdminAnyDatabase'
});
```

```dockerfile
# Contenedor: no ejecutar como root
FROM node:22-alpine
WORKDIR /app
COPY --chown=node:node . .
USER node
CMD ["node", "server.js"]
```

### Ejemplos de mínimo privilegio en la práctica

| Situación | Qué hacer | Por qué |
| --- | --- | --- |
| **Aplicaciones web** | No dejar que los usuarios lean archivos del servidor como los *include* o los de configuración. En un servidor web tradicional, guardar fuera del **DOCROOT** (la raíz de documentos) todo lo que no se sirva directamente, y negar explícitamente servir archivos que no deben servirse | Esos archivos pueden revelar, sin querer, información suficiente (por ejemplo, contraseñas) para entrar al sistema |
| **Archivos de configuración del sistema** | Por defecto, los usuarios normales no deben poder **escribir** la configuración del sistema (por ejemplo, `/etc` en Linux); cuando sea práctico, tampoco **leerla**. Si hace falta dar lectura más amplia, usar un **directorio de configuración** (nombre terminado en `.d`) en vez de un único archivo | Los administradores suelen guardar contraseñas y claves en la configuración. Con un directorio, los archivos con secretos pueden tener permisos más estrictos que el resto, y además los gestores de paquetes añaden o quitan archivos fácilmente |
| **APIs externas** (REST, GraphQL) | No ofrecer operaciones de **escritura** si no se espera que se usen; si se ofrecen, **limitar quién** puede usarlas. Definir **dueños** de los datos y que solo el dueño los modifique. Si es práctico, diseñar el software para que **no pueda escribir** aunque un atacante lo comprometa | Evita que cualquiera modifique cualquier cosa |

```
/etc/miapp.conf            ← un solo archivo: o todo es legible o nada lo es

/etc/miapp.d/              ← directorio de configuración
├── 10-general.conf        (644: legible por todos)
├── 20-logging.conf        (644: legible por todos)
└── 90-secretos.conf       (600: solo el dueño; contraseñas y claves)
```

### Error común: no soltar los privilegios en todos los casos

La mala gestión de privilegios es, por desgracia, **común**. Un caso típico: el programa **no suelta los privilegios en todos los caminos**, porque una **excepción se salta** el código que debía soltarlos, o porque ese código no funciona en todos los casos. El programa sigue corriendo con derechos innecesarios.

```mermaid
flowchart TD
    A[Sube privilegios] --> B[Hace la tarea privilegiada]
    B --> C{¿Lanza una excepción?}
    C -->|No| D[Suelta privilegios]
    C -->|Sí| E[Salta directo al manejador de errores]
    E --> F[El programa sigue con privilegios<br/>innecesarios: más daño si lo atacan]
    D --> G[Sigue sin privilegios]
```

La solución es soltarlos en un bloque que se ejecute **siempre**, haya error o no:

```js
// ❌ Si tareaPrivilegiada() lanza una excepción, nunca se sueltan los privilegios
subirPrivilegios();
await tareaPrivilegiada();
soltarPrivilegios();

// ✅ finally se ejecuta siempre, con o sin excepción
subirPrivilegios();
try {
  await tareaPrivilegiada();
} finally {
  soltarPrivilegios();
}
```

Aplicar bien el mínimo privilegio exige atención en **cada capa**: permisos de archivos, APIs y **manejo de errores**. Cada restricción reduce el daño potencial y hace el sistema más resistente.

> 🗒️ **Nota del curso:** la mala gestión de privilegios está en el CWE Top 25 (n.º 29 en 2021 y n.º 24 en 2019): [**CWE-269**](https://cwe.mitre.org/data/definitions/269.html) (*Improper Privilege Management*).

> 🗒️ **Nota del curso:** los permisos incorrectos son una causa tan común de vulnerabilidades que están en el CWE Top 25 (n.º 22 en 2021 y n.º 15 en 2019): **CWE-732** (*Incorrect Permission Assignment for Critical Resource*). Es todavía peor si los permisos **por defecto** son inseguros: **CWE-276** (*Incorrect Default Permissions*).

## Mediación completa (no evitable)

Cada vez que un programa recibe una petición, al menos de una fuente en la que no confía del todo (es decir, de **fuera de la frontera de confianza**), **debe comprobarla**.

Las comprobaciones de seguridad incluyen verificar que la petición está **autorizada** y que la **entrada es válida** antes de actuar. También se llama **no evitable** (*non-bypassability*), porque el atacante **no debe poder saltarse** esas comprobaciones.

### El error común

Ejecutar las comprobaciones de seguridad **en un sistema que el atacante puede controlar**. Si el atacante controla ese sistema, se salta todas sus comprobaciones sin esfuerzo.

```mermaid
flowchart LR
    subgraph MAL["❌ Comprobación en el cliente"]
        direction LR
        A1[Atacante] -->|desactiva el JS<br/>o usa curl o Postman| V1[Validación<br/>en el navegador]
        V1 -.->|se la salta| S1[Servidor<br/>acepta sin comprobar]
    end
```

```mermaid
flowchart LR
    subgraph BIEN["✅ Comprobación en el servidor"]
        direction LR
        A2[Cualquier cliente<br/>navegador, curl, Postman] --> FC[Frontera de confianza]
        FC --> M{Servidor comprueba:<br/>¿autorizado?<br/>¿entrada válida?}
        M -->|Sí| OK[Procesa la petición]
        M -->|No| NO[Rechaza]
    end
```

> La mediación completa significa que **un componente de confianza verifica cada petición**, sin atajos ni excepciones.

```js
// ✅ La autorización se aplica a TODAS las rutas por defecto (no se puede olvidar en una)
const router = express.Router();
router.use(authenticate);   // ¿quién eres?
router.use(authorize);      // ¿puedes hacer esto?

router.get('/cotizaciones/:id', getCotizacion);
router.post('/cotizaciones', validate(cotizacionSchema), crearCotizacion);  // ¿la entrada es válida?
```

### Ejemplo de diseño inseguro: `maxlength` en el HTML

Una aplicación web envía al cliente un HTML que limita la longitud de un campo a 100 caracteres:

```html
<input id="name" type="text" maxlength="100">
```

- **Está bien** como comprobación rápida para evitar **errores accidentales** del usuario.
- **No sirve como seguridad**: el atacante **controla su propio navegador**, así que saltarse ese límite es trivial y puede enviar una entrada mucho más larga.

No puedes depender del navegador para ninguna comprobación de seguridad si el atacante puede controlarlo o reemplazarlo.

| Validación | Para qué sirve | ¿Es seguridad? |
| --- | --- | --- |
| **En el cliente** (HTML, JavaScript) | **Comodidad**: avisar al usuario rápido, sin esperar al servidor | ❌ No: el atacante la controla |
| **En el servidor** | **Seguridad**: es la que de verdad decide | ✅ Sí: está dentro de la frontera de confianza |

```js
// La misma regla, repetida en el servidor: esta es la que cuenta
app.post('/perfil', (req, res) => {
  const { name } = req.body;
  if (typeof name !== 'string' || name.length === 0 || name.length > 100) {
    return res.status(400).json({ error: 'El nombre debe tener entre 1 y 100 caracteres' });
  }
  // ...guardar
});
```

> La validación en el cliente es útil por **comodidad**, pero las comprobaciones de seguridad **siempre** deben hacerse en el **servidor**.

### Ejemplo de diseño inseguro: seguridad en JavaScript/WASM y acceso directo a la BD

Otro diseño inseguro muy común: enviar al navegador código (**JavaScript** o **WebAssembly**) que hace las **comprobaciones de seguridad** antes de mandar los datos al servidor.

- El **atacante controla el navegador**; el servidor lo controlas tú.
- Por eso **no puedes confiar en nada** de lo que haga el navegador: cualquier comprobación que corra en el cliente se salta trivialmente.

Un problema relacionado es dar **acceso directo a la base de datos** a usuarios no confiables:

- Normalmente no necesitan acceso completo, así que tienen muchos más privilegios de los necesarios: **viola el mínimo privilegio**.
- Además, facilita que el atacante **se salte por completo** las comprobaciones de seguridad.

```mermaid
flowchart TB
    AT[Atacante con sesión válida]
    subgraph NAV1["Se ejecuta en el navegador · lo controla el atacante"]
        APPJS[JavaScript propio de la app<br/>con validaciones de entrada<br/>relevantes para la seguridad]
        FW[Framework o librería JS<br/>React, Angular, Vue, jQuery...]
    end
    subgraph SRV1["Se ejecuta en el servidor de confianza"]
        FILES[Archivos JS que el<br/>navegador descarga]
        BD1[(BD con API que da acceso<br/>directo a TODOS los datos<br/>a cualquier usuario con sesión)]
        LOGIN[Mecanismo de login]
    end
    FILES -.->|se descargan| APPJS
    FILES -.->|se descargan| FW
    FW <-->|consulta los datos| BD1
    BD1 <--> LOGIN
    AT ==>|se salta el JS y llama<br/>directo a la API de la BD| BD1
```

**La alternativa segura:** todas las comprobaciones de seguridad se hacen en el **servidor**, porque es el sistema en el que se puede confiar. Además, **no hay acceso directo a la base de datos**.

```mermaid
flowchart TB
    AT[Atacante con sesión válida]
    subgraph NAV2["Se ejecuta en el navegador · no confiable"]
        APPJS2[JavaScript propio de la app<br/>checks rápidos solo por comodidad]
        FW2[Framework o librería JS<br/>React, Angular, Vue, jQuery...]
    end
    subgraph SRV2["Se ejecuta en el servidor de confianza"]
        FILES2[Archivos JS que el<br/>navegador descarga]
        API2[Código del servidor<br/>validación de entrada y control de acceso<br/>relevantes para la seguridad]
        BD2[(Base de datos<br/>sin acceso directo)]
        LOGIN2[Mecanismo de login]
    end
    FILES2 -.->|se descargan| APPJS2
    FILES2 -.->|se descargan| FW2
    FW2 <-->|peticiones| API2
    API2 <--> BD2
    API2 <--> LOGIN2
    AT ==>|aunque se salte el JS,<br/>pasa por los mismos controles| API2
```

### ¿No es duplicar la validación?

Se puede usar JavaScript de forma segura, solo hay que hacerlo bien:

- **Sí** puedes mandar JavaScript al cliente y hacer allí algunas comprobaciones, por ejemplo para **dar respuesta rápida** al usuario.
- Pero si un atacante puede controlar algún navegador (y no los servidores), esas comprobaciones **no cuentan para la seguridad**. Por eso **todas** las comprobaciones de entrada relevantes para la seguridad deben estar **en el servidor**, aunque algunas ya se hayan hecho en el cliente.

> Las validaciones del servidor **no son una repetición**: las del cliente **nunca fueron de fiar**, así que la única validación real es la del servidor.

### Ejemplo de diseño inseguro: apps móviles que hacen toda la seguridad

Pasa lo mismo con las **apps móviles** que hacen todas las comprobaciones de seguridad antes de enviar los datos al servidor.

- **No puedes suponer** que las comprobaciones de la app vayan a ejecutarse de verdad: un atacante puede **modificar la app** o incluso **crear una nueva** que se las salte por completo.
- Tampoco puedes confiar en las **otras apps del mismo dispositivo**: pueden ser maliciosas.

| Dónde | Qué hacer |
| --- | --- |
| **App móvil** | Comprobaciones rápidas para la **experiencia de usuario** (avisos, formatos) |
| **Servidor** | La **validación de seguridad real**: autenticación, autorización y validación de entrada |

> La regla es la misma para navegador, app móvil o cualquier cliente: **todo lo que está fuera de la frontera de confianza puede estar controlado por el atacante**.

### Ojo: no es "servidor bueno, cliente malo"

El mensaje **no** es que el servidor siempre sea confiable y el cliente nunca. Lo que importa es que, en casi todos los casos, **el código en el que necesitas confiar debe ejecutarse en un entorno en el que puedas confiar**.

| Si escribes… | Confías en | No confías en |
| --- | --- | --- |
| Una **API** (servidor) | Tu servidor, su sistema operativo y su runtime | Los clientes: navegadores, apps, Postman… |
| Un **navegador web** (cliente) | Los servicios del sistema operativo local | Los **servidores web remotos** arbitrarios: algunos pueden enviar datos maliciosos |
| Un **backend que consume la API de un tercero** | Tu propio servidor | Las **respuestas del tercero**: hay que validarlas igual que cualquier entrada |

> La confianza depende del **entorno**, no de si el código corre en un cliente o en un servidor. La pregunta clave es siempre: **¿de qué lado de la frontera de confianza está esto?**

### La clave: el código de confianza, en un entorno de confianza

> 🔑 **Todo código en el que necesites confiar debe ejecutarse en un entorno en el que puedas confiar**, nunca en un sistema que pueda controlar un atacante.

- Usar JavaScript del lado del cliente, WebAssembly o apps móviles **no es el problema**. Escribir navegadores tampoco. El problema es **depender** de un sistema que puede controlar un atacante.
- En un sistema web cliente-servidor típico, el **código del servidor** (que controlas tú) debe hacer **todas** las comprobaciones de seguridad: el atacante puede construir o modificar su propio cliente, incluido el JavaScript que le mandó el servidor.
- Las comprobaciones rápidas en sistemas no confiables están bien **para dar respuesta al usuario**; para la seguridad, todas se hacen (o se **rehacen**) en un sistema de total confianza.
- El **lenguaje da igual**: en el servidor puedes validar con JavaScript (Node.js), WebAssembly o lo que sea; lo que importa es **dónde** se ejecuta.

### ¿Y si de verdad necesito ejecutar código de confianza en un sistema no confiable?

Se puede intentar, pero **suele salir mal** y es un **tema muy avanzado**. Algunas técnicas que se han probado:

| Técnica | Qué promete | El problema |
| --- | --- | --- |
| **Cifrado homomórfico** | Ejecutar cálculos mientras los datos siguen cifrados | Solo es práctico en casos muy específicos: es **órdenes de magnitud más lento** y mucho más complejo |
| **Intel SGX** (*Software Guard Extensions*) | Ejecutar código y guardar datos en un "enclave" protegido dentro del procesador | En la práctica, sus mecanismos se han **roto repetidas veces** ([ejemplo, Ars Technica, 2020](https://arstechnica.com/information-technology/2020/06/new-exploits-plunder-crypto-keys-and-more-from-intels-ultrasecure-sgx/)) |
| **Sistemas anti-trampas** (*anti-cheat*) en juegos | Proteger un juego que corre en el portátil o el PC del jugador | Se **burlan de forma rutinaria**. Es mejor organizar eventos presenciales donde todos los equipos sean tuyos |

> En general, es mejor optar por **soluciones simples** que no dependan de confiar en sistemas que controla el atacante.

### No uses la ofuscación como defensa

Algunos desarrolladores intentan ejecutar código de confianza en sistemas no confiables **ofuscándolo**: usan herramientas que lo vuelven difícil de leer, como la **minificación** de JavaScript, con la esperanza de que nadie lo entienda. **No lo hagas.**

| Mito | Realidad |
| --- | --- |
| "Minificado, nadie entiende mi código" | La minificación sirve para **reducir el tamaño** del archivo, no para esconder la lógica ni impedir que lo modifiquen |
| "Ofuscado, es imposible de revertir" | Todo lo que se ofusca **se puede desofuscar**, y es muy fácil con herramientas gratuitas (por ejemplo, el botón *Pretty print* `{}` de las DevTools del navegador) |

Esto conecta con el principio de **diseño abierto** de Saltzer y Schroeder: la seguridad no debe depender de que el atacante no conozca el mecanismo.

> **Ejecuta el software de confianza solo en entornos de confianza.** Así se mantiene seguro y confiable.

### Señales de alerta de un diseño que se puede saltar

Construir un sistema cuyas comprobaciones de seguridad se pueden saltar es un **error peligroso**: el sistema queda inseguro y además puede ser **muy difícil de corregir**, porque a veces hay que **reescribir grandes partes** del software.

| Señal | Qué buscar | ¿Cuándo es aceptable? |
| --- | --- | --- |
| **Validación en HTML** | HTML u otro formato enviado al cliente que hace validación de entrada relevante para la seguridad | Solo si **todas** esas comprobaciones se repiten en un entorno de confianza |
| **Código en el cliente** | JavaScript u otro código en el cliente que valida la entrada o hace operaciones de seguridad | Igual: solo si todo se repite en un entorno de confianza |
| **Apps móviles** | Una app que hace validación de entrada relevante para la seguridad | Igual: hay que volver a comprobarlo en un entorno de confianza |
| **Acceso directo a la BD** | Una base de datos accesible por red para que la use una app cliente (navegador, app móvil…) | Puede ser seguro si **cada operación permitida está autorizada** (por ejemplo, con SQL `GRANT`), pero suele ser mejor (o necesario) **mediar el acceso con un programa** (una API) |
| **Canales de red** | Un canal de comunicación que un atacante puede **secuestrar** (*hijack*): el software cree hablar siempre con el mismo usuario o sistema | Si el canal usa **TLS bien implementado** (`https:`) o **SSH**, que resisten el secuestro; la mayoría de los demás canales no |

Sobre el **acceso directo a la base de datos**: dificulta la validación de entrada y suele **violar el mínimo privilegio**, porque los usuarios casi nunca necesitan acceso completo. Si lo das, **limita los privilegios**, por ejemplo con acceso solo a una **vista de solo lectura** de una parte de la base de datos.

```sql
-- Si de verdad hace falta acceso directo: solo lectura y solo a una vista acotada
CREATE VIEW cotizaciones_publicas AS
  SELECT id, producto, prima, fecha FROM cotizaciones WHERE publicada = true;

GRANT SELECT ON cotizaciones_publicas TO app_cliente;   -- nada de INSERT, UPDATE ni DELETE
```

#### Checklist para revisar un diseño

- [ ] ¿Alguna validación de seguridad corre **solo** en el navegador o en la app móvil?
- [ ] ¿Algún cliente habla **directo con la base de datos** en vez de pasar por una API?
- [ ] Si hay acceso directo a la BD, ¿está limitado a lo mínimo (vistas, solo lectura, `GRANT`)?
- [ ] ¿Todos los canales de red usan **TLS** (`https:`) o **SSH**?
- [ ] ¿Cada petición pasa por autenticación, autorización y validación **en el servidor**?

> Recuerda: cuando un sistema permite saltarse las comprobaciones de seguridad, corregirlo puede exigir un **rediseño importante**. Es mucho más barato hacerlo bien desde el principio.

> Antipatrón típico: un frontend que se conecta **directamente** a la base de datos con credenciales incrustadas en el código del navegador. Cualquiera puede extraer esas credenciales y hacer lo que permitan. Toda petición debe pasar por una **API en el servidor**.

## El resto de los principios de Saltzer y Schroeder en detalle

Además del mínimo privilegio y la mediación completa, estos son los otros principios de S&S, que siguen siendo muy relevantes hoy.

### Economía de mecanismo (simplicidad)

La parte del sistema de la que depende la seguridad debe ser **lo más simple y pequeña posible**: así es **más fácil de revisar** y **más difícil equivocarse**.

El software moderno suele tener mucha funcionalidad y no todo puede ser simple, pero **al menos la parte de la que depende la seguridad** sí debe serlo.

> Ejemplo: toda la lógica de autorización en **un solo módulo** pequeño y bien probado, no repartida en `if` por todo el código.

### Diseño abierto

La protección **no debe depender de que el atacante no la conozca**. Actúa como si el mecanismo fuera público y confía solo en el secreto de **pocos elementos fáciles de cambiar**, como contraseñas o claves privadas.

- Un diseño abierto permite un **amplio escrutinio público** y ayuda a confirmar que el sistema es adecuado.
- En sistemas muy distribuidos **no es realista mantener secretos** en la implementación: los descompiladores y el hardware comprometido los exponen rápido.
- El **software de código abierto** (*open source*) aplica este principio: cualquiera puede revisar y mejorar el código. Ojo: el beneficio solo existe si **de verdad se revisa**.

### Valores por defecto seguros

La instalación **por defecto** debe ser la **segura**. Si no es seguro que algo deba permitirse, **no se permite**.

- **No distribuyas software con contraseñas vacías o por defecto**: exige crear una contraseña nueva al instalarlo. Así, quien lo instale rápido no queda con una contraseña conocida.
- Asegúrate de que los **permisos por defecto** sean seguros (**CWE-276**: *Incorrect Default Permissions*).

```js
// ❌ Valor por defecto inseguro
const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';

// ✅ Si no está configurada, no arranca
const adminPassword = process.env.ADMIN_PASSWORD;
if (!adminPassword) throw new Error('ADMIN_PASSWORD es obligatoria: define una contraseña antes de iniciar');
```

### Separación de privilegios (por ejemplo, 2FA)

El acceso debe depender de **más de una condición**, para que romper una no lo rompa todo.

> En resumen: si tu software tiene un **login**, debe **soportar la autenticación en dos factores (2FA)**.

### Mínimo mecanismo común (minimizar lo compartido)

Reduce los mecanismos compartidos cuando quienes los comparten tienen **privilegios distintos**. Evita compartir archivos, directorios, ejecución en el núcleo del sistema operativo o equipos con entidades no confiables.

- **En la nube** hay un compromiso: tu programa puede correr en un entorno compartido con un adversario. Suele ser aceptable porque el proveedor ofrece **mejor aislamiento** y un equipo con más experiencia vigilando los sistemas que el tuyo. Aun así, **todo lo que compartes con un atacante es una vía más de ataque**.
- Si ese riesgo es demasiado para tu aplicación, considera entornos **de un solo inquilino** (*single-tenant*) o una **nube privada**.

> Compartir reduce costos, pero puede aumentar los riesgos: la decisión depende de tus necesidades de seguridad.

### Aceptabilidad psicológica (fácil de usar)

La interfaz debe ser **fácil de usar**, para que la gente aplique los mecanismos de protección **de forma rutinaria y correcta**.

- Hay menos errores cuando las funciones de seguridad encajan con el **modelo mental** que tiene el usuario de lo que quiere proteger.
- Mucha gente cree que siempre hay que elegir entre **seguridad o usabilidad**, pero **a menudo no es así**.
- Lo difícil de usar suele ser **inseguro en la práctica**, porque la gente busca **cómo saltárselo**. La mala usabilidad muestra que el software **no se diseñó para ser seguro**.

> Un buen diseño consigue que **seguridad y usabilidad se refuercen** entre sí.

Los principios de diseño seguro equilibran **protección, simplicidad y usabilidad**. Cuanto más sólida sea la base del diseño, más difícil será para un atacante explotar debilidades después.

## Evitar condiciones de carrera

Muchos principios de diseño salen de lecciones de sistemas anteriores. Uno de los más importantes es **evitar las condiciones de carrera**.

Una **condición de carrera** (*race condition*) ocurre cuando el funcionamiento correcto de un sistema **depende del orden de los eventos**, pero **no hay control** sobre ese orden. Suele involucrar procesos o hilos que acceden a un **recurso compartido** sin un control adecuado. Sin ningún control es un defecto, y puede ser una vulnerabilidad.

### TOCTOU: del momento de comprobar al momento de usar

Muchos programas, para ser seguros, hacen dos cosas:

1. **Comprobar** si una petición está autorizada.
2. Si lo está, **actuar** sobre ella.

Si un atacante puede **cambiar la situación entre el paso 1 y el paso 2**, el programa comprueba bien que algo está autorizado, pero termina haciendo **otra cosa que no lo estaba**. Este error es tan común que tiene nombre: **TOCTOU** (*time of check – time of use*).

```mermaid
sequenceDiagram
    participant P as Programa
    participant R as Recurso compartido
    participant A as Atacante
    P->>R: 1. Comprueba: ¿está autorizado?
    R-->>P: Sí
    Note over P,A: Ventana de tiempo vulnerable
    A->>R: Cambia el recurso
    P->>R: 2. Actúa sobre algo que ya no es lo comprobado
```

### Cómo evitarlo

En muchos casos, la solución es usar **APIs que comprueban y actúan a la vez** (de forma **atómica**), para que el atacante no pueda cambiar nada entre la comprobación y el uso.

| Técnica | En vez de… | Haz… |
| --- | --- | --- |
| **Crear con privilegios mínimos** | Crear un archivo (u otro recurso) y **después** reducir sus permisos | Crearlo **ya** con permisos mínimos y ampliarlos solo si hace falta: no queda ventana con permisos de más |
| **No separar `access()` y `open()`** | Llamar a `access()` para ver si se puede abrir y luego a `open()` | Llamar **directamente a `open()`**, que ya comprueba los permisos |
| **Creación exclusiva** | Crear un archivo sin exigir que sea nuevo | Pedir creación **exclusiva**: `O_EXCL` en C, la letra `x` en `fopen()` o el flag equivalente en otros lenguajes |
| **Archivos temporales seguros** | Crear temporales con nombres predecibles en directorios compartidos | Usar las rutinas seguras del lenguaje: `tempfile` en Python, `mktemp` en shell, `fs.mkdtemp` en Node.js |

#### El problema de los archivos temporales

Un error común en sistemas tipo Unix es **crear archivos temporales de forma insegura**. Suelen crearse en directorios donde un atacante puede influir en los nombres y en la creación de otros archivos:

- Si el atacante crea el archivo **primero** y la aplicación "crea" un archivo sin exigir que sea exclusivo, la aplicación **reutiliza el archivo del atacante**.
- Usar solo la opción exclusiva **no basta**: todavía permite una **denegación de servicio** (el atacante ocupa el nombre y la app falla).
- Lo más seguro es un bucle que genera un nombre **aleatorio** en el directorio previsto y lo intenta crear **de forma exclusiva y con privilegios mínimos**. Eso es lo que hacen las rutinas seguras de cada lenguaje.

### Ejemplos en Node.js

```js
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');

// ❌ TOCTOU: entre access() y writeFile() el archivo puede cambiar (o aparecer)
await fs.access(ruta).catch(() => {});      // comprobar
await fs.writeFile(ruta, datos);            // usar

// ✅ Creación exclusiva: falla si el archivo ya existe (flag 'wx'), con permisos mínimos
await fs.writeFile(ruta, datos, { flag: 'wx', mode: 0o600 });

// ✅ Directorio temporal con nombre aleatorio, creado de forma segura
const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'cotizador-'));
```

### El mismo problema en la base de datos

TOCTOU no es solo cosa de archivos. Es muy común en APIs: **leer, comprobar y después escribir** en pasos separados.

```js
// ❌ TOCTOU: dos peticiones simultáneas pueden pasar la comprobación con el mismo saldo
const cuenta = await Cuenta.findById(id);
if (cuenta.saldo >= monto) {                   // comprobar
  cuenta.saldo -= monto;                       // usar
  await cuenta.save();
}

// ✅ Atómico: la condición y la actualización ocurren en una sola operación
const resultado = await Cuenta.findOneAndUpdate(
  { _id: id, saldo: { $gte: monto } },         // comprobar...
  { $inc: { saldo: -monto } },                 // ...y usar, a la vez
  { new: true }
);
if (!resultado) throw new Error('Saldo insuficiente');
```

Al diseñar sistemas que **controlan cómo se accede a los recursos compartidos**, se reduce la probabilidad de condiciones de carrera y de las vulnerabilidades graves que causan.

> 🗒️ **Nota del curso:** las condiciones de carrera están en el CWE Top 25 (n.º 33 en 2021 y n.º 29 en 2019): [**CWE-362**](https://cwe.mitre.org/data/definitions/362.html) (*Race Condition*). Los archivos temporales inseguros son [**CWE-377**](https://cwe.mitre.org/data/definitions/377.html) (*Insecure Temporary File*).

## Otros principios de diseño seguro

Además de evitar condiciones de carrera, estos principios reducen el impacto de los defectos, protegen los datos sensibles y aseguran que el sistema solo confíe en información verificada.

### 1. Endurecer el sistema (*hardening*)

Los defectos **van a existir**, pero no tienen por qué convertirse en vulnerabilidades. Diseña el sistema para que **un solo defecto no lleve a un compromiso total**.

- Es una aplicación del **mínimo privilegio**, pero pensar en "que sea difícil de comprometer aunque haya defectos" ayuda a encontrar más medidas.
- Ejemplos de mecanismos: **CSP** (*Content Security Policy*) en el navegador y **ASLR** (*Address Space Layout Randomization*) en el sistema operativo.
- Regla: **activa los mecanismos de hardening siempre que puedas**, o asegúrate de que tus usuarios puedan activarlos.

### 2. Mantener los secretos en secreto

Si tu software maneja secretos (claves criptográficas, contraseñas…):

| Regla | Por qué | Cómo |
| --- | --- | --- |
| **Nunca pongas secretos reales en el código fuente** | El código vive en el control de versiones y llega a más personas y sistemas de los que crees | Variables de entorno o un gestor de secretos (por ejemplo, **Azure Key Vault**) |
| **Guarda las contraseñas de los usuarios con un algoritmo diseñado para eso** | Los algoritmos de **hash con sal por usuario e iterado** (*iterated per-user salted hash*) impiden averiguar muchas contraseñas aunque roben los datos | **argon2id**, **bcrypt** o **PBKDF2** (nunca MD5 ni SHA-256 a secas) |
| **Usa `https://`, no `http://`** | Cifra la conexión y evita fugas de datos | TLS en todos los servicios |
| **No pases secretos como parámetros de línea de comandos** | Otros procesos del sistema suelen poder verlos (por ejemplo, con `ps`) | Variables de entorno o archivos con permisos restringidos |

```js
// ❌ Secreto en el código: queda en el historial de Git para siempre
const connectionString = 'mongodb://admin:SuperSecreta123@prod-db:27017';

// ✅ Secreto fuera del código
const connectionString = process.env.MONGO_URI;   // inyectado desde Key Vault o los secretos de Kubernetes

// ✅ Contraseña de usuario con un algoritmo diseñado para contraseñas
const argon2 = require('argon2');
const hash = await argon2.hash(password, { type: argon2.argon2id });
const ok = await argon2.verify(hash, intento);
```

### 3. Confiar solo en canales confiables

Solo confía en información (entradas o resultados) que llegue por **canales fiables y verificados**.

- Usa `https://` al contactar un servidor: así puedes **comprobar que tiene un certificado válido** para ese sitio.
- En general, `https` impide que un atacante **espíe o modifique** lo que se intercambia.

### 4. Separar los datos del control

Separa los **datos pasivos** de los **programas que se ejecutan**. Así, si un atacante cuela información "extra" en los datos, **no logrará que se ejecute** un programa malicioso. Refuerza el mínimo privilegio: los datos **no pueden ejecutarse** como programa.

**Ejemplo: CSP** (*Content Security Policy*). Le dice al navegador que el HTML que envías es **solo datos**: no se permiten scripts ni estilos **en línea** (los estilos también pueden actuar como programas), y solo se cargan desde **fuentes de confianza** que tú defines. Si el atacante logra alterar el HTML, **no podrá ejecutar sus propios scripts**.

```js
// Express + helmet: CSP que solo permite scripts y estilos del propio dominio
const helmet = require('helmet');
app.use(helmet.contentSecurityPolicy({
  directives: {
    defaultSrc: ["'self'"],
    scriptSrc: ["'self'"],     // sin 'unsafe-inline': los <script> en línea no se ejecutan
    styleSrc: ["'self'"],
  },
}));
```

> Juntos, estos principios hacen el sistema más resistente y reducen la probabilidad de que **un solo fallo, mala configuración o error** se convierta en una vulnerabilidad grave.

> 🗒️ **Nota del curso:** el diseño inseguro es un error tan común en aplicaciones web que fue el **n.º 4 del OWASP Top 10 de 2021** (*Insecure Design*). En el **OWASP Top 10:2025** sigue presente como **A06:2025 Insecure Design**.

## Ideas clave

- **Diseño** = dividir el software en componentes y decidir cómo interactúan (arquitectura, no interfaz).
- El diseño es **iterativo** y evoluciona con la funcionalidad: el diseño seguro es **continuo**.
- Los **principios de diseño seguro** son reglas prácticas: ayudan a pensar, **no garantizan** la seguridad, a veces no aplican y a veces chocan.
- **Frontera de confianza** = límite entre lo que confías y lo que no. En un servidor está entre el servidor y los clientes.
- **La confianza no es absoluta**: los secretos se quedan del lado confiable.
- Los **8 principios de Saltzer y Schroeder** (1975): mínimo privilegio, mediación completa, economía de mecanismo, diseño abierto, valores por defecto seguros, separación de privilegios, mínimo mecanismo común y aceptabilidad psicológica.
- **Separación de privilegios** = varias condiciones para acceder (como MFA); dividir un programa en partes con distintos privilegios es **mínimo privilegio**.
- **Mínimo privilegio**: un atacante hereda los privilegios del componente que compromete; cuantos menos tenga, menor el daño.
- Orden de preferencia: **no dar privilegios → darlos mínimos → soltarlos pronto → acortar su duración**.
- Reduce la **superficie de ataque**: nada público que no haga falta, y **nada de debug en producción**.
- Permisos incorrectos = **CWE-732**; permisos por defecto inseguros = **CWE-276**.
- Web: nada sensible dentro del **DOCROOT**. Configuración: mejor **directorios `.d`** con permisos estrictos para los secretos. APIs: **sin escrituras innecesarias** y solo el **dueño** modifica sus datos.
- Suelta los privilegios **en todos los caminos**, incluido el de error (`finally`). Mala gestión de privilegios = **CWE-269**.
- **Mediación completa**: cada petición de fuera de la frontera de confianza se comprueba (autorización y entrada válida) **en un componente de confianza**, sin atajos ni excepciones. Nunca confíes en comprobaciones hechas en un sistema que controla el atacante.
- Validar en el cliente (HTML, JavaScript, WASM, app móvil) es **comodidad**; la **seguridad** se valida en el entorno de confianza, y eso **no es duplicar**.
- No es "servidor bueno, cliente malo": la confianza depende del **entorno**. El código en el que confías debe correr en un entorno de confianza.
- La **ofuscación o minificación no es seguridad**: todo lo ofuscado se puede desofuscar (viola el **diseño abierto**).
- **Señales de alerta**: validación de seguridad en HTML, JS o apps móviles sin repetirla en el servidor, acceso directo a la BD y canales de red sin TLS ni SSH. Corregir un diseño que se puede saltar puede exigir **reescribir mucho**.
- **Valores por defecto seguros**: nunca contraseñas vacías o por defecto. **Separación de privilegios**: todo login debe soportar **2FA**. **Simplicidad**: la parte de la que depende la seguridad, lo más pequeña posible.
- **Diseño abierto**: el open source lo aplica, si de verdad se revisa. **Usabilidad**: lo difícil de usar es inseguro en la práctica; seguridad y usabilidad pueden reforzarse.
- **Condición de carrera / TOCTOU**: el estado cambia entre comprobar y usar. Solución: operaciones **atómicas** que comprueban y actúan a la vez (`open()` directo, creación exclusiva, `findOneAndUpdate` con condición, rutinas seguras de temporales). **CWE-362** y **CWE-377**.
- **Hardening**: que un defecto no lleve a un compromiso total (CSP, ASLR). **Secretos**: nunca en el código; contraseñas con argon2id, bcrypt o PBKDF2; `https`; nada de secretos en la línea de comandos.
- **Canales confiables** (`https` con certificado válido) y **separar datos de control** (CSP: el HTML es solo datos, sin scripts en línea).
