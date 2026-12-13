# 18 · Verificación

> Parte 3 del curso: **verificación y temas más especializados**. Presenta: David A. Wheeler.

Este capítulo explica cómo **verificar la seguridad** del software:

- Las **limitaciones de las herramientas**.
- Qué significan el **análisis estático** y el **análisis dinámico**.
- Tipos comunes de herramientas que ayudan a mejorar la seguridad:
  - **escáneres de código de seguridad**, también llamados herramientas de **pruebas estáticas de seguridad de aplicaciones** (**SAST**, *static application security testing*);
  - ***fuzzers***;
  - **escáneres de aplicaciones web**.

## Enfoques de verificación: estático y dinámico

Las técnicas de verificación de software se agrupan en **dos categorías principales**, según **si se ejecuta o no el código** durante el proceso. Cada una ofrece una forma distinta de encontrar defectos y mejorar la fiabilidad.

| Categoría | Qué es | Ejemplos |
| --- | --- | --- |
| **Análisis estático** | Cualquier forma de verificar el software (incluido encontrar defectos) **sin ejecutarlo** | Herramientas que examinan el **código fuente** buscando vulnerabilidades (SAST: CodeQL, Semgrep, SonarQube); **personas leyendo el código** (revisión de código en un PR); *linters* como ESLint; el compilador de TypeScript |
| **Análisis dinámico** | Cualquier forma de verificar el software **ejecutándolo** con entradas concretas y **comprobando los resultados** | Las **pruebas tradicionales** (Jest, `node:test`, Supertest); el ***fuzzing*** (enviar **muchas entradas aleatorias** para ver si hace algo que no debería); escáneres web (DAST, como OWASP ZAP) |

- Algunos hablan de una tercera categoría, el **análisis híbrido**, que **combina ambos** (p. ej. IAST: un agente dentro de la app que observa el código mientras se ejecutan pruebas). Otros lo incluyen dentro del análisis **dinámico**.

```mermaid
flowchart LR
    V["Verificación"] --> E["Estático<br/>(sin ejecutar)"]
    V --> D["Dinámico<br/>(ejecutando)"]
    E --> E1["SAST / escáneres de código"]
    E --> E2["Revisión humana del código"]
    D --> D1["Pruebas tradicionales"]
    D --> D2["Fuzzing"]
    D --> D3["Escáneres web (DAST)"]
```

## Límites de las herramientas: falsos positivos y falsos negativos

Hay una larga historia de usar **detectores** para identificar situaciones graves, muchas sin relación con el software. Un **detector de humo**, por ejemplo, intenta detectar el humo de un incendio peligroso. Por desgracia, **ningún detector es perfecto**.

En seguridad usamos herramientas que intentan encontrar y reportar ciertos tipos de vulnerabilidades. Lo ideal sería que siempre reportaran **exactamente** lo que queremos y nada más; en la práctica, **casi nunca pasa**.

Una herramienta puede reportar algo o no, y ese reporte (o su ausencia) puede ser correcto o no. De ahí salen **cuatro posibilidades clásicas**:

| | **Reporte correcto** | **Reporte incorrecto** |
| --- | --- | --- |
| **Reporta un defecto** | **Verdadero positivo (TP)**: reportó correctamente un defecto real | **Falso positivo (FP)**: reportó un "defecto" que **no lo es** (*error de tipo I*) |
| **No reporta** | **Verdadero negativo (TN)**: correctamente no reportó nada porque no había defecto | **Falso negativo (FN)**: **no reportó un defecto que sí existe** (*error de tipo II*) |

Con el detector de humo:
- **TP**: suena y hay fuego. ✅
- **FP**: suena porque se quemó la tostada. Molesto, pero inofensivo.
- **TN**: no suena y no hay fuego. ✅
- **FN**: **no suena y hay fuego**. Peligroso.

### El equilibrio entre ambos

Suele haber un **compromiso** entre falsos positivos y falsos negativos:

