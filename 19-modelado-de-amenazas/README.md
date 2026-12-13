# Modelado de amenazas

Este capítulo explica lo básico del **modelado de amenazas** y un método concreto llamado **STRIDE**. La idea es **pensar como un atacante** al diseñar el software: buscar amenazas y contrarrestarlas antes de que existan.

**Objetivos de aprendizaje:**
1. Explicar lo básico del modelado de amenazas.
2. Explicar qué es STRIDE y cómo se aplica.

## Introducción al modelado de amenazas

Un truco útil para crear sistemas seguros es **pensar como un atacante antes de escribir o cambiar el código**.

**Modelado de amenazas:** examinar los **requisitos y el diseño** para pensar cómo podría un atacante explotar o entrar en el sistema, y así **evitar esos problemas desde el principio**. En el curso, *modelado de ataques* se usa como sinónimo (algunos distinguen ambos términos; la terminología varía mucho, lo importante es hacerlo).

Una gran ventaja: se hace **antes** de invertir mucho tiempo en código, cuando cambiar el diseño todavía es barato.

### ¿Cuándo merece la pena?

- Si **no hay un riesgo de seguridad significativo**, probablemente no hace falta.
- Tampoco suele merecer la pena para un **componente pequeño** dentro de un sistema que no se centra en seguridad (p. ej. un paquete de JavaScript de una sola función para manipular texto).
- Se centra en **sistemas más grandes con fronteras de confianza claras**. Si hay riesgo real y el sistema es grande, pensarlo con cuidado **sí** vale la pena.

### Definir el alcance

- No te limites solo a tu sistema: a veces hay que incluir **componentes o servicios externos**. Así detectas amenazas que aprovechan las **costuras entre sistemas**.
- Esta visión de **"sistema de sistemas"** ayuda a definir una arquitectura segura en un entorno más amplio.
- En muchas organizaciones necesitarás a la **dirección** para conseguir datos, ponderar amenazas y mitigaciones y sumar a otras personas. Por eso los managers deben entender el tema a alto nivel (para eso está el curso **LFD125**).

### ¿Por dónde empezar?

Distintos enfoques ponen el foco en:
1. **El atacante**: sus objetivos, capacidades y forma de operar.
2. **Los activos** que hay que proteger.
3. **El diseño del sistema** (y el sistema de sistemas del que forma parte).

Conviene pensar un poco en los tres, pero hace falta un punto de partida. Los expertos en seguridad suelen empezar por el atacante o los activos. Para la mayoría de **desarrolladores es más fácil empezar por el diseño**: no todos saben en detalle cómo opera un atacante, y a muchas organizaciones les cuesta decidir qué activos son los más importantes. En cambio, dividir un problema en partes es algo que todo desarrollador sabe hacer.

Sobre **cómo** analizar: algunos crean **árboles de ataque** (cada árbol parte de un evento que el atacante quiere provocar y va hacia atrás mostrando cómo podría ocurrir). Funciona, pero exige **experiencia en métodos de ataque**, que pocos desarrolladores tienen.

### Otros métodos

| Método | Idea principal |
| --- | --- |
| **PASTA** (*Process for Attack Simulation and Threat Analysis*) | Centrado en el ataque y en el riesgo, con **7 etapas**. Une objetivos de negocio y requisitos técnicos e implica a quienes toman decisiones. Requiere mucho conocimiento y participación del negocio. |
| **Trike** | Marco de auditoría: construye una matriz **actor × activo × acción** (crear, leer, actualizar, borrar) con permisos, y de ahí deriva amenazas (elevación de privilegios o denegación de servicio). |
| **OCTAVE** | Evaluación estratégica basada en riesgos, centrada en riesgos **organizativos**, no tecnológicos. |

No hay un método "perfecto". Muchos desarrolladores encuentran fácil empezar con **STRIDE**.

## STRIDE

**STRIDE** es un método centrado en el diseño creado por **Microsoft**. Es mejor conocer **un método simple que ayude** que uno complejo que no llegues a usar. Se puede ver como una **lluvia de ideas estructurada** de amenazas y mitigaciones. La versión del curso se llama **STRIDE por elemento** (*STRIDE-per-element*).

### Los 5 pasos (válidos para cualquier método)

Microsoft recomienda:
1. Definir los **requisitos de seguridad**.
2. Crear un **diagrama de la aplicación**.
3. **Identificar** amenazas.
4. **Mitigar** amenazas.
5. **Validar** que se han mitigado.

### Paso 2: diagrama de flujo de datos (DFD)

Representa el diseño con un **DFD** sencillo:

