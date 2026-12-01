# 12 · Reutilizar software de forma segura

> Presenta: **Christopher Robinson (CRob)**, presidente del Consejo Asesor Técnico (TAC) de la OpenSSF y enlace del grupo de trabajo de Buenas Prácticas para Desarrolladores.

Hoy casi nunca se desarrolla todo desde cero: se **reutiliza mucho software**. De hecho, en promedio, **la mayor parte de un producto de software es software reutilizado**.

Este capítulo explica cómo reutilizar software pensando en la seguridad: **elegirlo, descargarlo, instalarlo y actualizarlo**. Reutilizar software más seguro, en general, da resultados más seguros.

> En un proyecto Node.js típico, tu código es una parte pequeña: la mayoría está en `node_modules`. Lo que entra ahí también forma parte de tu superficie de ataque.

## Objetivos del capítulo

Al terminar, deberías poder explicar:

1. El **impacto vital** que tiene el software externo en la seguridad.
2. Cómo tener en cuenta la seguridad al **elegir** software.
3. Cómo tener en cuenta la seguridad al **descargar e instalar** software.
4. La importancia de **actualizar** el software reutilizado.
5. La importancia de **evitar o reemplazar interfaces obsoletas**.

## El software que reutilizas

Al desarrollar reutilizas mucho software ajeno: **sistema operativo, runtime de contenedores, frameworks, librerías, extensiones, plugins, temas**… y también **herramientas de desarrollo** hechas por otros. Ese software, y **cómo lo obtienes**, influye mucho en la seguridad del resultado.

> El curso ilustra esto con la viñeta *Dependency* de xkcd: toda la infraestructura digital moderna apoyada sobre un pequeño proyecto mantenido por una sola persona.

- Hay quien considera la elección de software reutilizado parte del **diseño** (porque cambia cómo se divide el problema); otros lo tratan como una categoría propia: la **cadena de suministro** (*supply chain*).
- Se llame como se llame, **es importante**: hoy los sistemas son, en su mayoría, software reutilizado.
- Comprar software caro para una organización suele implicar procesos centrados en el dinero; eso queda **fuera del curso**, que se centra en los aspectos de **seguridad**.

## Evalúa las extensiones, no solo el núcleo

Muchos sistemas permiten instalar **extensiones** desarrolladas y mantenidas aparte del programa principal, a menudo por otras personas. **Hay que evaluarlas por separado**: el núcleo puede ser bastante seguro, pero eso no significa que lo sean sus extensiones. Muchas veces **el mayor riesgo está en las extensiones**.

Pueden llamarse extensiones, plugins, complementos (*add-ons*), temas, componentes o paquetes. **Se llamen como se llamen, evalúalas también.**

### El caso de WordPress (PatchStack, 2021)

| Dato | Valor |
| --- | --- |
| Sitios web que usaban WordPress | **43,2 %** de la web |
| Vulnerabilidades originadas en el **núcleo** de WordPress | Solo **0,58 %** |
| Vulnerabilidades en **plugins y temas** | Todas las demás |
| Plugins con vulnerabilidades críticas que **nunca recibieron parche** | **29 %** |
| Componentes (plugins y temas) instalados en un sitio WordPress promedio | **18** |

