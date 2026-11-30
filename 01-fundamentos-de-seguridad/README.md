# 01 · Conceptos básicos de seguridad

Primer tema del curso: los objetivos que la seguridad protege (tríada CIA) y los controles que los hacen cumplir (AAA).

## Objetivos de seguridad (tríada CIA)

| Concepto | Definición | Pregunta clave | Ejemplo |
| --- | --- | --- | --- |
| **Confidencialidad** (*Confidentiality*) | Las lecturas deben estar autorizadas | ¿Quién puede **ver** esto? | Cifrado de datos, permisos de lectura |
| **Integridad** (*Integrity*) | Las modificaciones deben estar autorizadas | ¿Quién puede **cambiar** esto? | Firmas digitales, checksums |
| **Disponibilidad** (*Availability*) | El software sigue funcionando incluso mientras es atacado | ¿Sigue **accesible**? | Redundancia, backups, anti-DDoS |

## Controles de seguridad (AAA)

| Concepto | Definición | Pregunta clave | Ejemplo |
| --- | --- | --- | --- |
| **Identidad y autenticación** (*Identity & Authentication*) | Los usuarios deben declarar quiénes son y demostrarlo | ¿**Quién** eres? | Contraseña, MFA, biometría |
| **Autorización** (*Authorization*) | Determinar qué se le permite hacer a un usuario | ¿Qué **puedes hacer**? | Roles y permisos, control de acceso |
| **Auditoría** (*Auditing*) | Registrar los eventos importantes | ¿Qué **pasó**? | Logs de acceso, registro de cambios |

## Para no confundirlos

- **Confidencialidad = leer**; **integridad = modificar**.
- **Autenticación = quién eres**; **autorización = qué puedes hacer**. Primero te autenticas, después te autorizan.
- **CIA** son los objetivos (qué proteges); **AAA** son los controles (cómo lo logras).
- El cifrado no es parte de la tríada: es una herramienta que sirve sobre todo a la confidencialidad.

## Aplicado al desarrollo (Node.js)

```js
// Autenticación: ¿quién eres?
app.use(authenticate);              // valida el token/sesión y llena req.user

// Autorización: ¿qué puedes hacer?
app.delete('/accounts/:id', async (req, res) => {
  const account = await Account.findOne({ _id: req.params.id, ownerId: req.user.id });
  if (!account) return res.sendStatus(404);   // no existe o no es tuyo

  await account.deleteOne();

  // Auditoría: ¿qué pasó?
  logger.info({ event: 'account.deleted', accountId: account.id, by: req.user.id });
  res.sendStatus(204);
});
```
