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

## Ideas clave

- **Vulnerabilidad = fallo en cumplir un requisito de seguridad.**
- Suelen ser involuntarias, pero pueden ser **deliberadas** (puertas traseras, bombas lógicas).
- El hardware también puede ser vulnerable.
- Con tantas vulnerabilidades conocidas, hace falta una forma **estándar de identificarlas**.
