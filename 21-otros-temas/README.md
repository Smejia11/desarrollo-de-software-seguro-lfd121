# Otros temas

Este capítulo cubre lo que no se vio en otras partes: **divulgación de vulnerabilidades**, **casos de aseguramiento**, lo que pasa **después del desarrollo**, **IA y seguridad**, **métodos formales** y las **listas de vulnerabilidades principales**. Termina con las conclusiones del curso.

**Objetivos de aprendizaje:**
1. Gestionar bien la divulgación de vulnerabilidades.
2. Lo básico de los casos de aseguramiento.
3. Lo básico más allá del desarrollo: distribución, despliegue, operación y retirada.
4. Una introducción a los métodos formales.
5. Repasar las listas principales (OWASP Top 10 y CWE Top 25).

## Divulgación de vulnerabilidades

### Recibir reportes de vulnerabilidades

Aunque hagas todo bien, alguien puede encontrar una vulnerabilidad en tu software. Hay que **prepararse antes** de que ocurra.

#### Equipos de respuesta (PSIRT)

- En una organización con un producto grande, conviene tener un **PSIRT** (*Product Security Incident Response Team*): un equipo que atiende incidentes de seguridad **de ese producto**.
- Se coordina con el **CSIRT**, que se ocupa de la seguridad de la **infraestructura de toda la organización**.
- **FIRST** (*Forum of Incident Response and Security Teams*) ofrece marcos para crear y operar estos equipos.
- Gobiernos y grandes empresas pueden tener sus **propios requisitos** para gestionar reportes.

Guías útiles:
- **OWASP Vulnerability Disclosure Cheat Sheet** (corta, para investigadores y organizaciones).
- *The CERT Guide to Coordinated Vulnerability Disclosure*.
- Guía de FIRST para coordinación entre **varias partes**.
- La **guía de divulgación coordinada para proyectos OSS** de la OpenSSF. Si mantienes un proyecto OSS, **aplícala antes** de recibir el primer reporte.

#### Di públicamente cómo reportar

Tiene que ser **muy fácil de encontrar**; si no, la gente no reportará o se perderá tiempo valioso. Convenciones comunes:
1. Un correo tipo **security@ejemplo.com** o abuse@ejemplo.com.
2. Un archivo **SECURITY.md** en la raíz o en `docs/` del repositorio (GitHub lo destaca). Enlázalo desde el README.
3. En sitios web, un archivo **security.txt** en `/.well-known/security.txt` (ver securitytxt.org).
4. Reporte **privado** de vulnerabilidades en GitHub (*private vulnerability reporting*) u opciones similares en otras plataformas.

El reto: **los atacantes también quieren esos reportes**, para explotar la vulnerabilidad antes de que se corrija.
- El correo normalmente **no tiene cifrado de extremo a extremo** (OpenPGP y S/MIME se usan poco y son difíciles).
- Muchos sistemas seguros asumen que las partes **ya se conocen**, y en un reporte normalmente no es así.
- Los proyectos OSS trabajan **en abierto**: un issue normal lo ve todo el mundo.

Una solución imperfecta pero útil: correo con **STARTTLS** (cifrado en tránsito entre servidores; lo soportan Gmail y la mayoría de grandes proveedores). Entre los desarrolladores principales, que se conocen, también conviene usar comunicación cifrada.

#### Vigila las vulnerabilidades, también en dependencias

- Usa alertas (p. ej. Google Alerts) sobre tu software y una herramienta **SCA** para las dependencias.
- Si tus dependencias publican un **SBOM**, úsalo para detectar vulnerabilidades conocidas con más facilidad.

#### Programa de recompensas (*bug bounty*)

- Pagar a quien reporte defectos importantes puede ser **rentable**, pero **solo cuando ya has encontrado y corregido lo fácil**.
- Si no, es un **desperdicio enorme de dinero**. Como dice Katie Moussouris: *no todos los bugs son iguales*; muchos (como la mayoría de XSS) son fáciles de detectar y deberías encontrarlos tú.
- Define claramente el **alcance y las condiciones**: qué pagas, con un rango mínimo y máximo.

### Responder y corregir a tiempo

OWASP recomienda:
- **Responder** en un plazo razonable.
- **Comunicarse abiertamente** con los investigadores.
- **No amenazar con acciones legales** a los investigadores.

