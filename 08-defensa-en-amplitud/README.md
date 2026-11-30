# 08 · Defensa en amplitud

No existe un **mecanismo mágico** que vuelva seguro un software. La seguridad hay que tenerla en cuenta **de forma continua** durante todo el desarrollo y el despliegue.

A este enfoque se le llama **defensa en amplitud** (*defense in breadth*): integrar la seguridad en **cada parte del proceso**, en lugar de tratarla como un paso aparte al final.

## La seguridad en cada fase del desarrollo

Todo desarrollo pasa por ciertos procesos. **Cada uno es una oportunidad** para reforzar la seguridad y reducir riesgos.

```
Requisitos → Diseño → Componentes → Implementación → Verificación → Despliegue
```

| Fase | Qué se hace | Qué aporta a la seguridad | Ejemplo |
| --- | --- | --- | --- |
| **1. Definir requisitos** | Identificar qué debe hacer el software | Saber qué **requisitos de seguridad** debe cumplir | ¿Hay datos que deban ser confidenciales? (ver [nota 02](../02-requisitos-de-seguridad/README.md)) |
| **2. Definir el diseño arquitectónico** | Dividir el problema en componentes que interactúan | Aplicar **principios de diseño seguro** para crear arquitecturas más fáciles de proteger (se ve más adelante en el curso) | Separar la API pública de los servicios internos |
| **3. Elegir componentes reutilizables** | Decidir qué paquetes y librerías usar | Evaluarlos con cuidado: **sus vulnerabilidades se vuelven tuyas**. Forman tu **cadena de suministro**: de dónde vienen y cómo llegan hasta ti | Revisar mantenimiento, popularidad y CVEs de un paquete de npm antes de instalarlo |
| **4. Implementar el código** | Escribir el código con cuidado | La mayoría de las vulnerabilidades de implementación siguen **patrones comunes**; si los conoces, los evitas | Consultas parametrizadas para evitar inyección SQL |
| **5. Verificar el software** | Escribir y ejecutar pruebas, usar analizadores | Probar la **seguridad**, no solo la funcionalidad; encontrar vulnerabilidades **antes que los atacantes** | Tests de Jest/Supertest que comprueban que un usuario no puede ver datos de otro |
| **6. Desplegar de forma segura** | Entregar el software a los usuarios | Que accedan a la **versión correcta**, con **valores por defecto seguros** y prácticas claras; que operarlo de forma segura sea **lo más simple posible** | Imagen de contenedor firmada, configuración segura por defecto, debug desactivado |

## Ejemplo de verificación de seguridad (Jest + Supertest)

```js
// Un test de seguridad, no solo de funcionalidad:
// un usuario autenticado NO debe poder ver la cotización de otro.
test('no permite ver cotizaciones ajenas', async () => {
  const res = await request(app)
    .get(`/cotizaciones/${cotizacionDeBob.id}`)
    .set('Authorization', `Bearer ${tokenDeAlice}`);

  expect(res.status).toBe(404);
});
```

## Cómo se combinan los procesos

Para construir software seguro hay que usar **todos** los procesos **juntos**.

### Dos errores comunes

| Error | Por qué es un problema |
| --- | --- |
| **Cascada estricta** (*waterfall*): todos los requisitos, luego todo el diseño, luego toda la implementación, luego la verificación | Parece ordenado y lógico, pero Winston W. Royce ya explicó en 1970 (*Managing the Development of Large Systems*) que seguir esa secuencia rígida es **muy arriesgado** en la mayoría de los casos |
| **Integrar al final**: desarrollar los componentes por separado y no probarlos juntos hasta terminar | Causa problemas serios para que los componentes funcionen entre sí |

En la práctica, los procesos corren **en paralelo** e intercambian información a medida que se aprende algo nuevo. Hay muchos enfoques (ágil, incremental, evolutivo, cascada) según el tamaño del equipo y la confiabilidad que se necesite. Los conceptos de seguridad del curso **aplican a cualquiera de ellos**.