- Una herramienta se puede diseñar o configurar para **reducir los falsos positivos** (menos reportes incorrectos), pero esa **menor sensibilidad** suele traer **más falsos negativos** (defectos que se escapan).
- Y al revés: muy sensible → encuentra más, pero con mucho **ruido** (y el equipo acaba ignorando las alertas).

```mermaid
flowchart LR
    A["Más sensible"] -->|"menos FN<br/>más FP (ruido)"| B["Equilibrio"]
    C["Menos sensible"] -->|"menos FP<br/>más FN (se escapan defectos)"| B
```

> Ninguna herramienta encuentra **todo**: que una herramienta no reporte nada **no demuestra** que el código sea seguro. Más detalles: NIST, *SATE V Report: Ten Years of Static Analysis Tool Expositions* (2018).

## Cómo añadir herramientas a un proyecto

La mejor forma de configurar las herramientas de seguridad depende de si el proyecto **ya existe** o **está empezando**:

| Situación | Configuración recomendada | Por qué |
| --- | --- | --- |
| **Proyecto existente** | **Limita mucho lo que reportan** y céntrate en las vulnerabilidades que más te preocupan. Cuando las resuelvas, **sube la sensibilidad** o **añade más herramientas** | Te da tiempo de **aprender a ajustar** la herramienta y entender sus resultados. **No tiene sentido detectar más problemas de los que puedes atender** (miles de alertas → nadie las mira) |
| **Proyecto nuevo** | Configúralas **muy sensibles** desde el principio | No te vas a ver **abrumado** por los reportes y recibes **feedback inmediato** de lo que pueden detectar |

```js
// Ejemplo con ESLint en un proyecto existente: empezar con pocas reglas como error
// y el resto como aviso; ir endureciendo con el tiempo.
rules: {
  'no-eval': 'error',            // lo crítico, desde ya
  'no-implied-eval': 'error',
  'eqeqeq': 'warn',              // lo demás, primero como aviso
}
```

### ¿Dónde se añaden?

**Como mínimo, en el *pipeline* de integración continua (CI).** Así cada cambio incremental se analiza una y otra vez y los problemas de seguridad se detectan **pronto** (en el *pull request*, no en producción).

```yaml
# GitHub Actions / Azure DevOps: cada PR pasa por SAST, SCA y pruebas
- run: npm ci
- run: npm run lint          # estático
- run: npm audit --audit-level=high   # SCA
- run: npm test              # dinámico
# + CodeQL / Semgrep como SAST
```

### Coste

- Algunas herramientas son **de código abierto (OSS)** y otras **propietarias**.
- Algunas propietarias son **caras**, pero si las usas para desarrollar **OSS**, muchas herramientas o servicios son **gratis** o tienen **grandes descuentos** (p. ej. CodeQL y Dependabot son gratis en repos públicos de GitHub).

## Revisión humana del código

Las personas pueden ser **increíbles encontrando defectos**. Es una de las grandes ventajas potenciales del **software de código abierto**: como cualquiera puede revisar el código, existe una posible **revisión masiva entre pares**.

Pero las personas tienen sus límites:
- su tiempo es **caro**;
- **se aburren**;
- tienen **días malos** en los que rinden menos (se les escapan cosas);
- **no todas son igual de eficaces**.

Está muy bien que haya personas revisando código, pero conviene **apoyarlas con herramientas** que encuentren lo que a ellas se les puede escapar.

> La revisión humana es potente y **entiende el contexto**, pero es limitada. Las herramientas reducen lo que se escapa y apoyan al revisor cuando falta atención o tiempo.

### Que las personas revisen lo que las herramientas no ven

Si puedes conseguir revisión humana, **hazlo**, pero orienta a los revisores hacia lo que **las herramientas hacen mal**. Sobre todo:

