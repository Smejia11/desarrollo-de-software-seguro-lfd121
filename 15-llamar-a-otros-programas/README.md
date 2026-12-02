# 15 · Llamar a otros programas

> Parte 2 del curso: **implementación**.

Llamar a otros programas es donde el código seguro **se encuentra con el mundo real**: sistemas operativos, bases de datos, librerías y servicios externos. Este capítulo enseña a invocarlos **sin abrirle la puerta a los atacantes**:

- **Ataques de inyección**, sobre todo **inyección SQL** e **inyección de comandos del sistema operativo**: se evitan con **APIs más seguras**, **sentencias parametrizadas** y un manejo cuidadoso de la entrada.
- **Nombres de archivo y rutas seguros**, para evitar el **path traversal** (`../../etc/passwd`) y los problemas al **seguir enlaces** (*symlinks*).
- **Hábitos para integraciones seguras en producción**: buen **manejo de errores**, **logs resistentes a la manipulación** y patrones defensivos que reducen el riesgo de **denegación de servicio**.

## Ideas clave

- Al llamar a otro programa (SO, BD, servicio), los datos no confiables pueden convertirse en **código**: usa APIs que separen datos y comandos (consultas parametrizadas, `execFile` en vez de `exec`).
- Rutas y nombres de archivo también son entrada peligrosa: path traversal y enlaces.
- Errores, logs y DoS también forman parte de una integración segura.
