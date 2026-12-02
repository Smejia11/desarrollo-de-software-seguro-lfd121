# 14 · Procesamiento seguro de datos

> Parte 2 del curso: **implementación**. Presenta: David A. Wheeler.

Después de validar la entrada, hay que **procesar los datos con la seguridad en mente**. Este capítulo cubre:

- **Tratar los datos no confiables como peligrosos**, incluso después de validarlos.
- **Evitar credenciales por defecto y credenciales escritas en el código** (*hard-coded*).
- **Evitar problemas de seguridad de memoria**, como los desbordamientos de búfer (*buffer overflows*).
- **Evitar el comportamiento indefinido** (*undefined behavior*).

## Ideas clave

- Validar la entrada no basta: los datos de origen no confiable siguen siendo peligrosos mientras se procesan.
- Nada de contraseñas por defecto ni secretos dentro del código fuente.
- Los errores de memoria (como los *buffer overflows*) y el comportamiento indefinido son fuentes clásicas de vulnerabilidades.
