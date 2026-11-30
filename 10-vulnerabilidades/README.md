# 10 · Vulnerabilidades

## ¿Qué es una vulnerabilidad?

Una **vulnerabilidad** es simplemente **un fallo en el cumplimiento de un requisito de seguridad**.

- Normalmente son **involuntarias**: errores de diseño o de código.
- Algunas son **deliberadas**: alguien inserta código malicioso en el software.

## Vulnerabilidades deliberadas: ejemplos comunes

| Tipo | Qué es |
| --- | --- |
| **Puerta trasera** (*backdoor*) | Un método oculto para obtener acceso no autorizado |
| **Bomba lógica** (*logic bomb*) | Código que ejecuta una acción maliciosa cuando se cumplen ciertas condiciones |

Por eso importa revisar tanto el **código propio** (revisión de PRs) como el de las **dependencias** (ver la cadena de suministro en la [nota 08](../08-defensa-en-amplitud/README.md)).

## No solo el software

El curso se centra **solo en vulnerabilidades de software**, pero el **hardware** también puede tenerlas.

## Cada vez hay más

La sociedad moderna depende del software (y del hardware), y por eso el número de **vulnerabilidades conocidas públicamente** ha crecido muchísimo.

Como consecuencia, hasta una pregunta simple como *"¿corregiste esta vulnerabilidad?"* puede ser **sorprendentemente difícil de responder**: ¿de qué vulnerabilidad exacta hablamos?, ¿qué versiones afecta?, ¿la usamos de verdad? Para eso existen esfuerzos de identificación y gestión de vulnerabilidades conocidas, que se ven a continuación en el curso.

## Quién encuentra vulnerabilidades

Mucha gente, por distintas razones, encuentra vulnerabilidades en el software. Algunas personas, los **investigadores de seguridad** (*security researchers*), hacen de esto parte de su carrera.

## Divulgación coordinada con plazo

En la mayoría de los casos, el hallazgo se comparte con el proveedor mediante un proceso llamado **divulgación coordinada con plazo** (*timed coordinated disclosure*):

```
1. Reporte privado  →  2. Embargo (14–90 días)  →  3. Divulgación pública
   al proveedor           el proveedor corrige          al acabar el plazo o tras
                                                         publicar la corrección
```

1. Quien encuentra la vulnerabilidad la **reporta en privado** al proveedor (o proveedores).
2. El proveedor tiene un **plazo limitado**, el **tiempo de embargo** (normalmente de **14 a 90 días**), para corregirla.
3. Cuando termina el embargo, o cuando la corrección ya salió y los usuarios tuvieron tiempo de actualizar, la vulnerabilidad se **divulga públicamente**.

A veces se le llama solo *"divulgación coordinada"*, pero hay un punto clave: **la divulgación pública ocurre igual si el proveedor no corrige a tiempo**. El plazo es lo que presiona a corregir.

En la realidad la coordinación puede ser **compleja**: a menudo participan varios proveedores, mantenedores y otros interesados.

## Qué debe hacer un desarrollador o proveedor

| Práctica | Cómo aplicarla |
| --- | --- |
| **Facilitar que te reporten vulnerabilidades** | Publicar un archivo `SECURITY.md` en el repo y activar el reporte privado de vulnerabilidades de GitHub |
| **Tener canales de confianza para hablarlo en privado** | Un correo dedicado o el canal privado de GitHub, nunca un *issue* público |
| **Estar listo para corregir rápido** | Tener definido quién responde, cómo se prueba la corrección y cómo se publica |

### Ejemplo de `SECURITY.md`

```markdown
# Política de seguridad

## Versiones con soporte

| Versión | Soporte |
| ------- | ------- |
| 2.x     | ✅      |
| < 2.0   | ❌      |

## Cómo reportar una vulnerabilidad

No abras un issue público. Usa el reporte privado de GitHub
(pestaña "Security" → "Report a vulnerability") o escribe a seguridad@ejemplo.com.

Confirmaremos la recepción en un máximo de 3 días hábiles
y te mantendremos informado hasta publicar la corrección.
```

## CVE: Common Vulnerabilities and Exposures

Hay tanto software y tantas vulnerabilidades que hace falta **rastrearlas**. Para eso existe **CVE**: un **diccionario global** de (algunas) vulnerabilidades de ciberseguridad divulgadas públicamente. Su objetivo es **facilitar que se comparta información** sobre vulnerabilidades.

### Qué tiene cada entrada CVE

