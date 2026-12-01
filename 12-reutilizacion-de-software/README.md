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

## Ideas clave

- La mayor parte de un producto de software es **software reutilizado**: su seguridad es tu seguridad.
- Elegir dependencias es parte del **diseño** o de la **cadena de suministro**: en cualquier caso, importa.
- **Evalúa las extensiones por separado**: el mayor riesgo suele estar ahí (en WordPress, solo el 0,58 % de las vulnerabilidades eran del núcleo).
- Entre el **77 % y el 90 %** de una aplicación típica es **código abierto**.