Hay que poder **clasificar (triage)** rápido: algunos reportes no aplican o no son vulnerabilidades, y muchas veces hay que hacer preguntas para entenderlos.

#### Corregir la vulnerabilidad

- Prepara **de antemano** un canal privado para discutir reportes en grupo reducido.
- Asegúrate de poder montar **rápido** un entorno de desarrollo y pruebas para **cualquier versión soportada** (buen control de versiones).
- Busca si el **mismo tipo de fallo** aparece en otras partes y corrígelo también. Si puedes, cambia algo para **evitar que se repita**.
- Si tu actualización rompe cosas, la gente **dejará de aceptar tus actualizaciones**. El parche debe ser **compatible hacia atrás** y de **alta calidad**: necesitas una buena batería de **pruebas automáticas** antes de publicar.

#### Limitar la divulgación: protocolo TLP

Para indicar **con quién** se puede compartir información sensible, FIRST creó el **Traffic Light Protocol (TLP)**. El color va en el asunto y en el cuerpo del correo, o en el encabezado y pie de cada página de un documento:

| Marca | Significado |
| --- | --- |
| **TLP:RED** | No divulgar; solo los participantes |
| **TLP:AMBER** | Divulgación limitada a las organizaciones de los participantes |
| **TLP:GREEN** | Divulgación limitada a la comunidad |
| **TLP:WHITE** (hoy **TLP:CLEAR**) | Sin límite |

#### Pedir un CVE y calcular el CVSS

- Una vez confirmada la vulnerabilidad, **solicita un CVE** (si nadie lo pidió ya) y calcula su gravedad con **CVSS**.
- Motivo: las organizaciones están **desbordadas de actualizaciones** y necesitan priorizar. Según un estudio del Ponemon Institute, el **60 %** de quienes sufrieron una brecha la sufrieron por una **vulnerabilidad conocida sin parchear**, y la automatización (que suele depender de tener un CVE) acelera la respuesta.
- CVSS es **muy usado pero muy criticado**; aun así es lo que hay.

#### Publicar la actualización y avisar al mundo

- Publica **avisos de seguridad** claros y un **changelog**.
- Indica las **soluciones temporales** (*workarounds*) si existen, sobre todo si muchos usuarios no pueden actualizar o si la vulnerabilidad ya es pública y el parche tardará.
- Haz que sea **fácil actualizar automáticamente**.
- **Da crédito y agradece** siempre a quien reportó (salvo que pida lo contrario). Muchos reportan **principalmente por el reconocimiento**, y si no lo reciben colaborarán menos.

### Enviar reportes a otros

Ahora es más probable que **tú** encuentres vulnerabilidades. OWASP recomienda a los investigadores:
- Asegurarse de que las pruebas son **legales y autorizadas**.
- **Respetar la privacidad** de los demás.
- Hacer un esfuerzo razonable por contactar al **equipo de seguridad**.
- Dar **detalles suficientes** para verificar y reproducir.
- **No exigir pago** fuera de un programa de recompensas establecido.

#### Modelos de divulgación

| Modelo | Cómo funciona |
| --- | --- |
| **Privada** | Se reporta en privado a la organización, que decide si publica (muchas vulnerabilidades nunca se hacen públicas) |
| **Total** (*full disclosure*) | Se publica todo en cuanto se descubre (a veces con exploit), a menudo antes de que exista parche. Se usa cuando la organización no responde |
| **Coordinada** (antes "responsable") | Reporte privado y publicación completa **cuando hay parche**, o tras un plazo acordado |
| **A atacantes** | Vender la vulnerabilidad a organizaciones ofensivas o a intermediarios. Muy **polémico** |

El curso asume **divulgación coordinada con un plazo limitado** (**embargo**). Los fabricantes suelen querer plazos largos; ejemplos de plazos:
- **linux-distros:** preferible menos de 7 días, hasta 14.
- **oCERT:** 14 días estándar (7 si es trivial, 30 si es crítico o complejo).
- **CERT/CC:** 45 días.
- **Google Project Zero:** 90 días.