- Un **identificador único** (ID).
- Una **descripción breve**.
- Al menos una **referencia pública**.

### Formato del ID

```
CVE-AÑO-NÚMERO
CVE-2014-0160   ← Heartbleed, vulnerabilidad de OpenSSL reportada en 2014
```

Ejemplo: [CVE-2014-0160](https://cve.mitre.org/cgi-bin/cvename.cgi?name=CVE-2014-0160) es **Heartbleed**, una vulnerabilidad de OpenSSL reportada en 2014.

> **Ojo con el número:** `CVE-2025-50000` **no** significa que sea la vulnerabilidad número 50 000 de 2025. Cada CNA recibe un **bloque de números** para asignar; el número solo indica que la CNA que lo asignó estaba autorizada a usarlo.

### Dónde consultarlos

Bases de datos como la [NVD de EE. UU.](https://nvd.nist.gov/) (*National Vulnerability Database*) registran el conjunto público actual de entradas CVE.

### Quién asigna los CVE: las CNA

Los CVE los asigna una **CNA** (*CVE Numbering Authority*): una organización autorizada a asignar IDs CVE a vulnerabilidades de productos dentro de un **alcance definido de antemano**.

| Tipo de CNA | Ejemplo | Alcance |
| --- | --- | --- |
| **CNA principal** o "**de último recurso**" | [MITRE](https://www.mitre.org/) | Asigna un CVE cuando ninguna otra organización está autorizada |
| **Grandes proveedores** | Microsoft, Red Hat | Sus propios productos |
| **Coordinadores externos** | [CERT Coordination Center](https://sei.cmu.edu/about/divisions/cert/index.cfm) | Vulnerabilidades que coordinan |

### Por qué muchas vulnerabilidades no tienen CVE

| Motivo | Explicación |
| --- | --- |
| **Nadie lo pidió** | Solo se asigna un CVE si alguien lo solicita a una CNA |
| **Alcance limitado** | Solo cubre software **publicado**, incluidas versiones preliminares de uso amplio |
| **Software a medida y servicios en línea** | En general no se asignan CVE al software hecho a medida que no se distribuye ni a los servicios en línea |

Aun con estos límites, CVE es **el método más usado** para dar un identificador único a cada vulnerabilidad pública, así que hay que conocerlo.

### En el día a día (Node.js)

`npm audit` y herramientas como Dependabot reportan vulnerabilidades de tus dependencias con su identificador, normalmente un CVE o un aviso de GitHub (GHSA) vinculado a un CVE:

```bash
npm audit
# lodash  <4.17.21
# Severity: high
# Command Injection in lodash - https://github.com/advisories/GHSA-35jh-r3h4-6jhm
```

Con el ID puedes buscar en la NVD qué versiones afecta y cuál es la corrección.

## CWE: Common Weakness Enumeration

La gran mayoría de las vulnerabilidades se pueden **agrupar en categorías**. Con las categorías se puede ver cuáles son las más comunes y qué hacer para que no se repitan.

La [CWE](https://cwe.mitre.org/) (*Common Weakness Enumeration*) es una **lista completa de debilidades de software comunes**. En su terminología, una **debilidad** (*weakness*) es un **tipo** de vulnerabilidad, no un caso concreto.

Cada CWE tiene un ID con número, por ejemplo **CWE-20** (validación de entrada incorrecta). La lista es enorme; el curso no las cubre todas.

### CVE vs CWE

| | CVE | CWE |
| --- | --- | --- |
| **Identifica** | Una vulnerabilidad **concreta** en un producto **concreto** | Un **tipo** de vulnerabilidad que puede aparecer en cualquier producto |
| **Pregunta que responde** | *¿Qué falla exacta tiene esta versión?* | *¿Qué clase de error es?* |
| **Ejemplo** | CVE-2014-0160 (Heartbleed en OpenSSL) | CWE-125: lectura fuera de los límites de memoria (el tipo de error de Heartbleed) |

> Regla para recordarlo: **CVE = el caso**, **CWE = la categoría**.

## Los rankings: OWASP Top 10 y CWE Top 25

Dos esfuerzos importantes clasifican y priorizan los tipos de vulnerabilidades más relevantes según su **probabilidad y severidad**:

| | OWASP Top 10 | CWE Top 25 |
| --- | --- | --- |
| **Quién lo hace** | OWASP (Open Web Application Security Project) | El equipo de CWE (MITRE) |
| **Alcance** | **Aplicaciones web** | **Todo tipo de software** |
| **Basado en** | Un amplio consenso sobre los riesgos más críticos de las aplicaciones web | Análisis de datos reales de vulnerabilidades públicas a lo largo de muchos años |
| **Nombre oficial** | *OWASP Top 10 Web Application Security Risks* | *CWE Top 25 Most Dangerous Software Weaknesses* |
| **Variantes / extensiones** | OWASP Mobile Top 10 (móviles) y OWASP IoT Top 10 (dispositivos conectados) | Sigue también debilidades más allá de las 25 primeras |
| **Enlace** | [owasp.org](https://owasp.org/www-project-top-ten/) | [cwe.mitre.org/top25](https://cwe.mitre.org/top25/) |

Las vulnerabilidades de estas listas no solo son **comunes**, sino que suelen tener **consecuencias graves**.

> Resumen del OWASP Top 10:2025 visto en el curso anterior: [OWASP Top 10:2025 — Hoja de resumen](https://claude.ai/artifact/Udqij88iYazRU3xK9AYe54).

### Cambian poco con el tiempo

Las listas se actualizan, pero **cambian muy poco**:

- Muchas debilidades del CWE Top 25 son **las mismas desde hace décadas**: ya aparecían en el estudio de James P. Anderson de **1972** (*Computer Security Technology Planning Study*).
- La mayoría de los problemas web principales son comunes **desde los años 90**.

Por eso, aprender los tipos principales de vulnerabilidades **sirve durante muchos años**.

> En el curso, las **notas** 🗒️ indican que una vulnerabilidad está en el OWASP Top 10 o en el CWE Top 25.

## Conocer las vulnerabilidades comunes: necesario, pero no suficiente

El curso dedica mucho tiempo a los tipos comunes de vulnerabilidades. El riesgo es pensar que con eso basta para desarrollar software seguro, y **no es así**.

> **Evitar los errores comunes no basta, por sí solo, para que el software sea seguro.**

### Por qué vale tanto la pena

- Según cómo se mida, entre el **90 % y el 99 %** de las vulnerabilidades caen en estas listas.
- Prevenir los errores comunes **reduce las vulnerabilidades al menos en un orden de magnitud** (unas 10 veces menos).
- Pedir "no cometas nunca un error" no es práctico; **sí lo es** identificar y gestionar los tipos de error más comunes.
- Parte de la razón por la que son tan comunes es que **la mayoría de los desarrolladores no los conoce**. Conocerlos es el **primer paso** para gestionarlos.

> **Consejo:** conocer las vulnerabilidades comunes no hace perfecto tu software, pero te da una **gran ventaja inicial** para hacerlo seguro.

### Una ventaja extra: te enseña a pensar como atacante

Conocer los tipos comunes también ayuda a **detectar otros tipos** de vulnerabilidades:

- A muchos desarrolladores les cuesta ver su sistema **como lo vería un atacante**.
- Estudiar las vulnerabilidades del pasado te vuelve **más sensible** a las vulnerabilidades en general.

> Conocer las vulnerabilidades comunes **no reemplaza pensar**, pero **te ayuda a pensar**.

## Ideas clave

- **Vulnerabilidad = fallo en cumplir un requisito de seguridad.**
- Suelen ser involuntarias, pero pueden ser **deliberadas** (puertas traseras, bombas lógicas).
- El hardware también puede ser vulnerable.
- Con tantas vulnerabilidades conocidas, hace falta una forma **estándar de identificarlas**.
- **Divulgación coordinada**: reporte privado → embargo (14–90 días) → divulgación pública, que ocurre **igual** si el proveedor no corrige.
- Como proveedor: **facilita los reportes** (`SECURITY.md`), ten **canales privados** y **corrige rápido**.
- **CVE** = diccionario global de vulnerabilidades públicas, con formato `CVE-AÑO-NÚMERO`; el número **no** es un contador anual.
- Los asignan las **CNA** (MITRE es la de último recurso); muchas vulnerabilidades **no tienen CVE**.
- **CVE = el caso concreto**; **CWE = el tipo** de vulnerabilidad.
- **OWASP Top 10** (web, por consenso) y **CWE Top 25** (todo software, con datos reales) priorizan los tipos más peligrosos, y **cambian poco con los años**.
- Estas listas cubren entre el **90 % y el 99 %** de las vulnerabilidades: prevenirlas reduce los fallos **al menos 10 veces**, pero **no basta por sí solo**.
- Conocer las vulnerabilidades comunes **no reemplaza pensar, pero ayuda a pensar** como un atacante.
