# 15 · Llamar a otros programas

> Parte 2 del curso: **implementación**.

Llamar a otros programas es donde el código seguro **se encuentra con el mundo real**: sistemas operativos, bases de datos, librerías y servicios externos. Este capítulo enseña a invocarlos **sin abrirle la puerta a los atacantes**:

- **Ataques de inyección**, sobre todo **inyección SQL** e **inyección de comandos del sistema operativo**: se evitan con **APIs más seguras**, **sentencias parametrizadas** y un manejo cuidadoso de la entrada.
- **Nombres de archivo y rutas seguros**, para evitar el **path traversal** (`../../etc/passwd`) y los problemas al **seguir enlaces** (*symlinks*).
- **Hábitos para integraciones seguras en producción**: buen **manejo de errores**, **logs resistentes a la manipulación** y patrones defensivos que reducen el riesgo de **denegación de servicio**.

## Introducción (David A. Wheeler)

Los programas reales **suelen llamar a otros programas**:

| Tipo de aplicación | A qué llama |
| --- | --- |
| **Del lado del servidor** | El **sistema operativo** o una **base de datos** |
| **Del lado del cliente** | El **navegador** que la ejecuta |

Este capítulo explica cómo hacerlo de forma segura, sobre todo cómo **contrarrestar los ataques de inyección** (inyección SQL e inyección de comandos del SO) y cómo **manejar correctamente nombres de archivo y rutas**.

### Objetivos

Al terminar el capítulo deberías poder:

- Explicar lo básico de **llamar a otros programas de forma segura**.
- Entender cómo **contrarrestar los ataques de inyección** (incluidas la inyección SQL y la de comandos del SO).
- Explicar el **manejo correcto de nombres de archivo y rutas**.

## Ideas clave

- Al llamar a otro programa (SO, BD, servicio), los datos no confiables pueden convertirse en **código**: usa APIs que separen datos y comandos (consultas parametrizadas, `execFile` en vez de `exec`).
- Rutas y nombres de archivo también son entrada peligrosa: path traversal y enlaces.
- Errores, logs y DoS también forman parte de una integración segura.