| Elemento | Símbolo | Qué es |
| --- | --- | --- |
| **Proceso** | Círculo | Código que procesa datos |
| **Almacén de datos** | Líneas arriba y abajo del nombre (o cilindro) | Base de datos, ficheros, caché… |
| **Flujo de datos** | Flecha | Datos que se mueven, incluso por la red |
| **Interactor / entidad externa** | Icono simple (p. ej. monigote) | Algo fuera del sistema que interactúa con él |
| **Frontera de confianza** | Línea discontinua | Límite entre lo confiable y lo no confiable |

Los **elementos** son todo excepto las fronteras de confianza.

Reglas prácticas para un buen diagrama:
- Todo almacén de datos tiene **al menos una entrada y una salida** ("los datos no salen de la nada").
- Solo los **procesos** leen o escriben en almacenes ("nada de telequinesis").
- Los elementos parecidos dentro de una misma frontera se pueden **agrupar** ("mantén el modelo simple").

Ejemplo (una API como las que hago con Express y MongoDB):

```mermaid
flowchart LR
    U([Usuario / navegador]) -- petición HTTPS --> API((API Express))
    subgraph Frontera de confianza: servidor
        API -- consultas --> DB[(MongoDB)]
        API -- trabajos --> Q[(Redis / BullMQ)]
        Q --> W((Worker))
    end
    API -- llamada HTTPS --> EXT([Servicio de pagos externo])
```

### Paso 3: identificar amenazas con STRIDE

Recorre **cada elemento** y pregúntate qué amenazas le aplican. STRIDE es el acrónimo de las seis categorías; cada una ataca una propiedad de seguridad:

| Letra | Amenaza | Qué hace el atacante | Propiedad violada | Mitigación típica |
| --- | --- | --- | --- | --- |
| **S** | *Spoofing* (suplantación) | Se hace pasar por otro (usuario, servidor, servicio) | **Autenticación** | Autenticación fuerte, MFA, certificados, firmas |
| **T** | *Tampering* (manipulación) | Modifica datos o código | **Integridad** | Validación, firmas, hashes, permisos, TLS |
| **R** | *Repudiation* (repudio) | Niega haber hecho algo y no hay prueba | **No repudio** | Logs de auditoría protegidos, firmas |
| **I** | *Information disclosure* (divulgación) | Lee información que no debería | **Confidencialidad** | Cifrado, control de acceso, minimizar datos |
| **D** | *Denial of service* (DoS) | Impide que el sistema funcione | **Disponibilidad** | Límites de recursos, rate limiting, timeouts |
| **E** | *Elevation of privilege* (elevación) | Consigue permisos que no tiene | **Autorización** | Mínimo privilegio, comprobar permisos en cada petición |

Qué amenazas aplican normalmente a cada tipo de elemento (tabla clásica de Microsoft):

| Elemento | S | T | R | I | D | E |
| --- | :-: | :-: | :-: | :-: | :-: | :-: |
| Entidad externa | ✓ | | ✓ | | | |
| Proceso | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Almacén de datos | | ✓ | ✓* | ✓ | ✓ | |
| Flujo de datos | | ✓ | | ✓ | ✓ | |

\* El repudio aplica a los almacenes cuando guardan logs de auditoría.

Herramientas: basta un programa de dibujo, un procesador de texto o una hoja de cálculo. También hay herramientas específicas: **Microsoft Threat Modeling Tool** y **OWASP Threat Dragon**. Un libro muy leído: *Threat Modeling: Designing for Security*, de Adam Shostack.

> El modelado de amenazas **no garantiza** encontrar todos los problemas y puede ser excesivo si no hay amenazas importantes. Pero si las hay, STRIDE es una forma sencilla de pensar las preguntas clave antes de invertir mucho tiempo.

> No aplicar modelado de amenazas forma parte de **A04:2021 (Insecure Design)** del OWASP Top 10.

## Ejercicio 1: identificar amenazas

Sistema web modelado en tres nodos: **servidor web / infraestructura**, **aplicación web** y **base de datos**. Hay que colocar 18 amenazas, una por cada nodo y letra.

**Solución:**

| Nodo | S | T | R | I | D | E |
| --- | --- | --- | --- | --- | --- | --- |
| Servidor web / infraestructura | T12 | T9 | T6 | T15 | T3 | T17 |
| Aplicación web | T8 | T14 | T16 | T2 | T11 | T5 |
| Base de datos | T1 | T4 | T10 | T7 | T18 | T13 |

Resumen de cada amenaza (en mis palabras):

