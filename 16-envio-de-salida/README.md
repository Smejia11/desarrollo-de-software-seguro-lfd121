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

## Enviar la salida de forma segura

Tarde o temprano los programas envían **salida**: una respuesta a una petición, algo que se muestra al usuario, datos guardados en una base de datos o cualquier otra acción que devuelve un resultado.

Todo lo aprendido sobre **enviar información a otros programas** también aplica aquí: a menudo hay que **sanear, escapar y/o normalizar** la salida que devuelves al usuario.

> **Regla práctica:** muestra al usuario no confiable **la menor información posible**, sobre todo si tiene que ver con la seguridad.

### Pautas

| Pauta | Qué hacer | Por qué |
| --- | --- | --- |
| **Limitar la información antes de autenticar** | Da la mínima información antes del login; en especial, **no muestres el número de versión** (salvo que sea fácil de encontrar o sea la única instancia) | Si se descubre una vulnerabilidad en esa versión, quienes no actualicen **anuncian a los atacantes** que son vulnerables |
| **No revelar por qué falló el login** | Di que falló, **pero no por qué**: no digas que el usuario es incorrecto (salvo que los usuarios ya sean públicos). **Nunca** digas que la contraseña es "casi" correcta | Evita la **enumeración de usuarios**: es correcta o no lo es |
| **Ocultar las contraseñas por defecto** | En HTML, usa `type="password"` (cada carácter se muestra como un punto) | Evita que alguien detrás del usuario la vea (***shoulder-surfing***) o que se revele por accidente al grabar un vídeo |
| **Páginas separadas o botones para revelar** | Para información sensible en un formulario, usa una página aparte o un botón mostrar/ocultar; que **oculto** sea lo **predeterminado** | Mismo motivo: *shoulder-surfing* y revelación accidental |
| **Minimizar los comentarios en el código enviado** | Quita los comentarios del código que llega al usuario (en JavaScript, **minificar** ayuda) | Desperdician tráfico y pueden **revelar información sensible** |

```js
// ❌ Revela qué falló
return res.status(401).json({ error: 'El usuario no existe' });
// ✅ Mensaje genérico (y mismo tiempo de respuesta en ambos casos)
return res.status(401).json({ error: 'Usuario o contraseña incorrectos' });

// Express: no anunciar la tecnología/versión
app.disable('x-powered-by');
```

### Atacantes que frenan o rechazan la salida

El programa debe estar preparado para atacantes que **rechazan a propósito** la salida o la **aceptan muy lentamente**. Si no, pueden dejarlo **sin respuesta para los demás** solo con atascar la salida (p. ej. el ataque **Slowloris** o leer la respuesta byte a byte).

- Las implementaciones con **comunicación asíncrona** (como Node) son mucho menos vulnerables, pero **ninguna está a salvo**.
- Que el atacante no pueda **atascar el sistema** deteniendo o ralentizando su navegador, con una conexión TCP/IP intencionadamente lenta, etc. → **no le des una oportunidad fácil de DoS**.

**Consejos:**
- **Libera los bloqueos (*locks*) rápido**, idealmente **antes** de responder.
- Pon **tiempos límite (*timeouts*)** a las escrituras de red.
- **Mide el tiempo desde el inicio** del intento: está bien **cortar a mitad** si va sospechosamente lento.

```js
const server = app.listen(3000);
server.headersTimeout = 10_000;   // tiempo máximo para recibir las cabeceras
server.requestTimeout = 30_000;   // tiempo máximo para la petición completa
server.keepAliveTimeout = 5_000;
```

### Seguir las convenciones del sistema

Sigue las **convenciones** del sistema que usas, porque otros componentes dependen de ellas. En la web:

- **`GET` y `HEAD` no deben hacer cambios permanentes por sí solos**: solo **obtienen** información. Un `GET` se puede provocar con un **simple clic en un enlace** (o una etiqueta `<img src>` en otra web), así que no debe implicar nada permanente como **comprar o vender**.
- Para cambios permanentes usa **`POST`, `PUT` y `DELETE`**.
- HTTP **no puede obligarte**, pero es la convención estándar y muchas herramientas la asumen (cachés, precargas del navegador, rastreadores).

```js
app.get('/cuenta/:id/eliminar', borrar);   // ❌ un enlace o un <img> basta para borrar
app.delete('/cuenta/:id', borrar);         // ✅
```

### Decirle al receptor cómo interpretar la salida

Indica **exactamente cómo interpretar** la salida. Si no, cuando incluya datos del atacante, este podría engañar al receptor para que la interprete mal. Es muy común en aplicaciones web:

- **Declara claramente el tipo MIME** de los datos. Los navegadores pueden adivinarlo, pero **se equivocan** (*MIME sniffing*; se evita con `X-Content-Type-Options: nosniff`).
- **Declara claramente la codificación de caracteres.** ¡No dejes que el receptor la **adivine**! Si el navegador tiene que adivinar, el atacante puede provocar una suposición errónea y acabar en un ataque. Para HTML, normalmente **UTF-8**:
  - lo mejor es la opción **`charset` de la cabecera HTTP** (suele ser una simple configuración);
  - si no puedes controlarla, inclúyela en el `<head>` del HTML:

```html
<meta http-equiv="Content-Type" content="text/html; charset=UTF-8">
```

```js
res.type('application/json; charset=utf-8');   // Express: res.json() ya lo hace
```

En general, a menudo hay que **escapar la salida** para que ningún dato influido por un atacante pueda convertirse en un ataque. Una de las vulnerabilidades web más comunes, el **Cross-Site Scripting (XSS)**, trata justamente de **no enviar la salida correctamente**, en particular de **no escaparla bien**. Es el tema de la siguiente lección.

## Ideas clave

- La salida también es un punto de ataque: lo que envías al navegador u otro sistema puede convertirse en código (XSS).
- Muestra lo mínimo al usuario no confiable: sin versión antes del login, sin decir por qué falló el login, contraseñas ocultas, sin comentarios en el código enviado.
- Protégete de clientes lentos (timeouts, libera locks antes de responder), respeta que GET/HEAD no cambian nada, y declara siempre el tipo MIME y el charset (UTF-8).
