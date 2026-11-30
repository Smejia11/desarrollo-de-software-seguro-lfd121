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

## CVE: la necesidad de rastrear vulnerabilidades

Hay tanto software y tantas vulnerabilidades que hace falta **rastrearlas**. Esa necesidad llevó a crear **CVE** (*Common Vulnerabilities and Exposures*), que se ve a continuación en el curso.

## Ideas clave

- **Vulnerabilidad = fallo en cumplir un requisito de seguridad.**
- Suelen ser involuntarias, pero pueden ser **deliberadas** (puertas traseras, bombas lógicas).
- El hardware también puede ser vulnerable.
- Con tantas vulnerabilidades conocidas, hace falta una forma **estándar de identificarlas**.
- **Divulgación coordinada**: reporte privado → embargo (14–90 días) → divulgación pública, que ocurre **igual** si el proveedor no corrige.
- Como proveedor: **facilita los reportes** (`SECURITY.md`), ten **canales privados** y **corrige rápido**.
