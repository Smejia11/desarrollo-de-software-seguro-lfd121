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

## Ideas clave

- **Diseño** = dividir el software en componentes y decidir cómo interactúan (arquitectura, no interfaz).
- El diseño es **iterativo** y evoluciona con la funcionalidad: el diseño seguro es **continuo**.
- Los **principios de diseño seguro** son reglas prácticas: ayudan a pensar, **no garantizan** la seguridad, a veces no aplican y a veces chocan.
- **Frontera de confianza** = límite entre lo que confías y lo que no. En un servidor está entre el servidor y los clientes.
- **La confianza no es absoluta**: los secretos se quedan del lado confiable.
- Los **8 principios de Saltzer y Schroeder** (1975): mínimo privilegio, mediación completa, economía de mecanismo, diseño abierto, valores por defecto seguros, separación de privilegios, mínimo mecanismo común y aceptabilidad psicológica.
- **Separación de privilegios** = varias condiciones para acceder (como MFA); dividir un programa en partes con distintos privilegios es **mínimo privilegio**.
