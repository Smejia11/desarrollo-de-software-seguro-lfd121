# 17 · Parte 3: Verificación y temas más especializados

> Introducción y objetivos de la Parte 3 del curso.

Esta parte trata de cómo **verificar la seguridad del software**: los distintos enfoques de **análisis estático y dinámico** y cómo aplicarlos (p. ej. en un *pipeline* de **integración continua**). También cubre temas más especializados: lo básico de un **modelo de amenazas** y cómo aplicar distintas capacidades **criptográficas**.

## Objetivos

| Tema | Qué aprenderás |
| --- | --- |
| **Verificación de seguridad** | Cómo examinar el software, los tipos clave de herramientas y cómo aplicarlas en **CI**: escáneres de código / **SAST** (*static application security testing*), análisis de componentes / **SCA** (*software component analysis*, análisis de dependencias), ***fuzzers*** y **escáneres de aplicaciones web** (DAST) |
| **Modelado de amenazas / ataques** | Ver el sistema **desde el punto de vista del atacante** y aplicar un análisis de diseño sencillo llamado **STRIDE** |
| **Despliegue y operación** (*fielding*) | Desplegar y operar software seguro, **gestionar los reportes de vulnerabilidades** y **actualizar rápido** cuando los componentes reutilizados tengan vulnerabilidades públicas |
| **Casos de aseguramiento y métodos formales** | Lo básico de los enfoques para **analizar y justificar con más rigor** que el software es seguro |

> Conexión práctica: la librería `express-validator-regex-timeout-sm` ya usa varias de estas herramientas en su CI (CodeQL como SAST, Dependabot y *dependency review* como SCA, pruebas diferenciales aleatorias parecidas al *fuzzing*) y tiene un `SECURITY.md` para recibir reportes de vulnerabilidades.

## Ideas clave

- La Parte 3 cubre verificación (SAST, SCA, fuzzing, DAST en CI), modelado de amenazas (STRIDE), despliegue y gestión de vulnerabilidades, y casos de aseguramiento / métodos formales.