### Prácticas y términos clave

| Práctica | Qué es |
| --- | --- |
| **Integración continua (CI)** | Integrar con frecuencia (desde cada pocos días hasta varias veces al día) el código que funciona en una rama principal compartida. Un **pipeline de CI** compila y ejecuta los tests automáticamente en cada integración |
| **Entrega continua (CD o CDE)** | Mantener la aplicación **siempre lista para producción** tras pasar los tests y controles de calidad automáticos, entregándola a un entorno similar a producción. **No** implica que se despliegue sin un paso de aprobación aparte |
| **Despliegue continuo (CD)** | Un paso más allá: despliega **automáticamente** a producción o a los entornos del cliente |
| **DevOps** | Coordinación y cooperación entre desarrollo (Dev) y operaciones (Ops), por ejemplo para acortar los tiempos de desarrollo y despliegue. Suele incluir entrega continua y puede incluir despliegue continuo |
| **DevSecOps** | DevOps que **integra específicamente la seguridad** en el desarrollo y la operación |
| **GitOps** | Una forma de despliegue continuo para aplicaciones *cloud native*: un **repositorio Git es la fuente de verdad** con la descripción declarativa de la infraestructura deseada, y un proceso automático hace que producción coincida con ese estado. Para desplegar, solo se actualiza el repositorio |

### Seguridad dentro de los pipelines

Todos estos enfoques dependen de **tests y controles de calidad automáticos**. Desde la seguridad, es clave **integrar herramientas de escaneo y análisis** en esos flujos:

- El pipeline de CI debe incluir herramientas que **busquen vulnerabilidades**, para detectar problemas temprano.
- Las herramientas más lentas pueden correr **en paralelo** o usarse como **"compuertas"** (*gates*) antes del despliegue.

```yaml
# Ejemplo mínimo: pipeline de CI con un paso de seguridad (GitHub Actions)
name: ci
on: [push, pull_request]
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
      - run: npm ci                          # instala exactamente lo del lock file
      - run: npm test                        # tests funcionales y de seguridad
      - run: npm audit --audit-level=high    # falla si hay vulnerabilidades altas
```

### Las herramientas solas no bastan

Las herramientas de seguridad **no entienden** la intención de tu diseño ni saben qué datos deben ser confidenciales. **No reemplazan** un buen diseño, la revisión de código ni el conocimiento de los fundamentos.

> *"A fool with a tool is still a fool"*: un tonto con una herramienta sigue siendo un tonto.

**Las herramientas no crean seguridad; la crean las personas y los procesos.** Las herramientas automáticas solo valen cuando van acompañadas de **diseño seguro, revisión y atención continua**.

### Mejora continua

Mejora **tanto el software como los procesos** con que lo desarrollas:

- Si un diseño o una API es **difícil de usar de forma segura**, haz que sea **fácil** de usar de forma segura.
- Busca formas de **endurecer** (*harden*) el software contra ataques.
- Ajusta la verificación: **añade herramientas** o **cambia la configuración** de las existentes para detectar problemas antes de que lleguen a los usuarios.

## Ideas clave

- **No hay un mecanismo mágico**: la seguridad es continua.
- **Defensa en amplitud** = integrar la seguridad en **todas** las fases, no dejarla para el final.
- Las 6 fases (**requisitos, diseño, componentes, implementación, verificación, despliegue**) son oportunidades para reducir riesgos.
- Pensar en la seguridad durante **todo el ciclo de vida** produce software más **confiable**.
- Evita la **cascada estricta** y la **integración al final**: los procesos corren en paralelo.
- **CI, CD, DevOps, DevSecOps y GitOps** dependen de la automatización; integra **escaneos de seguridad** en los pipelines.
- **Las herramientas no crean seguridad**: la crean las personas y los procesos.
- Mejora **continuamente** el software y los procesos.
