# 05 · Confianza y seguridad

Tres términos para razonar sobre confianza durante todo el curso. Todo sistema depende de confiar en algo; lo que separa un buen diseño de un diseño **seguro** es saber **dónde** poner esa confianza y **dónde** cuestionarla.

## Términos clave

| Término | Definición | En una frase |
| --- | --- | --- |
| **Confiable** (*trustworthy*) | Un componente que **merece** que se confíe en él para un propósito concreto | Es una **propiedad** del componente |
| **Confianza** (*trust*) | La **decisión** de depender de algo para un propósito | Es una **decisión** tuya |
| **Usuario no confiable** (*untrusted user*) | Un usuario en el que no confías por completo; cualquier dato que venga de él puede venir de un atacante | Todo lo que envía se trata con cuidado |

## La diferencia clave: confiable vs confianza

- **Confiable** describe al componente: *¿merece que confíe en él?*
- **Confianza** describe tu decisión: *¿voy a depender de él?*

Lo correcto es **confiar solo en lo que tiene evidencia suficiente de ser confiable**.

> Muchas vulnerabilidades nacen justo aquí: se **confía** en algo que en realidad **no es confiable**.

## Ejemplos

| Se confía en… | ¿Es confiable? | Qué puede salir mal |
| --- | --- | --- |
| Lo que envía el navegador (formularios, cookies, headers) | No: el usuario lo controla | IDOR, inyección, manipulación de cookies (como el `uid` del lab SecureBank) |
| Una validación hecha solo en el frontend | No: se salta con `curl` o Postman | Datos inválidos o maliciosos llegan al servidor |
| Una dependencia de npm sin revisar | No necesariamente | Ataque a la cadena de suministro |
| El propio servidor, después de validar | Sí, si la validación es correcta | — |

## Aplicado al código (Node.js)

```js
// ❌ Confía en el usuario: toma el rol del body
app.post('/users', (req, res) => {
  User.create(req.body);               // si el body trae role: 'admin', lo crea admin
});

// ✅ Trata al usuario como no confiable: solo acepta lo permitido y lo valida
app.post('/users', (req, res) => {
  const { name, email } = req.body;    // allowlist de campos
  if (typeof name !== 'string' || !isEmail(email)) return res.sendStatus(400);
  User.create({ name, email, role: 'user' });   // el rol lo decide el servidor
});
```

## Ideas clave

- **Confiable** es una propiedad; **confianza** es una decisión.
- Confía solo con **evidencia suficiente**.
- Trata **todo dato de un usuario no confiable** como si viniera de un atacante: valídalo en el servidor.
