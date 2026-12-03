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

## Ideas clave

- Verificar la seguridad combina análisis estático (sin ejecutar: SAST) y dinámico (ejecutando: fuzzing, escáneres web), conociendo los límites de cada herramienta.
- Estático = sin ejecutar (SAST, revisión de código, linters); dinámico = ejecutando con entradas y comprobando (pruebas, fuzzing, DAST); híbrido = ambos.