```mermaid
flowchart LR
    A[Reporte privado<br/>SECURITY.md / reporte privado GitHub] --> B[Triage<br/>¿es real?]
    B -->|no| X[Responder y cerrar]
    B -->|sí| C[Corregir en privado<br/>+ buscar fallos similares]
    C --> D[CVE + CVSS]
    D --> E[Publicar versión y aviso<br/>GitHub Security Advisory]
    E --> F[Dar crédito al investigador]
```

## Casos de aseguramiento

No basta con hacer **una** cosa para que un sistema sea seguro: hay que hacer muchas, y seguirles la pista se vuelve abrumador en sistemas grandes o con exigencias altas.

Un **caso de aseguramiento** (*assurance case*), según ISO/IEC 15026-2, incluye:
- **Afirmaciones:** lo que quieres demostrar (p. ej. "el sistema es adecuadamente seguro").
- **Argumentos:** razonamiento **sistemático** que justifica la afirmación.
- **Evidencias y supuestos:** las pruebas y supuestos **explícitos** que sostienen el argumento.

La clave es que sea **sistemático**: partes de la afirmación principal y la vas **descomponiendo** hasta mostrar que se cumple, como un abogado ante un **jurado escéptico**. No tiene un formato obligatorio, pero suele ser un documento con **diagramas** (para ver la estructura) y **texto** (para los detalles).

Ejemplo (patrón de David A. Wheeler, 2018): "el sistema es adecuadamente seguro frente a las amenazas identificadas" se divide en requisitos, ciclo de vida, entorno de certificación y otros. El ciclo de vida, a su vez, en:
- **Diseño:** se siguieron los principios de **Saltzer y Schroeder**.
- **Implementación:** se contrarrestan las vulnerabilidades de una lista reconocida (**OWASP Top 10 / CWE Top 25**).
- **Verificación:** se usan varias herramientas para detectar vulnerabilidades antes de publicar.

```mermaid
flowchart TD
    C["Afirmación: el sistema es<br/>adecuadamente seguro"] --> R[Requisitos de seguridad<br/>identificados y cumplidos]
    C --> L[Ciclo de vida seguro]
    C --> E[Entorno y operación]
    L --> D[Diseño: principios<br/>Saltzer y Schroeder]
    L --> I[Implementación: OWASP Top 10<br/>y CWE Top 25 contrarrestados]
    L --> V[Verificación: SAST, SCA,<br/>pruebas, fuzzing]
```

- ¿Cuándo terminar? Cuando las **partes interesadas** estén de acuerdo en que es suficiente (si piden más, que digan qué y si lo van a pagar).
- Ventaja: si alguien pregunta "¿es seguro este software?", puede **revisar el caso de aseguramiento**. Solo tenerlo ya da confianza, porque muestra que alguien lo pensó. El proyecto de la **insignia OpenSSF Best Practices** publica el suyo como ejemplo.

## Endurecer los entornos de desarrollo, compilación, verificación (CI/CD) y distribución

Cada vez más ataques ocurren **durante el desarrollo, la compilación, la verificación o la distribución**. Estos entornos incluyen todo: los equipos de los desarrolladores, el control de versiones, el CI/CD, los repositorios de paquetes…

Hay que protegerlos de accesos no autorizados y de la **inserción de código malicioso**. Asume que los atacantes intentan subvertir cualquier sistema de desarrollo, sobre todo los **compartidos**.

**Mínimo privilegio:**
- Limita **quién** controla estos entornos y **cuánto**. Quita los permisos a quien deja el proyecto (aunque no ataque, alguien podría robar sus credenciales).
- Limita los permisos de los propios entornos: p. ej. que el token del CI/CD solo pueda hacer lo necesario.
- Usa **MFA**, idealmente **llaves de hardware** (difíciles de subvertir).
- Desarrolla en un **entorno aislado** (máquina virtual o contenedor), sobre todo si usas **agentes de IA**. Que no se pueda escapar fácilmente (nada de `--privileged` ni acceso al socket de Docker del host).
- En equipos locales: **disco cifrado**, **firewall** activo y **no trabajar como administrador** a diario.
- Usa **protección de ramas** (p. ej. en `main`): exigir revisión humana y que pasen los controles automáticos antes de fusionar.
- Configura los servicios (muchas veces en la nube) con la **máxima seguridad** que ofrezcan.

