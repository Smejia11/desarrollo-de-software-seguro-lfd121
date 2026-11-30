# 02 · Requisitos de seguridad

Para construir software primero hay que saber qué debe hacer. Los requisitos de seguridad se definen al principio, porque orientan el diseño y la implementación.

## ¿Qué es un requisito?

Un **requisito** es lo que un producto o servicio necesita hacer o cumplir. En este curso cuentan como requisitos:

- Lo que exige una **ley o regulación**.
- Lo que es **importante para los clientes o usuarios**.

Cuando el software se desarrolla por encargo, los requisitos suelen estar documentados en algún lugar.

## Leyes y regulaciones

Algunos sistemas tienen que cumplir normas especiales porque una vulnerabilidad en ellos puede causar daños graves:

| Sector | Por qué es crítico |
| --- | --- |
| Salud | Puede afectar la vida o la privacidad de los pacientes |
| Finanzas | Puede causar pérdidas económicas o fraude |
| Defensa / militar | Puede afectar la seguridad nacional |

Vender software en varios países o jurisdicciones también puede sumar obligaciones legales. Todo esto cuenta como requisito.

## Dónde viven los requisitos

Los requisitos no siempre están en un único documento formal. También aparecen en:

- Los **issue trackers** (Jira, GitHub Issues, Azure DevOps).
- Las **conversaciones con usuarios**.

## Buena práctica

Aunque el proyecto sea pequeño y no haya nada escrito, conviene **registrar en un solo lugar los requisitos de seguridad de alto nivel**. Así:

- Cualquier persona que modifique o use el software entiende sus objetivos de seguridad.
- Las decisiones de diseño e implementación posteriores quedan alineadas con esos objetivos.

## Ejemplo: requisitos de alto nivel de una API

```markdown
# Requisitos de seguridad — API de cotización de seguros

- Solo los usuarios autenticados pueden crear o consultar cotizaciones.
- Cada usuario solo puede ver y modificar sus propias cotizaciones.
- Los datos personales se transmiten solo por HTTPS y se almacenan cifrados.
- Las contraseñas se guardan con un hash lento (Argon2 o bcrypt).
- Toda acción sensible (crear, modificar o eliminar) queda registrada en logs de auditoría.
- Se cumple la Ley 1581 de 2012 (protección de datos personales en Colombia).
```

Cada línea se puede rastrear hasta un objetivo CIA o un control AAA de la [nota 01](../01-fundamentos-de-seguridad/README.md).

## Ideas clave

- Los requisitos de seguridad se definen **al inicio**, no al final.
- Las leyes, regulaciones y necesidades de los usuarios **también son requisitos**.
- Si no están escritos, **escríbelos**: aunque sea un archivo `SECURITY.md` en el repo.
