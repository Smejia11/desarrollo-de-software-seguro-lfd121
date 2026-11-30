# 07 · Gestión de riesgos

## La necesidad de gestionar riesgos

Un **riesgo** es un **problema potencial**: algo que todavía no ha pasado, pero podría pasar.

La clave para desarrollar software **suficientemente seguro** es **gestionar los riesgos de crear software inseguro antes de que se conviertan en problemas**.

## El riesgo cero no existe

Toda actividad implica riesgos, y es poco realista esperar que no haya ninguno. En el desarrollo de software aparecen por varias vías:

| Origen del riesgo | Ejemplo |
| --- | --- |
| **Errores propios** | Como desarrollador te vas a equivocar, y algunos errores pueden acabar siendo vulnerabilidades |
| **Inserción intencional** | Alguien puede intentar meter vulnerabilidades o código malicioso en tu software durante el desarrollo |
| **Dependencias** | Lo mismo puede pasar en el software del que dependes (librerías, paquetes, imágenes base) |
| **Límites de las defensas** | Hasta las técnicas más fuertes se apoyan en supuestos o solo eliminan **parte** de los riesgos |

## ¿Qué es la gestión de riesgos?

Según Douglas Hubbard (*The Failure of Risk Management*, 2009), gestionar riesgos consiste en:

1. **Identificar** los riesgos.
2. **Evaluarlos**.
3. **Priorizarlos**.
4. **Aplicar recursos** de forma coordinada y económica para **minimizar, monitorear y controlar** la probabilidad o el impacto de que ocurran.

## Los atacantes van a intentarlo

Uno de los riesgos principales es que **un atacante explote una vulnerabilidad y cause daño** a otros. No puedes impedir que lo intenten: si la gente empieza a usar tu software, **cuenta con que adversarios inteligentes intentarán atacarlo**.

Lo que sí puedes hacer:

- **Dificultar** que los ataques tengan éxito.
- **Reducir su impacto** cuando lo tengan.
- Tomar medidas durante **todo el desarrollo y el despliegue** para bajar los riesgos a un **nivel aceptable**.

Si el software es muy usado o soporta **sistemas críticos**, gestionar esos riesgos con cuidado es todavía más importante.

## Pensar en los riesgos desde el principio

> No esperes a que los riesgos ocurran para pensar en ellos: cuando ocurren, ya no son riesgos, **son problemas**.

Es **más fácil y más barato** atender un riesgo **antes** de que se convierta en problema. Diseñar pensando en el riesgo desde el inicio beneficia a:

| Beneficiado | Por qué |
| --- | --- |
| **El usuario** | Usa un software con menos vulnerabilidades |
| **Tu reputación profesional** | Entregas trabajo de calidad |
| **La confiabilidad del software** | Falla menos y se recupera mejor |
| **La confianza en tu organización** | Los clientes confían en lo que entrega |

## El proceso de gestión de riesgos

