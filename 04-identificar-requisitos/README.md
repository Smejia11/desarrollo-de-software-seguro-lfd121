# 04 · Cómo identificar requisitos de seguridad

Herramientas y fuentes para descubrir qué requisitos de seguridad necesita un sistema.

## Sujeto y objeto

Muchos documentos de seguridad usan estos dos términos:

| Término | Qué es | Ejemplos |
| --- | --- | --- |
| **Sujeto** (*subject*) | Lo que **actúa** | Un usuario, un proceso, un servicio |
| **Objeto** (*object*) | Aquello **sobre lo que se actúa** | Un archivo, un registro de la base de datos, un puerto de red |

Una regla de acceso siempre responde: *¿qué sujeto puede hacer qué acción sobre qué objeto?*

## Casos de uso, abuso y mal uso

Un **caso de uso** describe cómo interactúan los actores con el sistema para lograr un objetivo legítimo. La seguridad le da la vuelta a esa idea:

| Tipo | Enfoque | Ejemplo (portal de seguros) |
| --- | --- | --- |
| **Caso de uso** | Interacción normal para lograr un objetivo | El cliente consulta su póliza |
| **Caso de abuso** | Interacciones pensadas para **dañar** al sistema, a sus actores o a los interesados | Un atacante satura el cotizador con miles de peticiones para tumbarlo |
| **Caso de mal uso** | Acciones **deliberadas** que **explotan** el sistema o sus componentes | Un cliente cambia el id en la URL para ver la póliza de otro |

Por cada caso de abuso o mal uso, se define **cómo debe responder el sistema**:

> **Caso de mal uso:** un usuario cambia `/polizas/1048` por `/polizas/1052`.
> **Requisito resultante:** el servidor verifica que la póliza pertenezca al usuario de la sesión; si no es suya, responde 404.

Pensar en el abuso **desde el inicio** previene vulnerabilidades antes de que existan. Como a muchos desarrolladores les cuesta pensar como un atacante, el curso enseña técnicas sistemáticas: conocer los tipos comunes de vulnerabilidades y hacer **modelado de amenazas**.

## ¿De qué atacante te defiendes?

Una decisión clave al definir requisitos es **qué tipo de atacante** debe resistir el sistema.

![Pirámide de atacantes: típicos, grupos organizados y estado-nación](piramide-atacantes.svg)

| Nivel | Atacante | Características |
| --- | --- | --- |
| 3 (cima) | **Estado-nación** | Avanzado y con muchos recursos. Defenderse es extremadamente difícil |
| 2 | **Grupos organizados** | Ataques dirigidos y habilidosos |
| 1 (base) | **Atacantes típicos** | Oportunistas, con recursos limitados |

Cuanto más se sube en la pirámide, **más sofisticado** es el atacante y **menos numeroso**: la base es la más grande porque es el tipo de atacante más común.

El curso asume el nivel de un **sitio comercial típico**: atacantes con pocos recursos y ataques poco dirigidos. La mayoría de los sistemas se defienden de los niveles 1 y 2. Si necesitas resistir atacantes con más recursos, hará falta bastante más, pero este material es un buen punto de partida.

## Atacante ≠ hacker

- **Hacker**, según el RFC 1983 del IETF: alguien que disfruta entender a fondo cómo funciona por dentro un sistema, en especial las computadoras y las redes.
- **Atacante**: alguien que intenta comprometer un sistema.

Muchos hackers nunca atacan un sistema y muchos atacantes no son hackers. El curso se enfoca en **frustrar a los atacantes**.

## Fuente de ideas: Common Criteria (CC)

El **Common Criteria for Information Technology Security Evaluation** es un estándar internacional de evaluación de seguridad, creado originalmente en 1994 y de acceso público.

| Parte | Contenido |
| --- | --- |
| Parte 1 | Introducción |
| **Parte 2** | **Requisitos funcionales de seguridad comunes** (la más útil) |
| Parte 3 | Requisitos de aseguramiento comunes |

- La mayoría del software **no pasa** por una evaluación CC, porque suele ser cara y lenta (la hace un laboratorio externo).
- Aun así, la **Parte 2** es un catálogo de "funciones de seguridad que podrías necesitar". Sirve para descubrir requisitos que se te escaparían. Incluye un glosario para la terminología más técnica.

## Fuente de ideas: software similar

Si ya existe software que hace algo parecido a lo que construyes, **revisa sus funciones de seguridad**. Si están ahí es por algo, y es probable que tu sistema también las necesite.

## Ideas clave

- Las reglas de acceso se expresan como **sujeto → acción → objeto**.
- Define **casos de abuso y mal uso** temprano, y para cada uno, **cómo responde el sistema**.
- Decide **contra qué atacante** te defiendes; lo normal es un atacante típico o moderadamente hábil.
- Para descubrir requisitos: **Common Criteria (Parte 2)** y **software similar**.
