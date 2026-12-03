# 16 · Envío de salida

> Parte 2 del curso: **implementación**. Presenta: David A. Wheeler.

Este capítulo explica cómo **enviar la salida de forma segura**:

- Cómo contrarrestar los ataques de ***cross-site scripting*** (**XSS**).
- Cómo usar las **cabeceras HTTP de endurecimiento** (*hardening headers*).
- Cómo usar de forma segura los **sistemas de formato** (*format strings*, plantillas).

### Objetivos

Al terminar el capítulo deberías poder:

- Explicar cómo **enviar la salida de forma segura**.
- Explicar cómo **contrarrestar los ataques XSS** (*cross-site scripting*).
- Usar las **cabeceras HTTP de endurecimiento**, incluida la **CSP** (*Content Security Policy*).
- Explicar cómo **prevenir otras vulnerabilidades comunes de salida** en aplicaciones web.
- Entender cómo usar de forma segura las **cadenas de formato** (*format strings*) y las **plantillas**.
- Entender cómo abordar **otras vulnerabilidades comunes relacionadas con la salida**.

## Ideas clave

- La salida también es un punto de ataque: lo que envías al navegador u otro sistema puede convertirse en código (XSS).
