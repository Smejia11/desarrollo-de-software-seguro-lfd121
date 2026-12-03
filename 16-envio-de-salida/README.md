# 16 · Envío de salida

> Parte 2 del curso: **implementación**. Presenta: David A. Wheeler.

Este capítulo explica cómo **enviar la salida de forma segura**:

- Cómo contrarrestar los ataques de ***cross-site scripting*** (**XSS**).
- Cómo usar las **cabeceras HTTP de endurecimiento** (*hardening headers*).
- Cómo usar de forma segura los **sistemas de formato** (*format strings*, plantillas).

## Ideas clave

- La salida también es un punto de ataque: lo que envías al navegador u otro sistema puede convertirse en código (XSS).