- Revisar los **puntos de entrada** (la **superficie de ataque**) que cruzan una **frontera de confianza**, para asegurar que **cada petición o está autorizada o se rechaza**.
- Decidir si una petición está autorizada **no se le da bien a la mayoría de herramientas**: **les falta información** (las reglas de negocio) para decidirlo.
- Si ese análisis es **demasiado difícil para una persona**, **algo está mal en el software**: debería ser relativamente fácil responderlo en cada punto de entrada.

```js
// Lo que un revisor humano debe comprobar en cada ruta: ¿quién puede hacer esto?
router.delete('/pedidos/:id', autenticar, async (req, res) => {
  const pedido = await Pedido.findOne({ _id: req.params.id, userId: req.user.id }); // ← ¿filtra por dueño?
  if (!pedido) return res.status(404).end();
  // ...
});
// Un SAST no sabe que "un usuario solo puede borrar SUS pedidos"; una persona sí.
```

### Diseñar para aliviar la carga humana

- Si hay problemas que las herramientas **no detectan bien**, lo mejor suele ser **cambiar el diseño para que no puedan ocurrir**: p. ej. elegir un **lenguaje con seguridad de memoria**, o diseñar un componente que **solo permita peticiones seguras** (como un middleware de autorización común para todas las rutas).
- Si eso no funciona, intenta **encontrar o desarrollar una herramienta** que lo detecte.
- Siempre habrá cosas para las que **ninguna herramienta funcione bien**. Si nada más sirve, aplica la herramienta más potente de todas: **las personas**. Pero su tiempo es limitado: **no dependas solo** de la revisión humana.

> Un proceso de **revisión humana de los cambios de código y configuración** (para minimizar la posibilidad de introducir código o configuración maliciosos en el *pipeline*) forma parte de **A08:2021 (Software and Data Integrity Failures)** del OWASP Top 10. La revisión humana también ayuda contra el **control de acceso roto** (A05:2017 y **A01:2021**).

## Herramientas genéricas: calidad, avisos del compilador y tipos

Hay herramientas que revisan el código (fuente, bytecode o binario) en busca de problemas generales de **calidad**: indentación engañosa, combinaciones de construcciones que casi siempre indican un error, métodos demasiado largos… Aquí entran los **avisos del compilador**, los **linters** y los verificadores de estilo. Suelen ser **baratas o gratis** y **rápidas**, porque no hacen un análisis profundo.

No están pensadas para seguridad, pero ayudan igual:
1. Algunos de los defectos que encuentran **son vulnerabilidades**.
2. El código **limpio** es más fácil de entender para otras herramientas y para las personas, así que lo demás funciona mejor.

- **Proyecto nuevo:** activa todas las que puedas (incluidos los avisos del compilador) **desde el principio**; verás pocos avisos y simplemente escribirás el código de otra forma.
- **Proyecto existente:** saldrán demasiados avisos. Añádelas **poco a poco**, por ejemplo informando solo sobre lo que toca cada cambio, y ve ampliando.

Lo mismo vale para el **tipado estático**: declarar tipos cuesta tiempo al principio, pero permite detectar automáticamente ciertos defectos y ayuda a las herramientas. Si tu lenguaje lo tiene (o usas TypeScript), **apóyate en el sistema de tipos**.

Aun así, estas herramientas **no se centran en seguridad** y se les escapan muchas vulnerabilidades.

## Escáneres de código de seguridad (SAST)

Son herramientas que analizan el código **buscando vulnerabilidades**. Reciben varios nombres: **SAST** (*Static Application Security Testing*), escáneres de código de seguridad, escáneres de binarios (si solo miran ejecutables) o simplemente analizadores estáticos.

La idea: muchas vulnerabilidades siguen **patrones**, y una herramienta que busque esos patrones encontrará casos parecidos.