**Compilación:**
- Totalmente **automatizada** (scripts), para que sea predecible.
- Que genere **procedencia** (*provenance*): qué componentes se incluyeron y con qué se compiló. Cuidado de no dejar **secretos en los logs**.
- **Cachea** las entradas de la compilación: depender siempre de Internet puede causar caídas o limitaciones.
- Usa **runners efímeros** (contenedores o VMs de un solo uso, que se destruyen después): si un build se compromete, el atacante no se queda para el siguiente. Los runners deben tener los **permisos mínimos**.
- Escanea la **infraestructura como código** (Dockerfiles, YAML de GitHub Actions, Terraform/OpenTofu) en busca de malas configuraciones y vulnerabilidades (**escaneo IaC**).
- Aplica a las herramientas del pipeline las mismas buenas prácticas para **elegir y descargar** software reutilizado.
- **SLSA** ("salsa", *Supply-chain Levels for Software Artifacts*), de la OpenSSF: marco de controles para evitar manipulaciones y mejorar la integridad. Otra referencia: *Software Supply Chain Best Practices v2* de la CNCF.
- **Compilaciones reproducibles verificadas:** con el mismo código, entorno e instrucciones, **cualquiera** puede obtener una copia **idéntica bit a bit**. Es una gran defensa contra un build subvertido. Problemas típicos: **fechas** (usa `SOURCE_DATE_EPOCH`) y **orden arbitrario** (ordena los resultados). Primer paso: que dos builds en la misma máquina den lo mismo (*build repetible*). Ver reproducible-builds.org.
- **Actualiza las herramientas**: las nuevas versiones traen defensas nuevas.
- El pipeline debe incluir **linters, SAST, fuzzers, escáneres web, escáneres de secretos**… Recuerda que dan falsos positivos y no lo detectan todo.
- Haz **evaluaciones de vulnerabilidades periódicas** de estos entornos (configuración, software en ejecución…). La IA también puede ayudar.

> **Historia: SolarWinds Orion (2020).** Un atacante modificó el **sistema de compilación** de Orion para que las versiones compiladas incluyeran código malicioso, que luego se **firmó con el certificado legítimo** de SolarWinds. Fue tan grave que la agencia CISA de EE. UU. emitió una directiva de emergencia. Muchas defensas no sirvieron: **revisar el código** no lo detectó (el cambio lo metía el build, los desarrolladores nunca lo vieron) y **verificar la firma** tampoco (estaba firmado legítimamente). Las compilaciones reproducibles verificadas sí lo habrían detectado.

> Endurecer el pipeline de CI/CD forma parte de **A08:2021 (Software and Data Integrity Failures)**.