| # | Amenaza | Por qué ese nodo y esa letra |
| --- | --- | --- |
| T1 | Con credenciales robadas, el atacante se conecta **directo a la BD** como la cuenta de servicio de la app | BD / **S**: suplanta una identidad ante la BD, sin pasar por la app |
| T2 | Excepciones sin manejar devuelven el **stack trace** (rutas, versiones, quizá claves) al usuario | App / **I**: lo genera el manejo de errores de la app |
| T3 | Un **SYN flood** agota las conexiones TCP del servidor | Servidor / **D**: la tabla de conexiones es del sistema operativo |
| T4 | Alguien con acceso al almacenamiento de backups **altera el backup**; al restaurarlo se sobrescriben datos buenos | BD / **T**: datos persistentes falsificados |
| T5 | Un usuario normal cambia `/user/profile` por `/admin/users` y entra al panel de admin | App / **E**: mantiene su identidad pero gana permisos de admin |
| T6 | El servidor web tiene los **logs de peticiones desactivados**; no hay forma de saber qué hizo el atacante | Servidor / **R**: no se pueden atribuir acciones |
| T7 | El backup nocturno queda **en texto plano** en una carpeta compartida legible por todos | BD / **I**: cualquiera puede leer los datos |
| T8 | Una cookie **"recuérdame" falsificada** hace que la app trate al atacante como otro usuario | App / **S**: suplanta a un usuario (no gana permisos nuevos) |
| T9 | Con shell en el servidor, el atacante cambia la config para **redirigir `/api/payment`** a su host | Servidor / **T**: modifica un artefacto persistente (config) |
| T10 | La **auditoría de la BD** está desactivada; nadie sabe quién ejecutó `DELETE FROM orders` | BD / **R** |
| T11 | Un **JSON profundamente anidado** hace que el deserializador de la app agote la memoria | App / **D**: el fallo está en la librería de la app, no en el servidor |
| T12 | Comprometen el **DNS** que usa el servidor para llamadas salientes; pagos y antifraude responden desde hosts del atacante | Servidor / **S**: suplantan a servicios legítimos |
| T13 | La cuenta de la app en la BD tiene **todos los privilegios** y puede otorgarlos; el atacante crea cuentas admin | BD / **E** |
| T14 | El **precio va en un campo oculto** del formulario y la app confía en él | App / **T**: manipula datos que la app debería verificar en el servidor |
| T15 | La carpeta **`.git`** quedó dentro del document root: cualquiera descarga todo el historial (y secretos) | Servidor / **I**: lo sirve la configuración del servidor |
| T16 | La app registra que se envió un correo de reseteo pero **no qué admin lo pidió** | App / **R** |
| T17 | El servidor web **corre como `root`**: cualquier ejecución de código da control total | Servidor / **E** |
| T18 | Muchas conexiones a medio autenticar **agotan el pool de conexiones** de la BD | BD / **D** |

## Ejercicio 2: mitigar amenazas

| Amenaza | Mitigación |
| --- | --- |
| **T1** Inyección SQL en el login (condición siempre verdadera) | **M4** Consultas parametrizadas: la entrada es siempre un dato, nunca sintaxis |
| **T2** XSS almacenado en comentarios que roba el token de sesión | **M3** Codificar la salida HTML (`<` → `&lt;`) antes de insertarla en la página |
| **T3** Robo del token de sesión espiando tráfico sin cifrar | **M2** Exigir **TLS** en todas las conexiones |
| **T4** Fuerza bruta de contraseñas comunes en el login | **M1** Limitar los intentos fallidos por ventana de tiempo (bloqueo o retraso) |

## Ideas clave

- Modelar amenazas = revisar requisitos y diseño pensando como atacante, **antes** de escribir el código. Vale la pena en sistemas grandes con fronteras de confianza; no para componentes pequeños sin riesgo.
- Define bien el alcance (incluye servicios externos y las "costuras" entre sistemas) e implica a la dirección.
- Se puede empezar por el atacante, los activos o el diseño; para desarrolladores lo más fácil suele ser el diseño. Otros métodos: árboles de ataque, PASTA, Trike, OCTAVE.
- STRIDE (Microsoft): requisitos → DFD → identificar → mitigar → validar. DFD con procesos, almacenes, flujos, interactores y fronteras de confianza.
- S-T-R-I-D-E ↔ autenticación, integridad, no repudio, confidencialidad, disponibilidad, autorización. Se aplica por elemento del diagrama.
- No hacer modelado de amenazas forma parte de A04:2021 (diseño inseguro). Herramientas: Microsoft Threat Modeling Tool, OWASP Threat Dragon.