- Los patrones son **heurísticos** y cada herramienta busca patrones **distintos**: una herramienta encuentra **algunas** vulnerabilidades, **nunca todas**.
- Cada herramienta solo sirve para los **lenguajes y entornos** que soporta, y puede ser mejor en uno que en otro.
- Para encontrar el máximo posible, conviene usar **varias herramientas**, incluso del mismo tipo. Pero cuesta dinero y esfuerzo (configurarlas y analizar sus reportes): elige según los recursos disponibles y el riesgo.
- Todas generan **falsos positivos**. Ejemplo: la herramienta avisa de una entrada peligrosa que en realidad solo controla un usuario de confianza. Aun así, **muchas veces conviene arreglarlo igualmente**: la gente se equivoca a menudo cuando dice que algo "no puede pasar", y el software o su entorno pueden cambiar.

Ejemplos: **CodeQL**, Semgrep, SonarQube, ESLint con `eslint-plugin-security`.

### SAST especializados

Algunas herramientas buscan **solo uno o pocos tipos** de vulnerabilidad. Al estar especializadas, a veces lo hacen **mejor** que las generales (y muchas generales ni lo buscan). Dos ejemplos:

- **ReDoS** (expresiones regulares con un peor caso desastroso). Busca términos como *ReDoS*, *evil regex* o *safe regex*. Estas herramientas extraen las regex del código y las analizan. *(Es justo el problema que resuelve mi librería [express-validator-regex-timeout-sm](https://github.com/Smejia11/express-validator-regex-timeout-sm) en tiempo de ejecución.)*
- **Credenciales en el código** (claves, contraseñas): los llamados **escáneres de secretos** (gitleaks, trufflehog, *secret scanning* de GitHub).

> Las credenciales en el código son tan comunes que son **CWE-798** (*Use of Hard-coded Credentials*), **#16 del CWE Top 25 de 2021**. Por eso los escáneres de secretos se han vuelto tan populares.

## Análisis de composición de software (SCA) / análisis de dependencias

Un tipo de análisis estático tan importante que merece su propia sección. Se llama **SCA** (*Software Composition Analysis*), análisis de dependencias o análisis de origen.

### Por qué hace falta

Hoy casi nadie escribe la mayor parte de su aplicación: **reutilizamos paquetes** escritos por otros (que a su vez dependen de otros…) y escribimos solo lo específico y el "pegamento". Lo mismo pasa con imágenes de contenedor y de máquinas virtuales.

- **Ventajas:** ahorra mucho tiempo y dinero, y el paquete suele resolver bien ese problema concreto (incluidos casos límite que olvidarías).
- **Desventaja:** ese software **tendrá vulnerabilidades**. Se anunciarán públicamente y saldrán actualizaciones que las corrigen.

> Usar componentes con vulnerabilidades conocidas es tan común que está en el OWASP Top 10 desde 2013: **#9 en 2017** y **A06:2021 (Vulnerable and Outdated Components)**.

Tendrás que actualizar componentes vulnerables **rápido**; no es una posibilidad, es algo **inevitable**. Así que **prepárate**.

### Prepararse para lo inevitable

Una herramienta SCA:
1. Identifica qué componentes (y versiones) reutilizas.
2. Los busca en bases de datos de vulnerabilidades públicas, como la **NVD** de EE. UU., donde cada vulnerabilidad tiene su identificador **CVE** y la lista de productos y versiones afectadas. Algunos proveedores tienen bases de datos propias.
3. Informa de las coincidencias.

Detalles importantes:
- Detectar los componentes no siempre es fácil: a veces el código se **copió y pegó** en vez de usar un gestor de paquetes.
- Las bases de datos **cambian constantemente**: un componente sin vulnerabilidades conocidas ayer puede tenerlas hoy. Hay que **revisar de forma continua**, no una vez.

Buenas prácticas para que el SCA funcione:
- **No copies** código de otros paquetes dentro del tuyo (y menos lo modifiques, creando un *fork*). Hay SCA que detectan copias línea a línea, pero son caros, y actualizar esas copias es un dolor.
- Usa un **gestor de paquetes** que registre las **versiones exactas** en un formato estándar (p. ej. `package-lock.json`) y guárdalo en el control de versiones. Así sirven herramientas simples, los datos son precisos y actualizar es un comando.

### ¿Quién decide cuándo actualizar?

No es la política de la empresa, ni el CISO, ni el CIO. **Lo decide el atacante**: la versión corregida tiene que estar desplegada **antes** de que alguien explote la vulnerabilidad en tu sistema.

Por eso no lo hagas a mano. Asegúrate de que:
1. Al menos una **herramienta SCA te avisa automáticamente** cuando un componente tiene una vulnerabilidad conocida.
2. Puedes **actualizar un componente con un comando sencillo** (cambiar la versión en el gestor de paquetes y subir el cambio).
3. Puedes **probar automáticamente** que la actualización no rompe nada importante.
4. Puedes **desplegar o distribuir rápido**.

> Si tus pruebas automáticas no son suficientes para desplegar una actualización con confianza, tienes un **problema de seguridad serio**. Y si tus componentes están tan desactualizados que no puedes pasar a una versión soportada, también.

Los SCA también tienen falsos positivos: la vulnerabilidad puede afectar solo a ciertos métodos o configuraciones que no usas. Pero suele ser difícil estar **seguro** de que no te afecta, y si tienes un buen proceso, **actualizar cuesta menos** que demostrarlo.

Herramientas: **Dependabot** y el grafo de dependencias de GitHub, GitLab, `npm audit`, OWASP Dependency-Check (OSS), Snyk, Sonatype, Black Duck… Algunos gestores de paquetes lo traen integrado.

```mermaid
flowchart LR
    A[Nueva CVE publicada] --> B[SCA avisa<br/>Dependabot / npm audit]
    B --> C[Actualizar con un comando<br/>PR automático]
    C --> D[CI: pruebas automáticas]
    D -->|verde| E[Desplegar rápido]
    D -->|rojo| F[Arreglar y repetir]
    E --> G[Antes que el atacante]
```

## Análisis dinámico

**Análisis dinámico:** verificar el software **ejecutándolo** con entradas concretas y comprobando los resultados.

### Su límite fundamental

Es **imposible** probar todas las entradas posibles en un tiempo razonable, ni siquiera un subconjunto razonable.

Ejemplo: un programa trivial que suma dos enteros de 64 bits tiene 2^64 × 2^64 = **2^128** entradas posibles. A 4 GHz y 5 ciclos por prueba, tardarías unos **13,5 × 10^21 años**. Con un millón de procesadores de 8 núcleos, seguirían siendo unos **1,7 × 10^15 años**. Los programas reales tienen entradas mucho más complejas.

Por eso el análisis dinámico elige un subconjunto **muy pequeño** de entradas que aún tenga probabilidad de detectar problemas. Suele ser muy eficaz, pero **no puede demostrar** que algo funciona en general; como mucho, tiene buenas probabilidades de encontrar fallos.

### Pruebas tradicionales

Eliges entradas, ejecutas y compruebas que el resultado sea el correcto.
- **Pruebas unitarias:** prueban una parte (una función o método). Rápidas y fáciles para muchos casos especiales, pero no ven problemas del sistema completo.
- **Pruebas de integración:** prueban el sistema completo con secuencias de entradas. Detectan esos problemas globales.
- Lo normal es **combinar ambas**.

Recomendaciones:
- Ten una **buena batería de pruebas automáticas** ("buena" = con probabilidad real de detectar problemas serios) y ejecútala en el **CI**. Es clave para actualizar dependencias con confianza.
- Cada vez que corrijas un defecto que llegó a producción, **añade una prueba** para ese caso: los errores que se escapan suelen ser sutiles y pueden volver.
- Si contratas a otros para desarrollar tu software, exige no solo el código, sino también las **instrucciones de compilación y las pruebas**. Sin ellas no puedes modificarlo con seguridad.
- **Evita las pruebas manuales**: en la práctica son "pruebas que no se harán", porque son caras y lentas, y desincentivan probar de forma continua.
- Si un recurso no está disponible (hardware, datos, otro servicio), **simúlalo** (mocks, datos de prueba), pero no confundas la simulación con la realidad.

### Pruebas pensando en seguridad

Prueba **lo que debe pasar** y también **lo que NO debe pasar** (**pruebas negativas**). Mucha gente se olvida de las segundas. Ejemplos:
- "¿Puedo leer o escribir **sin estar autorizado**?" → debe fallar.
- "¿Puedo entrar con un certificado **inválido** o **sin** certificado?" → debe fallar.

Muchos programas fallan en seguridad precisamente porque **no rechazan** lo que deberían rechazar.

Sobre **TDD** (escribir las pruebas antes que el código): ayuda a escribir pruebas útiles y código testeable, pero muchos practicantes **no escriben pruebas negativas**, e incluso hay guías que dicen que solo pruebes la funcionalidad nueva. Eso es **muy mala guía** desde el punto de vista de seguridad.

```js
// Prueba negativa con Jest + Supertest
it('no permite borrar pedidos de otro usuario', async () => {
  const res = await request(app)
    .delete(`/pedidos/${pedidoDeOtro.id}`)
    .set('Authorization', `Bearer ${tokenUsuarioA}`);
  expect(res.status).toBe(404); // o 403, pero NUNCA 200
});

it('rechaza peticiones sin token', async () => {
  const res = await request(app).delete(`/pedidos/${pedido.id}`);
  expect(res.status).toBe(401);
});
```

> Los fallos de autenticación son **A07:2021 (Identification and Authentication Failures)** y **CWE-287**; la falta de autenticación en funciones críticas es **CWE-306**; el control de acceso roto es **A01:2021**.

### Cobertura de pruebas

¿Cuándo tienes suficientes pruebas? Depende de lo crítico que sea el software. Dos medidas sencillas ayudan:
1. **Cobertura de sentencias:** porcentaje de sentencias ejecutadas por al menos una prueba.
2. **Cobertura de ramas:** porcentaje de ramas tomadas por al menos una prueba (el `then` y el `else` de un `if`; entrar o no en un bucle; cada caso de un `switch`).

Combinan análisis dinámico (las pruebas) y estático (información del código), así que a veces se consideran **híbridas**.

- Puede haber código **inalcanzable**; marca esos puntos con algo como `assert(false)` para que herramientas y personas lo sepan.
- **Regla práctica del curso:** menos de **90 % de cobertura de sentencias** o menos de **80 % de ramas** indica una batería de pruebas **pobre**. Más es mejor, pero los últimos puntos suelen ser caros.
- Si algo no está cubierto, no te limites a añadir una prueba: **entiende por qué** no se ejecuta.

Ejemplo: el fallo **"goto fail"** de Apple (**CVE-2014-1266**). Un `goto` duplicado hacía que se saltara código vital para verificar certificados. Una simple medida de **cobertura de sentencias** habría mostrado que ese código nunca se ejecutaba en las pruebas.

**Limitaciones:**
- Una batería mala puede tener **100 %** de cobertura: por ejemplo, ejecuta todo pero **no comprueba** que los resultados sean correctos.
- La cobertura **no detecta código que falta** (un caso especial que nadie implementó).

## Fuzzing (pruebas con entradas aleatorias)

En el **fuzzing** se generan **muchísimas entradas aleatorias**, se ejecuta el programa y se observa si se **comporta mal** (se cuelga, se bloquea…). Normalmente **no comprueba si la respuesta es correcta**, solo que se cumple algo razonable como "no se cae".

- Las pruebas tradicionales cuestan porque hay que saber el resultado correcto. El fuzzing renuncia a eso a cambio de poder lanzar **muchas más entradas** de forma automática.
- Con ordenadores cada vez más rápidos y baratos, se ha vuelto **muy útil**.
- Los fuzzers modernos no son puramente aleatorios: usan **heurísticas**, **modelos de protocolos** y otra información para generar entradas para el programa bajo prueba (SUT), y detectan más tipos de fallo, no solo caídas.

### Usar fuzzers con eficacia

- **Activa las aserciones:** convierten estados internos incorrectos (que el fuzzer no vería) en una **caída** que sí detecta.
- En C/C++, combina el fuzzer con **ASan** (*AddressSanitizer*): convierte errores de memoria silenciosos en caídas. Firefox y Chromium lo hacen así antes de cada versión.
- Si tu programa valida **checksums o CRC**, prueba primero sin modificar, pero luego **desactiva** esas comprobaciones durante el fuzzing (o recalcúlalas): si no, el fuzzer pasará casi todo el tiempo probando el código del checksum.
- Muchos fuzzers son **basados en mutación**: parten de entradas de ejemplo (**semillas**) y las van mutando. Su eficacia depende mucho de las semillas; una buena regla es elegir el **conjunto mínimo** de entradas que cubra (casi) todo el código.

### Fuzzers guiados por cobertura

Instrumentan el programa para saber **qué código ejecuta cada entrada** (y cuántas veces), y usan esa información para generar las siguientes entradas. **AFL** (*American Fuzzy Lop*) demostró lo potente que es este enfoque; libFuzzer es otro ejemplo.

### Rendimiento decreciente

Los fuzzers suelen encontrar muchos fallos en programas **nunca fuzzeados**, pero una vez corregidos, encontrar el siguiente puede costar un tiempo **exponencial** (o no llegar nunca). Además consumen recursos: días o semanas en varias máquinas.

### Proyectos de fuzzing

Si mantienes un proyecto OSS, considera **OSS-Fuzz** de Google, que aplica fuzzing con sanitizers de forma continua. *The Fuzzing Project* también coordina fuzzing de OSS.

En JavaScript/Node existen fuzzers como **Jazzer.js**, y el *property-based testing* (p. ej. **fast-check**) aplica una idea parecida dentro de las pruebas.

## Escáneres de aplicaciones web (WAS)

Como las aplicaciones web tienen muchas interfaces estándar, existen herramientas para analizarlas **dinámicamente**: los **escáneres de aplicaciones web** (*web application scanners*, WAS).

Un WAS se hace pasar por un **navegador o usuario frenético y malicioso**: pulsa todos los botones, escribe textos raros en todos los campos… Simula ataques y comportamientos extraños para detectar problemas. Normalmente lleva un **fuzzer dentro**.

- Lo clave es **qué vectores de entrada puede probar**: algunos solo generan URLs nuevas y **no prueban JavaScript del lado del cliente**, así que sirven menos para aplicaciones con mucho JS en el cliente.
- Detectan problemas de varias formas: caídas, y también **comprobaciones pasivas** (p. ej. revisar los atributos de las cookies).
- Son **heurísticos**: cada WAS detecta (y no detecta) cosas distintas.
- Úsalo en un **entorno de pruebas, nunca en producción**: intenta causar problemas a propósito.
- Dale una **cuenta de prueba**; si no, y tu login está bien hecho, solo podrá probar lo que ve un usuario sin credenciales.

Herramientas OSS: **OWASP ZAP**, W3AF, IronWASP, Skipfish, Wapiti. Propietarias: Burp Suite Pro, IBM AppScan, HP WebInspect. Si no sabes por dónde empezar, prueba **OWASP ZAP**: es fácil de usar y encuentra muchas cosas.

Si desarrollas una aplicación web, usa **al menos un WAS**. No lo encontrará todo y, como los fuzzers, encontrará menos con el tiempo, pero sigue siendo útil.

### Sobre el término DAST

**DAST** (*Dynamic Application Security Testing*) aparece mucho, pero su significado **varía**: para unos es lo mismo que un escáner de aplicaciones web; para otros, cualquier herramienta dinámica que busca vulnerabilidades **sin conocer el sistema** por dentro (incluidos los fuzzers). El curso prefiere términos más concretos. Lo importante, se llame como se llame, es **encontrar y corregir las vulnerabilidades antes que los atacantes**.

## Combinar enfoques de verificación

- **Prueba de penetración** (*pen test*): simula un ataque real para intentar **entrar** en el sistema. Lo hacen los *pentesters* o el **equipo rojo**, a veces enfrentado a un **equipo azul** defensivo. El objetivo es conocer las debilidades y reforzarlas **antes** de que llegue un atacante real.
- **Auditoría de seguridad:** revisa el sistema buscando vulnerabilidades, normalmente de forma más **metódica** (revisando diseño y código), aunque a veces se usa como sinónimo de *pen test*. Ambas combinan análisis estático y dinámico.

### Insignia de buenas prácticas de la OpenSSF

La **OpenSSF Best Practices Badge** define buenas prácticas para proyectos OSS, con tres niveles: **passing**, **silver** y **gold** (cada uno exige el anterior; gold es especialmente difícil y **requiere varios desarrolladores**). Algunos criterios del nivel básico relacionados con este capítulo:

- El proyecto **DEBE** usar al menos una **batería de pruebas automáticas** publicada como software libre.
- Se **DEBE** aplicar al menos una **herramienta de análisis estático** antes de cada versión importante, si existe alguna herramienta libre para ese lenguaje.
- Los sitios del proyecto (web, repositorio, descargas) **DEBEN** usar **HTTPS con TLS**.

Si **usas** OSS, prefiere proyectos que tengan la insignia. Si **desarrollas** OSS, intenta conseguirla: aumenta la probabilidad de que tu software sea de más calidad y más seguro. Más información en [bestpractices.dev](https://www.bestpractices.dev/).

## Ideas clave

- Verificar la seguridad combina análisis estático (sin ejecutar: SAST) y dinámico (ejecutando: fuzzing, escáneres web), conociendo los límites de cada herramienta.
- Estático = sin ejecutar (SAST, revisión de código, linters); dinámico = ejecutando con entradas y comprobando (pruebas, fuzzing, DAST); híbrido = ambos.
- Ningún detector es perfecto: TP, FP (alerta falsa, tipo I), TN y FN (defecto que se escapa, tipo II). Menos falsos positivos suele implicar más falsos negativos. Que una herramienta no encuentre nada no prueba que el código sea seguro.
- Proyecto existente: herramientas poco sensibles al principio y ir subiendo (no detectes más de lo que puedes arreglar); proyecto nuevo: muy sensibles desde el día uno. Ponlas al menos en el CI. Muchas herramientas son gratis para proyectos OSS.
- Revisión humana: potente y con contexto, pero cara y falible. Úsala donde fallan las herramientas: autorización en cada punto de entrada. Mejor aún, diseña para que el problema no pueda ocurrir; no dependas solo de personas.
- Linters, avisos del compilador y tipado estático ayudan aunque no sean de seguridad; actívalos desde el principio en proyectos nuevos y de forma gradual en existentes.
- SAST busca patrones de vulnerabilidades: cada herramienta encuentra algunas, nunca todas. Hay SAST especializados (ReDoS, escáneres de secretos).
- SCA: tus dependencias tendrán vulnerabilidades; el atacante decide cuándo actualizar. Necesitas aviso automático, actualización con un comando, pruebas automáticas y despliegue rápido.
- El análisis dinámico nunca prueba todas las entradas. Pruebas automáticas en CI, pruebas negativas ("¿puedo hacerlo sin permiso?"), cobertura ≥ 90 % sentencias y ≥ 80 % ramas como regla práctica (goto fail se habría visto).
- Fuzzing: entradas aleatorias para provocar fallos; activa aserciones y ASan, buenas semillas, guiado por cobertura (AFL), rendimiento decreciente. OSS-Fuzz para proyectos OSS.
- Escáneres web (OWASP ZAP): usuario malicioso automatizado, solo en entornos de prueba y con cuenta de prueba. "DAST" significa cosas distintas según quién lo use.
- Pen tests y auditorías combinan técnicas. La insignia OpenSSF Best Practices exige pruebas automáticas, análisis estático y HTTPS.
