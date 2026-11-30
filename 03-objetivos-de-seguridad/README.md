# 03 · Objetivos comunes de seguridad

Una forma práctica de definir los requisitos de seguridad de un sistema es recorrer cada objetivo de seguridad y cada función de apoyo, y preguntarse cómo se aplica a la información que maneja el software.

Juntos forman la **postura de seguridad**: ayudan a decidir **qué proteger**, **cómo protegerlo** y **cómo responder** cuando algo falla.

## Objetivos de seguridad

| Objetivo | Lema | Preguntas para sacar requisitos |
| --- | --- | --- |
| **Confidencialidad** | Ninguna lectura no autorizada | ¿Qué datos son sensibles o personales? ¿Quién puede verlos? ¿Hay que cifrarlos en tránsito y en reposo? |
| **Integridad** | Ninguna modificación no autorizada | ¿Quién puede crear, cambiar o borrar cada dato? ¿Cómo detecto un cambio indebido? |
| **Disponibilidad** | Sigue funcionando aunque lo ataquen | ¿Cuánto tiempo puede estar caído? ¿Qué pasa ante muchas peticiones o un DDoS? ¿Hay backups? |
| **No repudio** | Poder demostrar que alguien hizo algo | ¿Qué acciones necesitan prueba de quién las hizo? (pagos, firmas, aprobaciones) |

## Funciones de apoyo

| Función | Qué hace | Preguntas para sacar requisitos |
| --- | --- | --- |
| **Identidad y autenticación (I&A)** | Confirmar quién es el usuario | ¿Cómo inicia sesión? ¿Hace falta MFA? ¿Cómo se recupera una cuenta? |
| **Autorización** | Decidir qué puede hacer cada usuario | ¿Qué roles hay? ¿Qué puede hacer cada uno? ¿Cada usuario solo ve lo suyo? |
| **Auditoría / registro** | Dejar constancia de los eventos importantes | ¿Qué eventos se registran? ¿Por cuánto tiempo? ¿Quién revisa los logs y quién puede alterarlos? |

## Concepto nuevo: no repudio

El **no repudio** impide que alguien niegue después haber hecho una acción. No basta con saber que *ocurrió*: hay que poder **demostrar quién la hizo**.

- **Ejemplo:** un cliente aprueba una transferencia y luego dice "yo no fui". Con no repudio hay pruebas de que sí fue él.
- **Cómo se logra:** firmas digitales, autenticación fuerte y registros de auditoría protegidos contra modificaciones.
- **Relación con otros conceptos:** se apoya en la autenticación (saber quién es) y en la auditoría (registrar qué hizo), y además exige que esa evidencia no se pueda alterar.

## Ejemplo: de los objetivos a los requisitos

Para una API de cotización de seguros:

| Objetivo o función | Requisito derivado |
| --- | --- |
| Confidencialidad | Los datos personales del asegurado viajan por HTTPS y se guardan cifrados |
| Integridad | Una cotización emitida no se puede modificar; los cambios generan una nueva versión |
| Disponibilidad | La API responde aunque haya picos de carga (rate limiting y escalado horizontal) |
| No repudio | La aceptación de una póliza queda firmada con la identidad del usuario y la fecha |
| I&A | Los usuarios inician sesión con MFA |
| Autorización | Un intermediario solo ve las cotizaciones de sus propios clientes |
| Auditoría | Toda emisión, modificación o anulación queda en un log que la aplicación no puede borrar |

## Ideas clave

- Los requisitos de seguridad salen de **aplicar cada objetivo a tus datos concretos**.
- **CIA + no repudio** son los objetivos; **I&A, autorización y auditoría** son las funciones que los soportan.
- El **no repudio** necesita evidencia que **no se pueda alterar**.