Los proyectos pequeños y de bajo impacto pueden gestionar riesgos de manera **informal**; los grandes y de alto impacto deben hacerlo con **más rigor**. A cualquier escala, el proceso tiene estas actividades (basadas en la [guía de gestión de riesgos del Departamento de Defensa de EE. UU.](http://acqnotes.com/wp-content/uploads/2017/07/DoD-Risk-Issue-and-Opportunity-Management-Guide-Jan-2017.pdf), 2017):

```
Planificación → Identificación → Análisis → Tratamiento → Monitoreo
                      ↑                                      │
                      └──────────────────────────────────────┘
```

### 1. Planificación

Definir **cómo** va a gestionar riesgos el proyecto.

### 2. Identificación

Pensar **qué podría salir mal**:

- Revisar **proyectos parecidos**: ¿qué riesgos o problemas tuvieron?
- **Escribir la lista** para poder compartirla.
- En este curso interesan los riesgos **de seguridad**.

#### La mentalidad de seguridad

¿Cómo se identifican los riesgos de seguridad si mucha gente ni siquiera los nota? Hace falta una **forma particular de pensar**.

Bruce Schneier lo [ilustra con una anécdota](https://www.schneier.com/blog/archives/2008/03/the_security_mi_1.html) (2008): una empresa vende granjas de hormigas para niños desde 1956. La caja no trae hormigas, sino una tarjeta para pedirlas por correo. Alguien se sorprende de que se puedan recibir hormigas por correo; Schneier señala lo verdaderamente interesante: **la empresa le enviará un tubo de hormigas vivas a cualquier dirección que le indiques**.

Según Schneier, los buenos profesionales de seguridad **ven el mundo de otra forma**: entran a una tienda y notan cómo se podría robar; usan una computadora y piensan en sus vulnerabilidades; votan y piensan cómo se podría votar dos veces.

**¿Se puede aprender esta mentalidad?** Al menos en parte, sí:

- **Checklists, guías y consejos** ayudan a notar los riesgos comunes, sobre todo si se basan en experiencias reales.
- Una **paranoia leve y sana**: no clínica, sino una conciencia constante de que los riesgos existen y de que **algunos usuarios sí quieren hacerte daño**.
- Recordar que ciertos usuarios **buscarán a propósito situaciones raras, improbables o inesperadas**, con la esperanza de conseguir privilegios que no les corresponden.

> Al escribir programas seguros, **la paranoia es una virtud**.

### 3. Análisis

Evaluar cada riesgo con dos atributos:

- **Probabilidad:** ¿qué tan probable es que ocurra?
- **Severidad:** ¿qué tan grave sería su impacto?

Un riesgo es **más crítico** cuanto mayor sea su probabilidad, su severidad o ambas.

| Probabilidad ↓ / Severidad → | Baja | Media | Alta |
| --- | --- | --- | --- |
| **Alta** | Media | Alta | **Crítica** |
| **Media** | Baja | Media | Alta |
| **Baja** | Baja | Baja | Media |

### 4. Tratamiento

Hay cuatro estrategias:

| Estrategia | Qué significa | Ejemplo |
| --- | --- | --- |
| **Aceptar (y monitorear)** | Se acepta el riesgo, pero se vigila y se comunica a los interesados, incluidos los usuarios. Razonable si la probabilidad o la severidad son bajas | Aceptar que una página informativa pública pueda caerse unos minutos |
| **Evitar** | Se elimina el riesgo con un cambio que quita su causa o su impacto | No recopilar ciertos datos, para que no se puedan filtrar; usar un lenguaje que impide ciertos tipos de vulnerabilidades |
| **Transferir** | Se pasa el riesgo a otro (comprar un seguro, o que otro componente asuma el riesgo y sus desarrolladores lo acepten) | En vez de construir tu propia identificación y autenticación, usar un proveedor de identidad existente (Entra ID, Auth0, Keycloak) |
| **Controlar** | Se reduce activamente la probabilidad o la severidad hasta un nivel aceptable | Ver abajo |

#### Controlar: la estrategia más práctica en seguridad

No hay una única forma de hacerlo: hay que **reducir continuamente** la probabilidad y la severidad durante todo el desarrollo y el despliegue, hasta que los riesgos sean aceptables. Por ejemplo:

- **Formar a los desarrolladores** en los errores de código comunes que causan vulnerabilidades.
- Usar **prácticas de diseño seguro**, lenguajes más seguros y **APIs probadas**.
- Aplicar **herramientas y revisiones entre pares** para detectar problemas temprano.
- **Endurecer** (*hardening*) el sistema para que un defecto tenga menos probabilidad de convertirse en vulnerabilidad (se ve más adelante en el curso).

| Control | En un proyecto Node.js |
| --- | --- |
| Herramientas | `npm audit`, ESLint con reglas de seguridad, escaneo de dependencias en el pipeline |
| Revisiones | Pull requests con revisión obligatoria |
| APIs probadas | Usar librerías mantenidas (por ejemplo, `helmet`, `bcrypt`) en vez de implementaciones propias |
| Diseño seguro | Validar la entrada en el servidor, denegar por defecto |

### 5. Monitoreo

Revisar **cómo cambian los riesgos con el tiempo**. El objetivo es **"quemar"** el riesgo (*burn down*): bajar de forma continua su probabilidad o su severidad hasta niveles aceptables.

> La gestión de riesgos no es complicada: es básicamente **sentido común**. Pero es fácil pasar por alto problemas potenciales mientras se resuelven los actuales. Pensar un poco de antemano elimina problemas antes de que existan.

## La seguridad es un proceso

En su ensayo [*The Process of Security*](https://www.schneier.com/essays/archives/2000/04/the_process_of_secur.html) (2000), Bruce Schneier resume la idea con una frase famosa: *"security is a process not a product"* (la seguridad es un proceso, no un producto).

Su argumento, en resumen:

- La **seguridad perfecta no existe**.
- Eso **no es necesariamente un problema**: la seguridad no tiene que ser perfecta, pero los riesgos **tienen que ser manejables**.

### Por qué tiene que adaptarse

El entorno del software **cambia constantemente**:

| Qué cambia | Ejemplo |
| --- | --- |
| La forma en que se usa el software | Una API interna empieza a exponerse a Internet |
| Se descubren vulnerabilidades nuevas | Sale un CVE en una librería que usas |
| Se actualizan plataformas, librerías y dependencias | Una versión de Node.js llega al final de su soporte |
| Cambian las leyes, las políticas y los objetivos del negocio | Entra en vigor una nueva regulación de datos |

Un software que era seguro hace uno o cinco años **puede no serlo hoy**.

> La seguridad no es *"fire and forget"* (lanzar y olvidarse): hay que **considerarla de forma continua**.

## Las checklists no son seguridad

No hay que confundir **checklists, guías y consejos** con la seguridad misma.

| Lo que sí son | Lo que no son |
| --- | --- |
| Útiles para **identificar riesgos** y formas razonables de tratarlos | **La meta**: son solo una ayuda para llegar a ella |
| Un ahorro de tiempo y problemas | Una garantía: puedes cumplirlas todas y tener un software muy inseguro |
| Una buena ayuda para que otros **evalúen** la seguridad de un software | Obligatorias siempre: puedes descartar algunas que no apliquen y tener un software muy seguro |
| Experiencia acumulada de otros, que sería un error ignorar | Un sustituto del criterio propio |

> **No hay sustituto para pensar.**

Los consejos de este curso (y las checklists de estas notas) recogen lecciones de otros desarrolladores, pero son solo una **ayuda**. Al desarrollar:

- Piensa **continuamente** en cómo podría un atacante explotar tu sistema.
- **Anticipa** los problemas mientras todavía son riesgos.
- **Mitígalos** antes de que se conviertan en problemas.

## Ideas clave

- **Riesgo = problema potencial**; cuando ocurre, ya es un problema.
- **El riesgo cero no es realista**: siempre habrá errores, ataques y supuestos que pueden fallar.
- Gestionar riesgos = **identificar, evaluar, priorizar y aplicar recursos** para reducir su probabilidad o su impacto.
- No puedes evitar que te ataquen, pero sí **dificultar el éxito del ataque y reducir su impacto**.
- Atender los riesgos **desde el diseño** es más fácil y más barato.
- Proceso: **planificar → identificar → analizar → tratar → monitorear**.
- Criticidad = **probabilidad × severidad**.
- Tratamiento: **aceptar, evitar, transferir o controlar**. En seguridad, lo más práctico suele ser **controlar**.
- **La seguridad es un proceso, no un producto**: no tiene que ser perfecta, pero los riesgos deben ser manejables y revisarse de forma continua.
- **Las checklists ayudan, pero no son seguridad**: no hay sustituto para pensar como un atacante.