*(Así lo apliqué en [express-validator-regex-timeout-sm](https://github.com/Smejia11/express-validator-regex-timeout-sm): Actions fijadas por SHA, tokens con permisos mínimos, entorno `npm` con aprobación manual, publicación con provenance, CodeQL, Scorecard y dependency review.)*

## Formación continua del equipo

La seguridad depende de las **personas**. Todos (desarrolladores, testers, mantenedores) necesitan formación **continua**, no solo al entrar: las amenazas y defensas cambian.

**Una sola organización:**
- Exigir una **formación base** (como este curso) **antes de dar permiso de escritura** al repositorio.
- Incluirla en las **evaluaciones de desempeño** y en un plan de progresión.
- Dar **tiempo dedicado**: formarse es trabajo, no algo para el tiempo libre.
- Tener **"campeones de seguridad"**: personas con interés que reciben formación avanzada y ayudan al resto.

**Varias organizaciones (típico en OSS):** no se puede obligar, pero sí incentivar:
- Indicar en **CONTRIBUTING.md** o **GOVERNANCE.md** qué conocimientos de seguridad se esperan.
- Recomendar recursos **gratuitos** (como los cursos de la OpenSSF).
- **Reconocer** los certificados obtenidos.
- Fijar como objetivo la **insignia OpenSSF**, el *baseline* o **SLSA**.
- Usar la **revisión de código** como formación: explicar **por qué** algo es vulnerable y enlazar recursos.
- Programas de **mentoría**.

## Registrar los cambios

Cada cambio puede afectar a la seguridad. Regístralos para que personas y sistemas de IA puedan revisar su impacto:
- El mecanismo principal es el **control de versiones** (git), con **mensajes de commit descriptivos** sobre el **qué** y el **porqué**. Si hay consideraciones de seguridad importantes, menciónalas.
- Los análisis más detallados van mejor en un documento aparte (p. ej. el **caso de aseguramiento**).
- Los cambios que afectan a los **usuarios** (incluidos los de seguridad) van en el **CHANGELOG**.
- Todos los cambios deben pasar por el **CI/CD** antes de distribuirse.

## Distribución, despliegue, operación y retirada

El curso se centra en **desarrollar**, pero lo que pasa después también importa. Muchos proyectos aplican **DevOps / DevSecOps**, que mezcla estos procesos con el desarrollo.

**Al distribuir:**
- Que el software (y su configuración) pase **toda la verificación automática** antes de distribuirse, incluida la validación del **sistema completo**.
- **Automatiza** la distribución (y que llame a la verificación).
- Usa **HTTPS**.
- **Firma** lo que distribuyes con una clave privada que **no esté en el servidor de distribución**, idealmente una que **nunca** esté conectada a Internet.
- Si es una aplicación, que se **actualice por defecto** (permitiendo desactivarlo). Distribuye las actualizaciones **por etapas** (primero a pocos, verifica, luego a más). Usa mecanismos de actualización existentes y acepta solo actualizaciones **firmadas**.
- Consulta **SLSA** (slsa.dev).

**Al desplegar (incluidas actualizaciones):**
- Configura el entorno de producción **seguro** y actualizado: mínimo privilegio y máxima seguridad.
- Cuidado con lo que OWASP señala: **configuraciones inseguras por defecto**, incompletas o improvisadas, **almacenamiento en la nube abierto**, **cabeceras HTTP mal configuradas** y **mensajes de error verbosos** con información sensible.
- **Endurece** el entorno: activa las defensas y **elimina componentes que no uses** (SO, base de datos, contenedores…).
- Activa **actualizaciones automáticas** donde sea razonable.
- **No des acceso directo a la base de datos** salvo que sea necesario y esté verificado.
- Limita los permisos de los datos: muchos *buckets* S3 con datos privados han quedado **públicos**.
- Activa el **cifrado de disco y/o de base de datos** cuando tenga sentido.
- Monitoriza componentes con vulnerabilidades conocidas.
- Activa los **logs** y envíalos a un lugar **central y protegido**, con detección automática de problemas.

**Al operar:**
- Actualiza los componentes a tiempo (**gestión de parches y vulnerabilidades**).
- Revisa avisos y logs con regularidad y **responde a tiempo** a los incidentes.
- Tras resolver un incidente, haz **análisis de causa raíz** para que no se repita.
- Haz **copias de seguridad**, guárdalas de forma segura (a los atacantes les encantan), **prueba que puedes restaurarlas** y ten copias **offline ("en frío")** contra el **ransomware**.
- Procesa los reportes de vulnerabilidades a tiempo y **da crédito** a quien reportó.

**Al retirar:**
- **Destruye por completo** los datos que deban destruirse. Borrar un archivo normalmente **no borra** su contenido del disco.
- Opciones: **crypto-shredding** (destruir de forma irreversible las claves de cifrado), sobrescribir varias veces con datos aleatorios o destruir físicamente el dispositivo.

**Siempre, de forma proactiva:**
- **Caza de amenazas** (*threat hunting*): buscar comportamientos raros que indiquen actividad maliciosa que pasó las defensas. Los desarrolladores pueden ayudar imaginando cómo se escondería un atacante.
- **Mejora continua**: llevar lo aprendido de auditorías, bugs y "casi incidentes" a los requisitos, el diseño, el código y las pruebas.
- Estar al día de las **tendencias**, como el uso creciente de **IA por parte de los atacantes**.

> **Historia: CrowdStrike (19 de julio de 2024).** Una actualización defectuosa de Falcon Sensor bloqueó unos **8,5 millones** de equipos Windows, que no podían reiniciar bien. Se cancelaron más de **5.000 vuelos** y cayeron servicios públicos (incluidos de emergencia); los daños se estiman en al menos **10.000 millones de dólares**. El software se había probado y las plantillas se habían validado, pero el **validador tenía un bug**, **no hubo una prueba de extremo a extremo** de la actualización completa y **no se distribuyó por etapas**: llegó a todos a la vez.

> La **mala configuración de seguridad** es **A05:2021**. Proteger las actualizaciones automáticas forma parte de **A08:2021**.

## Inteligencia artificial, aprendizaje automático y seguridad

La **IA** es inteligencia demostrada por máquinas. El **aprendizaje automático (ML)** son métodos que "aprenden" de datos para mejorar en una tarea; incluye los **LLM**. Gran parte del trabajo de seguridad en IA hoy se centra en ML y LLM.

### Usar IA para escribir código

- **No confíes ciegamente** en la IA para escribir código: interactúa con la herramienta, reformula las preguntas y **revisa con cuidado** los resultados.
- El código generado por IA **suele tener vulnerabilidades**: se entrenó con código vulnerable y **no entiende el contexto de uso**.
  - Un estudio (Perry, 2022): quienes usaban un asistente de IA escribieron código **significativamente menos seguro**, pero **creían más** que era seguro.
  - Otro (Fu, 2023): el **35,8 %** de los fragmentos generados tenía vulnerabilidades.
- Los LLM **inventan nombres de paquetes** que no existen. Los atacantes registran esos nombres con código malicioso: **slopsquatting**.
- Curso complementario recomendado: **LFEL1012** (*Secure AI/ML-Driven Software Development*).

### Construir sistemas que usan ML

Un sistema de ML tiene **entrenamiento**, **pruebas** e **inferencia** (cuando lo usan los usuarios). Muchos proyectos asumen un entorno cerrado y confiable, y eso **no suele ser realista**. El **ML adversarial** busca proteger todo ese pipeline.

| Ataque | Resumen | Qué se pierde |
| --- | --- | --- |
| **Evasión** ("haz o infiere lo incorrecto") | Entrada modificada mínimamente (**entrada adversarial**) para que se clasifique mal. Ej.: marcas sutiles en la carretera que hacen girar a un coche autónomo | Integridad / disponibilidad |
| **Envenenamiento** ("aprende lo incorrecto") | Manipular los **datos de entrenamiento** para bajar el rendimiento, provocar errores o meter **puertas traseras** (incluso contaminando datos públicos) | Integridad / disponibilidad |
| **Pérdida de confidencialidad** ("revela lo incorrecto") | Usar las respuestas del modelo para descubrir información oculta. Subtipos: **extracción** (robar parámetros o estructura del modelo), **inferencia de pertenencia** (saber si un dato estaba en el entrenamiento) e **inversión** (reconstruir datos de entrenamiento, incluso privados) | Confidencialidad |

Contra la evasión, muchas defensas **parecen** funcionar pero fallan ante atacantes decididos:
- **Entrenamiento adversarial** (entrenar con entradas adversariales): mejora la robustez, pero el atacante puede repetir el proceso más veces que el defensor.
- **Etiquetado nulo** (enseñar a marcar entradas como sospechosas): débil ante adversarios decididos (Carlini y Wagner, 2017).

Herramienta posible: **Adversarial Robustness Toolbox (ART)**. Pero es un área de investigación activa: antes de usar una defensa, comprueba si es **suficiente** para tu caso. Puede que **ninguna** lo sea con la confianza que necesitas.

## Métodos formales

Si es **extremadamente crítico** que el software cumpla ciertos criterios, existen los **métodos formales**: técnicas y herramientas **matemáticamente rigurosas** para especificar, diseñar y verificar software y hardware.

- **Ventajas:** eliminan muchas **ambigüedades** y permiten **demostrar** que algo es cierto o falso, dados ciertos supuestos.
- **Desventajas:** hoy suelen requerir **más esfuerzo** y **conocimientos especializados** (matemáticas, herramientas).

Ejemplos reales:
- **AWS** usa **TLA+** para analizar servicios como **S3** y **DynamoDB**.
- El núcleo **seL4** (OSS) está **demostrado correcto**.
- La implementación de TLS **s2n** de Amazon tiene partes verificadas formalmente (incluido HMAC).
- Muchos protocolos criptográficos se analizan con **model checkers**.

> Los métodos formales **siempre parten de supuestos**. Si los supuestos son falsos, las conclusiones pueden no valer (p. ej. "es correcto **si la CPU funciona bien**").

### Niveles

- **Nivel 0:** se crea una **especificación formal** y el programa se desarrolla informalmente a partir de ella (*formal methods lite*).
- **Nivel 1:** nivel 0 + **demostrar algunas propiedades** o refinar formalmente la especificación hacia el programa.
- **Nivel 2:** **demostrar todo** el programa, verificado mecánicamente. Lo más fuerte y lo más costoso.

Normalmente se aplican solo a los **componentes o propiedades más importantes**.

### Algo de matemáticas

**Conectivas lógicas** (V = verdadero, F = falso):

| x | y | x ∧ y (y) | x ∨ y (o) | ¬x (no) | x → y (implica) | x ↔ y (si y solo si) |
| :-: | :-: | :-: | :-: | :-: | :-: | :-: |
| F | F | F | F | V | V | V |
| F | V | F | V | V | V | F |
| V | F | F | V | F | **F** | F |
| V | V | V | V | F | V | V |

- `x → y` equivale a `(¬x) ∨ y`: solo es falso si x es verdadero y y es falso.
- **Conjuntos:** `A ∈ B` (A es elemento de B); `A ⊂ B` (todo elemento de A está en B). Con S = {4, 5, 6}: `4 ∈ S` es verdadero y `{4, 6} ⊂ S` también.
- **Cuantificadores:** `∀X expr` ("para todo X", verdadero si expr se cumple para todos); `∃X expr` ("existe X", verdadero si se cumple para al menos uno). Ej.: `∀X (válido(X) → bien_formado(X))`.
- **Ojo:** las matemáticas **modelan** el mundo real, no son el mundo real. Es fácil escribir algo que no es lo que querías decir (p. ej. el "o" del lenguaje natural suele ser exclusivo y el lógico no).

### Herramientas

- Para **especificar** requisitos: hasta un procesador de texto sirve; **Alloy** está pensado para ello.
- Para **verificar**:
  - **Demostradores de teoremas:** automáticos (E, SPASS) o interactivos (**Coq**, **Isabelle**), más potentes pero más difíciles.
  - **Solvers SAT/SMT:** buscan valores de variables que hagan verdaderas todas las ecuaciones (SAT solo booleanas; SMT añade teorías como aritmética, p. ej. **Z3**).
  - **Model checkers:** comprueban un modelo de forma **exhaustiva** (p. ej. **Spin** con ProMeLa).
  - **Interpretación abstracta / ejecución simbólica:** "ejecutan" el programa con simplificaciones o con símbolos.
- Ecosistemas que combinan herramientas: **Why3/Frama-C**, **TLA+** (muy útil para sistemas concurrentes y distribuidos).

Hoy se usan solo en casos especiales, pero pueden crecer. El objetivo es **saber que existen**: no puedes plantearte un enfoque que no conoces.

## Listas de vulnerabilidades principales

Dos listas muy usadas: el **OWASP Top 10** (riesgos de **aplicaciones web**) y el **CWE Top 25** (errores de software más peligrosos en general). Por su distinto alcance difieren: p. ej. los **desbordamientos de búfer** están en el CWE Top 25 pero **no** en el OWASP Top 10, porque son comunes en sistemas embebidos en C/C++ pero raros en aplicaciones web.

### OWASP Top 10 (2021)

1. **A01** Control de acceso roto (*Broken Access Control*)
2. **A02** Fallos criptográficos
3. **A03** Inyección
4. **A04** Diseño inseguro
5. **A05** Configuración de seguridad incorrecta
6. **A06** Componentes vulnerables y desactualizados
7. **A07** Fallos de identificación y autenticación
8. **A08** Fallos de integridad de software y datos
9. **A09** Fallos de registro y monitorización de seguridad
10. **A10** Falsificación de peticiones del lado del servidor (**SSRF**)

El curso cubre **todo** el OWASP Top 10 (ediciones 2017 y 2021), con referencias cruzadas.

### CWE Top 25 (2021)

Basado en datos reales: CVE publicados en la **NVD** y sus puntuaciones **CVSS**. Algunos CWE están en distintos niveles de jerarquía (p. ej. CWE-119 incluye a CWE-125 y CWE-787), pero sigue siendo una lista muy útil.

| # | Debilidad | # | Debilidad |
| --- | --- | --- | --- |
| 1 | Escritura fuera de límites (CWE-787) | 14 | Autenticación incorrecta (CWE-287) |
| 2 | **XSS** (CWE-79) | 15 | Desreferencia de puntero NULL (CWE-476) |
| 3 | Lectura fuera de límites (CWE-125) | 16 | **Credenciales en el código** (CWE-798) |
| 4 | **Validación de entrada incorrecta** (CWE-20) | 17 | Operaciones fuera de los límites de un búfer (CWE-119) |
| 5 | **Inyección de comandos del SO** (CWE-78) | 18 | **Falta de autorización** (CWE-862) |
| 6 | **Inyección SQL** (CWE-89) | 19 | Permisos por defecto incorrectos (CWE-276) |
| 7 | Uso después de liberar (CWE-416) | 20 | **Exposición de información sensible** (CWE-200) |
| 8 | **Path traversal** (CWE-22) | 21 | Credenciales insuficientemente protegidas (CWE-522) |
| 9 | **CSRF** (CWE-352) | 22 | Permisos incorrectos en recursos críticos (CWE-732) |
| 10 | Subida de archivos de tipo peligroso (CWE-434) | 23 | **XXE** (CWE-611) |
| 11 | Falta de autenticación en función crítica (CWE-306) | 24 | **SSRF** (CWE-918) |
| 12 | Desbordamiento de enteros (CWE-190) | 25 | Inyección de comandos (CWE-77) |
| 13 | **Deserialización de datos no confiables** (CWE-502) | | |

## Conclusiones del curso

El objetivo del curso es ayudarte a **desarrollar software seguro**. Al desarrollar:
- **Piensa en los requisitos de seguridad**: qué debe hacer el software… y qué **NO** debe hacer.
- **Diseña pensando en la seguridad**: aplica siempre principios como **mínimo privilegio** y **no eludibilidad**.
- **Implementa de forma segura**: contrarresta los errores comunes. No basta para tener un sistema seguro, pero es un gran paso, y conocerlos te ayuda a ver otros.
- **Verifica**: usa herramientas para detectar problemas **antes de publicar**; actívalas pronto y ponlas en el **CI**.
- **Despliega y gestiona** a tiempo los reportes de vulnerabilidades.

> En la vida real, **la seguridad es un proceso, un viaje**, no un destino.

## Ideas clave

- Prepárate antes del primer reporte: SECURITY.md, security.txt o reporte privado en GitHub, fácil de encontrar y con un canal cifrado. Responde rápido, no amenaces legalmente y da crédito.
- Corrige con calidad y compatibilidad, busca fallos similares, pide CVE y calcula CVSS, publica aviso y changelog. TLP marca con quién compartir (RED, AMBER, GREEN, WHITE/CLEAR).
- Al reportar a otros: divulgación coordinada con plazo (7 a 90 días según la organización), legal y autorizada, con detalles para reproducir.
- Bug bounty solo después de arreglar lo fácil.
- Caso de aseguramiento: afirmaciones → argumentos → evidencias y supuestos, de forma sistemática.
- Endurece el entorno de desarrollo y CI/CD: mínimo privilegio, MFA con llaves, protección de ramas, builds automatizados con provenance, runners efímeros, escaneo IaC, SLSA, builds reproducibles (SolarWinds). A08:2021.
- Formación continua, commits descriptivos y CHANGELOG.
- Distribuye firmado, por HTTPS y por etapas (CrowdStrike). Despliega endurecido, opera con parches, logs, backups probados y offline. Retira destruyendo datos (crypto-shredding).
- IA: no confíes ciegamente en el código generado (vulnerabilidades, slopsquatting). Sistemas de ML: evasión, envenenamiento y fugas (extracción, inferencia, inversión); muchas defensas no aguantan atacantes decididos.
- Métodos formales: demostraciones matemáticas (niveles 0, 1 y 2; TLA+, seL4, Coq, Z3), siempre con supuestos.
- OWASP Top 10 (web) y CWE Top 25 (general): el curso los cubre todos.
- La seguridad es un proceso, no un destino.
