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

## Ideas clave

- **No hay un mecanismo mágico**: la seguridad es continua.
- **Defensa en amplitud** = integrar la seguridad en **todas** las fases, no dejarla para el final.
- Las 6 fases (**requisitos, diseño, componentes, implementación, verificación, despliegue**) son oportunidades para reducir riesgos.
- Pensar en la seguridad durante **todo el ciclo de vida** produce software más **confiable**.
