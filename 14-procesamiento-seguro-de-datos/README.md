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

## Ideas clave

- Validar la entrada no basta: los datos de origen no confiable siguen siendo peligrosos mientras se procesan.
- Nada de contraseñas por defecto ni secretos dentro del código fuente.
- Los errores de memoria (como los *buffer overflows*) y el comportamiento indefinido son fuentes clásicas de vulnerabilidades.
- Procesa en un entorno confiable (el servidor), no en el navegador o la app del usuario; lo que devuelva un sistema no confiable es dato no confiable.
- Si ya tienes un dato verificado, úsalo (ej.: enviar el reset al email de la BD, no al que escribió el usuario).
- Los datos no confiables son "radiactivos": cuidado en cada operación.
- Credenciales entrantes (las recibes y verificas) y salientes (las envías para identificarte): ambas hay que protegerlas.
- Nunca entregues software con credenciales por defecto (`admin/admin`): usa un modo de primer inicio que obligue a crear una credencial única, o pídela cada vez.
