# 07 · Gestión de riesgos

## La necesidad de gestionar riesgos

Un **riesgo** es un **problema potencial**: algo que todavía no ha pasado, pero podría pasar.

La clave para desarrollar software **suficientemente seguro** es **gestionar los riesgos de crear software inseguro antes de que se conviertan en problemas**.

## El riesgo cero no existe

Toda actividad implica riesgos, y es poco realista esperar que no haya ninguno. En el desarrollo de software aparecen por varias vías:

| Origen del riesgo | Ejemplo |
| --- | --- |
| **Errores propios** | Como desarrollador te vas a equivocar, y algunos errores pueden acabar siendo vulnerabilidades |
| **Inserción intencional** | Alguien puede intentar meter vulnerabilidades o código malicioso en tu software durante el desarrollo |
| **Dependencias** | Lo mismo puede pasar en el software del que dependes (librerías, paquetes, imágenes base) |
| **Límites de las defensas** | Hasta las técnicas más fuertes se apoyan en supuestos o solo eliminan **parte** de los riesgos |

## ¿Qué es la gestión de riesgos?

Según Douglas Hubbard (*The Failure of Risk Management*, 2009), gestionar riesgos consiste en:

1. **Identificar** los riesgos.
2. **Evaluarlos**.
3. **Priorizarlos**.
4. **Aplicar recursos** de forma coordinada y económica para **minimizar, monitorear y controlar** la probabilidad o el impacto de que ocurran.

## Los atacantes van a intentarlo

Uno de los riesgos principales es que **un atacante explote una vulnerabilidad y cause daño** a otros. No puedes impedir que lo intenten: si la gente empieza a usar tu software, **cuenta con que adversarios inteligentes intentarán atacarlo**.

Lo que sí puedes hacer:

- **Dificultar** que los ataques tengan éxito.
- **Reducir su impacto** cuando lo tengan.
- Tomar medidas durante **todo el desarrollo y el despliegue** para bajar los riesgos a un **nivel aceptable**.

Si el software es muy usado o soporta **sistemas críticos**, gestionar esos riesgos con cuidado es todavía más importante.

## Pensar en los riesgos desde el principio

> No esperes a que los riesgos ocurran para pensar en ellos: cuando ocurren, ya no son riesgos, **son problemas**.

Es **más fácil y más barato** atender un riesgo **antes** de que se convierta en problema. Diseñar pensando en el riesgo desde el inicio beneficia a:

| Beneficiado | Por qué |
| --- | --- |
| **El usuario** | Usa un software con menos vulnerabilidades |
| **Tu reputación profesional** | Entregas trabajo de calidad |
| **La confiabilidad del software** | Falla menos y se recupera mejor |
| **La confianza en tu organización** | Los clientes confían en lo que entrega |

## Ideas clave

- **Riesgo = problema potencial**; cuando ocurre, ya es un problema.
- **El riesgo cero no es realista**: siempre habrá errores, ataques y supuestos que pueden fallar.
- Gestionar riesgos = **identificar, evaluar, priorizar y aplicar recursos** para reducir su probabilidad o su impacto.
- No puedes evitar que te ataquen, pero sí **dificultar el éxito del ataque y reducir su impacto**.
- Atender los riesgos **desde el diseño** es más fácil y más barato.