Fuente: [*State Of WordPress Security In 2021*, PatchStack](https://patchstack.com/whitepaper/the-state-of-wordpress-security-in-2021/).

> En el mundo Node.js pasa lo mismo: Express es un núcleo pequeño y bien revisado, pero cada middleware y paquete de npm que agregas es una "extensión" que hay que evaluar por separado. Lo mismo aplica a las extensiones de VS Code o los plugins de tu pipeline de CI.

## Software de código abierto (OSS)

En la mayoría de los casos, **la mayor parte del código de una aplicación es software reutilizado con licencia de código abierto** (*open source software*, OSS).

| Concepto | Qué dice |
| --- | --- |
| **Definición de software libre** ([GNU](https://www.gnu.org/philosophy/free-sw.en.html)) | Da a los usuarios la libertad de **ejecutar, copiar, distribuir, estudiar, cambiar y mejorar** el software |
| **Definición de código abierto (OSD)** ([OSI](https://opensource.org/osd)) | Definición más detallada y muy usada, de la *Open Source Initiative*, que además mantiene la lista de **licencias aprobadas por la OSI** |

El OSS se puede **revisar y desarrollar en colaboración** en todo el mundo.

**¿Cuánto OSS hay en una aplicación?** Según estudios de 2024, en promedio:

| Fuente | Porcentaje de OSS en una aplicación |
| --- | --- |
| [Black Duck, 2024](https://www.blackduck.com/resources/analyst-reports/open-source-security-risk-analysis.html) | **77 %** |
| [Sonatype, 2024](https://www.sonatype.com/state-of-the-software-supply-chain/introduction) | **90 %** |

Como es tan común, el curso se centra en **cómo evaluar el software de código abierto antes de reutilizarlo**. Muchos de esos consejos sirven también para el software de código cerrado.

## Cómo evaluar software de código abierto antes de usarlo

La **OpenSSF** publicó una [*Concise Guide for Evaluating Open Source Software*](https://best.openssf.org/Concise-Guide-for-Evaluating-Open-Source-Software). Su recomendación: antes de usar una dependencia o herramienta de código abierto, **identifica candidatos y evalúa los principales** según tus necesidades, en cuanto a **seguridad y sostenibilidad**.

```mermaid
flowchart TD
    A[Necesito una funcionalidad] --> B{¿Puedo hacerlo con lo<br/>que ya tengo?}
    B -->|Sí| Z[No agregues la dependencia]
    B -->|No| C[Busca candidatos]
    C --> D{¿Es el paquete auténtico?<br/>nombre, repositorio, popularidad}
    D -->|Dudoso| X[Descártalo:<br/>posible typosquatting]
    D -->|Sí| E{¿Está mantenido?<br/>actividad y releases en 12 meses}
    E -->|No| X2[Busca otra opción]
    E -->|Sí| F{¿Buenas prácticas de seguridad?<br/>Scorecard, vulnerabilidades,<br/>política de seguridad}
    F -->|No| X2
    F -->|Sí| G[Pruébalo en un entorno aislado<br/>y revisa sus dependencias y scripts]
    G --> H[Úsalo, fija la versión<br/>y vigílalo con el tiempo]
```

### Checklist de evaluación

#### 1. Evaluación inicial

- [ ] **¿Es necesaria?** ¿Se puede evitar usando componentes que ya tienes? Cada dependencia nueva **amplía la superficie de ataque**: si ella o sus dependencias transitivas se comprometen, tu sistema también.
- [ ] **¿Es auténtica?** Que sea la versión original de la fuente autorizada, no un fork personal ni uno controlado por un atacante. Revisa el nombre y el enlace desde la web del proyecto, la relación de fork en GitHub o GitLab, si está asociado a una fundación, su fecha de creación y su popularidad. Esto contrarresta el **typosquatting**: un nombre "casi correcto" creado por un atacante.

#### 2. Mantenimiento y sostenibilidad

El software sin mantenimiento es un riesgo: casi todo necesita mantenimiento continuo, y si no lo tiene, probablemente es inseguro.

- [ ] **Actividad**: commits significativos en los **últimos 12 meses**.
- [ ] **Comunicación**: releases o anuncios recientes de los mantenedores.
- [ ] **Diversidad de mantenedores**: más de uno, idealmente de **organizaciones distintas**, para evitar un único punto de fallo (aunque muchos proyectos muy usados tienen un solo mantenedor).
- [ ] **Release reciente**: la última versión salió en los **últimos 12 meses**.
- [ ] **Estabilidad de la versión**: desconfía si empieza por `0`, o incluye `alpha` o `beta`.

#### 3. Prácticas de seguridad

- [ ] **Badge de buenas prácticas** de la [OpenSSF](https://www.bestpractices.dev/), o en camino de obtenerlo.
- [ ] **Dependencias** relativamente al día.
- [ ] **Seguridad del repositorio**: usan las funciones de seguridad de la plataforma (por ejemplo, **protección de ramas** en GitHub o GitLab).
- [ ] **Auditorías de seguridad**: si existen, que las vulnerabilidades encontradas estén corregidas (son poco comunes; ver las [revisiones de seguridad de la OpenSSF](https://github.com/ossf/security-reviews)).
- [ ] **Desarrollo seguro**: aplican buenas prácticas (por ejemplo, la *Concise Guide for Developing More Secure Software* o el *OpenSSF Open Source Security Baseline*).
- [ ] **Documentación de seguridad**: explican **por qué** es seguro (un *assurance case*).
- [ ] **Respuesta a fallos**: corrigen los bugs de seguridad a tiempo, publican parches para versiones anteriores y tienen versión **LTS**.
- [ ] **Puntuaciones**: revisa [deps.dev](https://deps.dev), incluido su puntaje de **OpenSSF Scorecard** y las vulnerabilidades conocidas.
- [ ] **Pruebas**: tests automáticos en su CI y buena cobertura.
- [ ] **Vulnerabilidades**: la versión actual **no tiene vulnerabilidades conocidas importantes**, sobre todo antiguas. Las organizaciones pueden aplicar la especificación **OpenChain Security Assurance 1.1** para revisarlo de forma sistemática al incorporar software y cuando salgan nuevas vulnerabilidades.
- [ ] Opcional: metodologías formales como *Principles for Software Assurance Assessment* (SAFECode, 2019).

#### 4. Usabilidad y seguridad

- [ ] **Interfaz fácil de usar de forma segura**: por ejemplo, si maneja un lenguaje de consultas, ¿soporta **consultas parametrizadas**?
- [ ] **Interfaz estable**, o con una política clara para los cambios incompatibles. Una API inestable hace muy difícil actualizar (por ejemplo, para corregir una vulnerabilidad).
- [ ] **Valores por defecto seguros**: la configuración por defecto y los "ejemplos simples" son seguros (por ejemplo, cifrado activado por defecto). **Si no lo son, evítalo.**
- [ ] **Guía de uso seguro** disponible.
- [ ] **Cómo reportar vulnerabilidades**: hay instrucciones (por ejemplo, un `SECURITY.md`; ver [nota 10](../10-vulnerabilidades/README.md)).

#### 5. Adopción y licencias

Las licencias no son seguridad en sí, pero influyen mucho: los proyectos **sin licencia clara suelen fallar también en otras buenas prácticas**.

- [ ] **Licencia clara**: cada componente tiene licencia, es una licencia **OSI** muy usada si es OSS, y es compatible con tu uso.
- [ ] **Nombre**: ¿hay un nombre parecido mucho más popular? Podría ser **typosquatting**.
- [ ] **Adopción**: un software muy usado tiene más información sobre cómo usarlo de forma segura y más gente pendiente de su seguridad.
- [ ] **Que de verdad resuelva tu problema**: evita el *Hype Driven Development*. No lo elijas solo porque lo usan grandes empresas o porque está de moda.

#### 6. Pruebas prácticas

- [ ] **Comportamiento**: agrégalo como prueba, idealmente en un **entorno aislado**. ¿Se comporta de forma maliciosa, por ejemplo intentando sacar datos sensibles?
- [ ] **Impacto en las dependencias**: ¿agrega dependencias indirectas inesperadas o innecesarias en producción, como dependencias que solo se necesitan en desarrollo o pruebas? Cada dependencia nueva es un posible problema de soporte o un ataque a la cadena de suministro.

#### 7. Revisión del código

- [ ] **Completitud**: señales de código inseguro o incompleto (por ejemplo, muchos `TODO`).
- [ ] **Código malicioso**: revisa los **scripts de instalación**, intentos de leer `~/.ssh` o **variables de entorno**, valores **codificados u ofuscados** que se ejecutan, y los **commits más recientes** (un atacante pudo agregarlos hace poco). Referencia: *Backstabber's Knife Collection*.
- [ ] **Sandbox**: ejecútalo en un entorno aislado para intentar detectar comportamiento malicioso.
- [ ] **Señales de seguridad en el código**: validación rigurosa de la entrada no confiable, consultas parametrizadas…
- [ ] **Análisis estático**: ¿cuáles son los principales problemas que reportan las herramientas?
- [ ] **Tests**: ejecuta sus pruebas y comprueba que pasan.

### Dónde encontrar esta información

Además de un buscador: la web del proyecto y su repositorio, la página del paquete en el registro de su ecosistema (npm, PyPI…), [deps.dev](https://deps.dev), [metrics.openssf.org](https://metrics.openssf.org), [libraries.io](https://libraries.io), [Black Duck OpenHub](https://openhub.net) y [Linux Foundation LFX](https://lfx.linuxfoundation.org).

Otros recursos: la guía de Tidelift para elegir paquetes (2021) y *How to Evaluate Open Source Software / Free Software (OSS/FS) Programs*.

> Casi todas estas preguntas sirven también para **software de código cerrado** que vayas a reutilizar.

### En la práctica con npm

```bash
# Autenticidad, popularidad, mantenedores y fecha de la última versión
npm view express name version maintainers time.modified repository.url

# ¿Tiene scripts que se ejecutan al instalar? (vector típico de código malicioso)
npm view <paquete> scripts

# ¿Cuántas dependencias transitivas arrastra?
npm ls <paquete> --all

# Vulnerabilidades conocidas en tu proyecto
npm audit

# Puntaje OpenSSF Scorecard del repositorio (herramienta scorecard)
scorecard --repo=github.com/expressjs/express
```

## SBOM: la lista de materiales del software

La mayoría del software depende de otro software, que a su vez depende de otro, en **muchos niveles**. Un **SBOM** (*Software Bill of Materials*) es un **inventario anidado** de los componentes que forman un software.

Muchos ecosistemas tienen formatos propios; estos formatos sirven para cualquier ecosistema:

| Formato | Enlace |
| --- | --- |
| **SPDX** (*Software Package Data Exchange*) | [spdx.dev](https://spdx.dev) |
| **SWID** (*Software ID*) | [NIST SWID](https://csrc.nist.gov/projects/Software-Identification-SWID) |
| **CycloneDX** | [cyclonedx.org](https://cyclonedx.org) |

- Si el componente que evalúas **tiene SBOM**, es más fácil responder las preguntas del checklist.
- También es buena práctica **ofrecer un SBOM** a los usuarios de tu software, por las mismas razones.

```bash
# npm puede generar el SBOM de tu proyecto
npm sbom --sbom-format cyclonedx > sbom.json
```

## Descargar e instalar software de forma segura

Si descargas e instalas una versión **comprometida** de un software reutilizado, puedes tener problemas de seguridad graves. Para reducir el riesgo, asegúrate de obtener la **versión correcta** e instalarla de forma **confiable**.

### Asegúrate de tener exactamente el nombre correcto

Un ataque común es el **typosquatting**: el atacante crea un paquete o un dominio con un nombre **intencionalmente parecido** al de un componente muy usado, y usa ese nombre engañoso para distribuir una versión maliciosa.

> Un estudio de Ohm y otros ([2020](https://arxiv.org/abs/2005.09535)) encontró que **la mayoría de los paquetes OSS maliciosos imitan el nombre de paquetes existentes** mediante typosquatting.

**Cómo detectarlo:**

| Revisión | Qué buscar | Ejemplos |
| --- | --- | --- |
| **a. Cambios engañosos en el nombre** | Caracteres que se confunden fácilmente | Guion `-` frente a guion bajo `_`; uno `1` frente a ele minúscula `l`; cero `0` frente a O mayúscula `O`; **mayúsculas y minúsculas** (en algunos gestores son nombres distintos); **caracteres Unicode** que parecen letras normales (cirílico o griego) |
| **b. Popularidad** | Normalmente, la versión **más popular** es la correcta | Compara **descargas** y **cuántos proyectos dependen** de cada paquete con nombre parecido. Usa un buscador, pero **ignora los resultados patrocinados**: un atacante puede pagar publicidad para su versión maliciosa |
| **c. Fecha de publicación** | La versión **más antigua** suele ser la legítima | Un paquete "idéntico" creado hace pocos días es sospechoso |

```bash
# Antes de instalar, revisa nombre exacto, antigüedad y repositorio
npm view express name time.created repository.url

# Compara las descargas semanales con nombres parecidos (API pública de npm)
curl -s https://api.npmjs.org/downloads/point/last-week/express
```

> Consejo práctico: copia el nombre del paquete **desde la documentación oficial** del proyecto, en lugar de escribirlo a mano o tomarlo del primer resultado del buscador.

### Descarga e instala de forma confiable

| # | Práctica | Por qué | En la práctica |
| --- | --- | --- | --- |
| **a** | Descarga **directamente del sitio principal** o de un redistribuidor de confianza | Reduces la probabilidad de obtener una copia alterada | El repositorio de tu distribución Linux, el registro estándar de tu lenguaje (`registry.npmjs.org`) |
| **b** | Usa **`https:`** (TLS), no `http:` | Confirma que hablas con el sitio correcto y **evita que alteren el software en el camino** | npm ya usa HTTPS por defecto: no lo cambies a `http` en `.npmrc` |
| **c** | **Descarga y espera unos días** antes de instalar, comprobando que nada cambió | Si el sitio estuvo comprometido un rato y lo arreglaron rápido, no usarás la versión maliciosa. No siempre es práctico, pero a veces es fácil | Herramientas como Renovate permiten exigir una antigüedad mínima a las versiones nuevas (`minimumReleaseAge`) |
| **d** | Evita **"pipe-to-shell"** (`curl … \| sh`) | Ver la sección siguiente | Descarga primero, revisa y luego ejecuta |
| **e** | Cuando sea importante y práctico, **verifica la firma digital** de los creadores (o de un redistribuidor de confianza) | Confirma **autenticidad** e **integridad** | `npm audit signatures`; proyecto **sigstore** |
| **f** | Cuidado con **descargar componentes en tiempo de ejecución** desde sitios externos | Si esa fuente cae (por un ataque o porque dejan de mantenerla), **tu sistema también cae** | Usa un proveedor reputado (una CDN conocida) o sirve los archivos tú mismo |

#### El problema del "pipe-to-shell" (`curl … | sh`)

Es la costumbre de descargar un script y ejecutarlo directamente en la shell, en un solo paso.

| Problema | Explicación |
| --- | --- |
| **No puedes revisar ni esperar** | El script se ejecuta en el mismo momento en que se descarga |
| **Ataques selectivos** | Un atacante que controle el sitio puede **detectar desde el servidor** que la descarga va a una shell y enviar código malicioso **solo** a quienes no revisan lo que descargan |
| **Más difícil de detectar** | Un compromiso del sitio de origen es mucho más difícil de descubrir y contrarrestar |
| **Pierdes el control de versiones** | No puedes saber con certeza **qué versión exacta** instalaste, ni otros pueden verificarlo. El programa puede reportar una versión, pero podría mostrar cualquier número |

```bash
# ❌ Pipe-to-shell: se ejecuta sin que nadie lo revise
curl -fsSL https://ejemplo.com/install.sh | sh

# ✅ Descarga, revisa (y si es posible, verifica el checksum) y luego ejecuta
curl -fsSL -o install.sh https://ejemplo.com/install.sh
less install.sh
sha256sum install.sh        # compáralo con el que publica el proyecto
sh install.sh
```

**Cuándo es aceptable:** en un **entorno aislado** (un contenedor o máquina virtual con privilegios limitados) que luego se **descarta**, como suele pasar en entornos de pruebas de **CI**, el riesgo es mucho menor. A veces también es difícil de evitar por cómo se distribuye el software, y no siempre vale la pena eliminarlo del todo: **conviene tenerlo en cuenta, pero no siempre imponerlo**.

> Recuerda: el objetivo es **gestionar el riesgo**, no evitarlo por completo.

#### Firmas digitales

- El software para verificar firmas digitales (criptográficas) existe **desde hace décadas**, y en algunos casos la verificación ya está **automatizada** (por ejemplo, los gestores de paquetes de Linux comprueban que un paquete viene de su distribución).
- La parte difícil es asegurarse de tener las **claves públicas correctas**: un problema de **gestión de claves**.
- Proyectos como [**sigstore**](https://www.sigstore.dev/) buscan que firmar y verificar artefactos de software sea **mucho más fácil**.

```bash
# npm verifica las firmas del registro y la procedencia (provenance) de tus dependencias
npm audit signatures
```

#### Componentes externos en tiempo de ejecución

Es muy común en aplicaciones web, sobre todo para **componentes JavaScript** y **fuentes web** cargadas desde otro sitio. Antes de depender de un recurso externo en tiempo de ejecución, **evalúa su fiabilidad a largo plazo**: incluso grandes organizaciones dejan de mantener recursos de los que otros dependen.

Si cargas scripts desde una CDN, agrega **Subresource Integrity (SRI)**: el navegador comprueba que el archivo no cambió y, si alguien lo altera, no lo ejecuta.

```html
<script src="https://cdn.ejemplo.com/lib@1.2.3/lib.min.js"
        integrity="sha384-HASH_PUBLICADO_POR_LA_CDN"
        crossorigin="anonymous"></script>
```

## Ataques de confusión de dependencias

También hay que asegurarse de que el sistema no sea vulnerable a la **confusión de dependencias** (*dependency confusion*), también llamada ataque de **sustitución**.

### Cómo funciona

Afecta a sistemas que **obtienen dependencias de más de un repositorio**:

1. Los desarrolladores **suponen** que un paquete (por ejemplo, `utilidades-tarifas`) vendrá de su **repositorio privado**.
2. Pero **nada obliga explícitamente** a que se descargue de esa fuente de confianza.
3. El atacante publica un paquete **con el mismo nombre** en otro repositorio, normalmente uno **público**.
4. Lo hace más atractivo con un **número de versión mayor** u otros atributos, y el sistema descarga **la versión del atacante**.

```mermaid
sequenceDiagram
    participant D as npm install
    participant PRIV as Feed privado<br/>(Azure Artifacts)
    participant PUB as Registro público<br/>(npmjs.org)
    participant A as Atacante
    A->>PUB: Publica "utilidades-tarifas" v99.0.0<br/>con código malicioso
    D->>PRIV: ¿utilidades-tarifas?
    PRIV-->>D: v1.4.2
    D->>PUB: ¿utilidades-tarifas?
    PUB-->>D: v99.0.0
    Note over D: Elige la versión mayor:<br/>instala el paquete del atacante
```

No es teórico: estos ataques empezaron a verse de forma generalizada en **2021**. El investigador **Alex Birsan** demostró que podía colar paquetes así en empresas como Apple y Microsoft.

Para profundizar:
- [*Dependency Confusion: How I Hacked Into Apple, Microsoft and Dozens of Other Companies*](https://medium.com/@alex.birsan/dependency-confusion-4a5d60fec610), de Alex Birsan.
- [*3 Ways to Mitigate Risk When Using Private Package Feeds*](https://web.archive.org/web/20220717015851/https://azure.microsoft.com/en-us/resources/3-ways-to-mitigate-risk-using-private-package-feeds/), de Microsoft.

### Cómo prevenirla

| Contramedida | Qué significa | En npm / Azure Artifacts |
| --- | --- | --- |
| **Un solo feed** | Si solo hay una fuente, no hay confusión posible | Apuntar npm solo a tu feed de Azure Artifacts y usar sus **upstream sources** para traer los paquetes públicos a través de él |
| **Alcances controlados** (*controlled scopes*) | Declarar, para cada paquete, de **dónde** debe obtenerse | Usar un **scope** (`@miempresa/...`) para los paquetes internos y mapearlo en `.npmrc` al feed privado |
| **Priorizar feeds** | Consultar siempre primero los más confiables; los menos confiables solo si los primeros dicen expresamente que el paquete no existe, y **sin que nunca lo sobrescriban** | Configurar el feed para que los paquetes internos no se puedan reemplazar desde el upstream público |
| **Verificación en el cliente** | **Fijar versiones** (*pinning*) verificando el **hash** del paquete, o comprobar la **integridad**: que lo descargado sea idéntico a lo que se obtuvo la primera vez | `package-lock.json` guarda el `integrity` (hash) de cada paquete; `npm ci` lo verifica |

```ini
# .npmrc — los paquetes @miempresa SIEMPRE vienen del feed privado
@miempresa:registry=https://pkgs.dev.azure.com/miorg/_packaging/mi-feed/npm/registry/
always-auth=true
```

```jsonc
// package-lock.json — cada dependencia queda fijada con su hash
"node_modules/@miempresa/utilidades-tarifas": {
  "version": "1.4.2",
  "resolved": "https://pkgs.dev.azure.com/miorg/_packaging/mi-feed/npm/registry/...",
  "integrity": "sha512-..."    // npm ci falla si el paquete descargado no coincide
}
```

> Reutilizar software de forma segura es saber **exactamente qué instalas, de dónde viene y cómo verificar su integridad**. Revisar nombres, usar fuentes confiables, verificar firmas y fijar versiones reduce el riesgo en toda la cadena de suministro.

> 🗒️ **Nota del curso:** la confusión de dependencias es un caso especial de **CWE-427** (*Uncontrolled Search Path Element*), n.º 34 del CWE Top 25 de 2021. Depender de plugins, librerías o módulos de fuentes no confiables, o de CDN poco fiables, entra en **A08:2021** del OWASP Top 10, *Software and Data Integrity Failures* (en el Top 10:2025 sigue como **A08:2025**).

## Actualizar el software reutilizado

En la práctica tendrás **muchos componentes reutilizados**, y habrá que **actualizarlos** de vez en cuando. A veces aparecerá una vulnerabilidad en alguno: necesitas **enterarte rápido** y estar **preparado para actualizar rápido**. Por eso hay que gestionar bien los componentes reutilizados.

| Práctica | Qué significa | En un proyecto Node.js |
| --- | --- | --- |
| **Usar herramientas para rastrear y actualizar** | Gestores de paquetes, control de versiones (Git), herramientas de build y **tests automáticos**, para saber **exactamente qué versión** tienes de cada componente y actualizar rápido | `package.json` + `package-lock.json` en Git; `npm ls`; una buena suite de Jest para actualizar sin miedo |
| **Depender solo de interfaces documentadas y con soporte** | Usar solo interfaces y comportamientos **documentados**, y evitar los **obsoletos**: así puedes actualizar cuando haga falta | No importar rutas internas de un paquete (`paquete/lib/interno.js`); atender los avisos de *deprecated* |
| **Contar con que habrá que actualizar** | No es realista suponer que nunca habrá que actualizar rápido. Espera tener que actualizar los componentes **y la plataforma** | Planear las actualizaciones de versión de Node.js (LTS) y de las imágenes base |
| **Evitar forks locales** | No modifiques un OSS creando tu propia copia ("fork local"): integrar después las correcciones de seguridad de versiones nuevas se vuelve cada vez más difícil. Si necesitas cambios, **trabaja con el proyecto original** (*upstream*) para que los incluya en la versión oficial | Enviar un PR al proyecto original; si hace falta un arreglo temporal, documentarlo y quitarlo cuando el upstream lo publique |
| **Mantener los componentes relativamente al día** | Si un componente queda **muy desactualizado**, reemplazar una versión vulnerable por una corregida puede ser **extremadamente difícil** (saltos de varias versiones con cambios incompatibles) | `npm outdated`; actualizaciones pequeñas y frecuentes con Dependabot o Renovate |
| **Vigilar las vulnerabilidades** | Monitorear todas las versiones que usas para saber si se descubre una vulnerabilidad pública. Se ve más adelante en **Análisis de Composición de Software (SCA)** | `npm audit` en el pipeline; alertas de Dependabot |

```bash
npm outdated          # qué dependencias tienen versiones nuevas
npm audit             # cuáles tienen vulnerabilidades conocidas
npm audit fix         # aplica las correcciones compatibles
```

> Actualizar el software reutilizado **no es una tarea de una sola vez**: es una responsabilidad continua que depende de buenas herramientas, de la colaboración con los proyectos originales y de una vigilancia constante.

## Evitar y reemplazar interfaces obsoletas

No solo hay que actualizar los componentes, sino también **cómo los usas**.

Al actualizarse, los componentes a veces reemplazan una interfaz **obsoleta** (*deprecated*) por una nueva o mejorada. Cuando sea práctico, **evita o reemplaza** el uso de interfaces obsoletas, porque:

- A veces una interfaz es obsoleta **por una vulnerabilidad de seguridad**.
- Las interfaces obsoletas **suelen eliminarse con el tiempo**. Si sigues usándolas, puede que **no puedas actualizar rápido** cuando aparezca una vulnerabilidad.

> Seguir usando interfaces obsoletas puede exponer el sistema a vulnerabilidades y hace más difícil aplicar actualizaciones cuando surgen problemas.

### Ejemplos reales en Node.js

| Obsoleto | Reemplazo | Motivo |
| --- | --- | --- |
| `new Buffer(n)` | `Buffer.alloc(n)` / `Buffer.from(...)` | Podía devolver **memoria sin inicializar**, con restos de datos sensibles de otras partes del proceso |
| `crypto.createCipher()` | `crypto.createCipheriv()` | Derivaba la clave de forma débil y **sin vector de inicialización** propio |
| `url.parse()` | `new URL()` (API WHATWG) | Su análisis de URLs no estándar ha causado **problemas de seguridad**; la API WHATWG es la estándar |

```js
// ❌ Obsoleto
const buf = new Buffer(16);
const { hostname } = url.parse(entrada);

// ✅ Interfaces actuales
const buf = Buffer.alloc(16);              // memoria inicializada en ceros
const { hostname } = new URL(entrada);     // análisis estándar; lanza error si la URL no es válida
```

```bash
# Haz visibles los avisos de obsolescencia (y que fallen en CI si quieres ser estricto)
node --pending-deprecation server.js
node --throw-deprecation server.js
```

### Si eres tú quien declara obsoleta una interfaz

⚠️ Si otras personas usan tu interfaz, ofrece un **periodo de transición largo** en el que **convivan la interfaz vieja y la nueva**:

- Algunos proyectos **no pueden migrar fácilmente** y les lleva tiempo.
- **Forzar una actualización rápida suele salir mal**: los usuarios rechazan o retrasan tus actualizaciones, lo que puede causar **problemas de seguridad a largo plazo**.

```js
// Ejemplo: API con dos versiones conviviendo durante la transición
app.use('/api/v1', rutasV1);   // obsoleta: sigue funcionando, avisa con un header
app.use('/api/v2', rutasV2);   // la nueva

rutasV1.use((req, res, next) => {
  res.set('Deprecation', 'true');
  res.set('Sunset', 'Wed, 30 Jun 2027 23:59:59 GMT');   // fecha prevista de retiro
  next();
});
```

## Historia real: Equifax (2017)

| Fecha | Qué pasó |
| --- | --- |
| **6 de marzo de 2017** | Se corrige una **vulnerabilidad crítica** en **Apache Struts**, un programa muy usado. La prensa la difunde ampliamente |
| Después del 6 de marzo | Apache, el US CERT y el Departamento de Seguridad Nacional de EE. UU. **avisan a Equifax** y le dan instrucciones para aplicar la corrección. Equifax **no actualiza** |
| **13 de mayo de 2017** | Los atacantes **explotan esa vulnerabilidad**, entran en las bases de datos y roban información de los consumidores, **más de dos meses** después de que Equifax debió aplicar el parche |
| **29 de julio de 2017** | Equifax por fin aplica el parche |

**El impacto**, según el testimonio de Bruce Schneier ante el Congreso de EE. UU. ([fuente](https://www.schneier.com/blog/archives/2017/11/me_on_the_equif.html)):

- Unos **145,5 millones de personas en EE. UU.**, cerca del **44 %** de la población, quedaron afectadas.
- Los atacantes obtuvieron justo el tipo de datos que permite **suplantar a las víctimas** ante bancos, tarjetas de crédito, aseguradoras y compañías telefónicas.
- Las víctimas quedaron con **mayor riesgo de robo de identidad durante años**, y quienes lo sufren pasan meses o años limpiando su nombre y su historial crediticio.

> Lección: la vulnerabilidad **ya estaba corregida** y Equifax **había sido avisado**. El problema no fue técnico, sino de **proceso**: no estar preparado para actualizar rápido.

## Historia real: typosquatting con `jeIlyfish` y `python3-dateutil` (2019)

El **1 de diciembre de 2019**, el desarrollador alemán **Lukas Martini** descubrió dos librerías maliciosas en **PyPI** (el repositorio de paquetes de Python) que hacían **typosquatting** y **robaban las claves privadas SSH y GPG** de los desarrolladores que las usaban.

| Paquete malicioso | Imitaba a | Cómo funcionaba | Tiempo publicado |
| --- | --- | --- | --- |
| `jeIlyfish` | `jellyfish` | El tercer carácter es una **"I" mayúscula**, no una "l" minúscula. Contenía el código que robaba las claves | **Casi un año** |
| `python3-dateutil` | `dateutil` | No tenía código malicioso propio: **cargaba `jeIlyfish` como dependencia** | **Dos días** |

PyPI eliminó ambas librerías **el mismo día** en que se le avisó (fuente: Catalin Cimpanu, ZDNet, 2019).

> Lección: un solo carácter cambiado basta. Por eso hay que **verificar la autenticidad** de cada dependencia, y por eso un paquete aparentemente limpio puede ser peligroso por **lo que arrastra**.

## Cierre del capítulo

Estos son solo **consejos**, no una lista exhaustiva. Es una suerte tener tanto software bueno para reutilizar: **sin él, el desarrollo moderno sería imposible**. Pero el software reutilizado tiene algunas trampas de seguridad, y las prácticas de este capítulo ayudan a evitar muchas de ellas.

> **Reutilizar es poderoso, pero conlleva responsabilidad.** Mantente atento, mantente actualizado y trata **cada dependencia como parte de tu frontera de seguridad**.

## Ideas clave

- La mayor parte de un producto de software es **software reutilizado**: su seguridad es tu seguridad.
- Elegir dependencias es parte del **diseño** o de la **cadena de suministro**: en cualquier caso, importa.
- **Evalúa las extensiones por separado**: el mayor riesgo suele estar ahí (en WordPress, solo el 0,58 % de las vulnerabilidades eran del núcleo).
- Entre el **77 % y el 90 %** de una aplicación típica es **código abierto**.
- Antes de agregar una dependencia: **¿es necesaria?**, **¿es auténtica?** (typosquatting), **¿está mantenida?** (actividad en 12 meses), **¿tiene buenas prácticas?** (Scorecard, deps.dev, sin vulnerabilidades conocidas) y **pruébala aislada**.
- Revisa los **scripts de instalación** y las **dependencias transitivas**: un paquete limpio puede arrastrar uno malicioso (`python3-dateutil` → `jeIlyfish`).
- Un **SBOM** (SPDX, SWID, CycloneDX) es el inventario de componentes: úsalo para evaluar y ofrécelo a tus usuarios.
- **Typosquatting**: revisa caracteres confusos (`-`/`_`, `1`/`l`, `0`/`O`, Unicode), popularidad (sin fiarte de los anuncios) y antigüedad del paquete.
- Descarga **del sitio oficial y por `https`**, considera **esperar unos días** antes de instalar, **verifica firmas** (sigstore, `npm audit signatures`) y evita el **pipe-to-shell** salvo en entornos aislados y desechables.
- Depender de **recursos externos en tiempo de ejecución** te ata a su disponibilidad: usa proveedores reputados y **SRI**.
- **Confusión de dependencias**: el atacante publica en un registro público un paquete con el mismo nombre que uno interno y una versión mayor. Prevención: **un solo feed**, **scopes** (`@miempresa`) mapeados al feed privado, **priorizar feeds** y **lockfile con hashes** (`npm ci`). **CWE-427**, **OWASP A08**.
- **Actualizar es continuo**: rastrea versiones (lockfile en Git), usa solo interfaces documentadas, **evita forks locales** (contribuye upstream), mantente **relativamente al día** y **vigila vulnerabilidades** (SCA).
- **Equifax (2017)**: el parche de Apache Struts existía y lo avisaron, pero no actualizaron en más de dos meses → unos 145 millones de afectados.
- **Interfaces obsoletas**: reemplázalas (a veces son obsoletas por seguridad y luego se eliminan). Si declaras obsoleta una interfaz tuya, da un **periodo de transición largo** con la vieja y la nueva conviviendo.
