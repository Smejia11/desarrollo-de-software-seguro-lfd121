# 09 · Seguridad en operaciones

El software se desarrolla para **usarse**, así que también hay que mirar la seguridad desde el punto de vista de la **operación**.

Una organización **no debe suponer que siempre podrá proteger sus sistemas**: a veces los atacantes logran entrar.

## Las 5 funciones del NIST Cybersecurity Framework

El [NIST Cybersecurity Framework](https://www.nist.gov/cyberframework) (EE. UU.) define cinco funciones **simultáneas y continuas** para gestionar el riesgo de ciberseguridad en la operación:

| Función | Qué implica |
| --- | --- |
| **Identificar** (*Identify*) | Entender en la organización cómo gestionar el riesgo de ciberseguridad sobre sistemas, personas, activos, datos y capacidades |
| **Proteger** (*Protect*) | Desarrollar e implementar salvaguardas adecuadas para asegurar la prestación de los servicios críticos |
| **Detectar** (*Detect*) | Desarrollar e implementar actividades para identificar cuándo ocurre un evento de ciberseguridad |
| **Responder** (*Respond*) | Desarrollar e implementar actividades para actuar ante un incidente detectado |
| **Recuperar** (*Recover*) | Desarrollar e implementar actividades para mantener planes de resiliencia y restaurar las capacidades o servicios afectados por un incidente |

> Dato adicional: la versión 2.0 del marco (2024) agregó una sexta función, **Gobernar** (*Govern*). El curso trabaja con las cinco originales.

## La versión simplificada: proteger, detectar, responder

El curso usa una lista más corta de **tres funciones básicas**:

| Función básica | Incluye |
| --- | --- |
| **Proteger** | Identificar + Proteger |
| **Detectar** | Detectar |
| **Responder** | Responder + Recuperar |

## Ninguna función funciona sola

La seguridad necesita un **equilibrio** entre proteger, detectar y responder para ser resiliente.

| Si solo haces… | Qué pasa |
| --- | --- |
| **Proteger**, sin detectar ni recuperar | Un atacante que logre entrar puede hacer lo que quiera sin que te enteres |
| **Detectar o recuperar**, sin proteger | Pasas todo el tiempo detectando y recuperando, no avanzas, y pronto nadie confía en tu sistema |
| **Recuperar**, sin detectar | No sirve de mucho: a menudo no sabrás **cuándo** recuperar |

## Prevenir sale más barato

El curso se centra sobre todo en las **medidas de protección**, porque prevenir suele ser más barato que lidiar con los problemas después: *más vale prevenir que curar*.

Pero detectar y responder también son **necesarios**. Como mínimo, las aplicaciones grandes deberían incluir:

| Mecanismo | Apoya a | Ejemplo |
| --- | --- | --- |
| **Logging** (registro) | **Detectar** | Registrar inicios de sesión fallidos, cambios de permisos y errores de autorización |
| **Backups** (copias de seguridad) | **Responder / recuperar** | Copias periódicas de la base de datos, probadas con restauraciones reales |

## Ideas clave

- No supongas que siempre podrás impedir un ataque: **a veces entran**.
- NIST CSF: **identificar, proteger, detectar, responder, recuperar**, de forma simultánea y continua.
- Versión simplificada del curso: **proteger, detectar, responder**.
- **Ninguna función basta sola**: hace falta equilibrio.
- Prevenir es más barato, pero como mínimo hay que tener **logging** (para detectar) y **backups** (para recuperar).
