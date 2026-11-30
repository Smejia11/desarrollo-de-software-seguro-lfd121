# 11 · Diseño seguro

En el diseño, las decisiones de seguridad pasan a ser **estructurales** en lugar de accidentales. Un buen diseño hace que el software sea más fácil de defender, más difícil de usar indebidamente y más resistente a los ataques.

## ¿Qué es el diseño?

El software no trivial hay que **dividirlo en componentes más pequeños** que trabajen juntos. Decidir **cómo** se divide el problema y **cómo** interactúan esos componentes es el **diseño** o **diseño arquitectónico**. El resultado de esas decisiones también se llama así.

- **Ejemplo:** estás diseñando cuando decides en qué clases y métodos se divide un problema, o en qué capas (controladores, servicios, repositorios).
- **Ojo:** aquí "diseño" significa diseño de **sistema o arquitectura**, no diseño de interfaz de usuario.

## El proceso de diseño

| Idea | Qué significa |
| --- | --- |
| **El diseño es iterativo** | No se hace una sola vez: es común implementar, darse cuenta de que el diseño no funciona y ajustarlo. Cada vez que replanteas cómo interactúan los componentes, estás rediseñando |
| **Evoluciona con la funcionalidad** | Cuando cambia lo que hace el software, suele tener que cambiar el diseño. Por eso el diseño seguro es un **proceso continuo**, no un evento único |
| **Mejores diseños, más seguridad** | Unos diseños son mejores que otros (más mantenibles, más rápidos…) y algunos son **más seguros**. No hay truco mágico, pero décadas de experiencia dejaron **principios de diseño** que ayudan a elegir bien |

## Principios de diseño seguro

Los **principios de diseño** son guías generalmente acertadas, basadas en la experiencia y la práctica: **reglas prácticas** (*rules of thumb*) para evitar rápido un mal diseño y orientarte hacia uno bueno.

Lo que **no** son:

- **No garantizan la seguridad**: ayudan a pensar, pero **no reemplazan pensar**.
- **No siempre aplican**: algunos no sirven en todas las situaciones.
- **A veces chocan entre sí**: por ejemplo, un principio pide mantener las cosas simples, pero puede que necesites más complejidad para lograr otra cosa.
- **En casos raros** puede haber buenas razones de seguridad para incumplir uno por completo.

> 🔑 **Concepto clave:** tu software será en general **más seguro** si piensas en los principios de diseño seguro e intentas aplicarlos. Son **sabiduría destilada**: tenlos en cuenta en cada decisión de diseño.

## Fronteras de confianza

Al diseñar hay que pensar en qué componentes **puedes confiar** (y cuánto) y en cuáles **no necesariamente**. La **frontera de confianza** (*trust boundary*) es simplemente el límite entre los componentes en los que confías y los que no.

Dónde está esa frontera **depende del tipo de software**:

| Tipo de software | En qué confías | En qué no confías | Dónde está la frontera |
| --- | --- | --- | --- |
| **Aplicación del lado del servidor** | El equipo, el sistema operativo y el runtime de contenedores donde corre | Los clientes externos (alguno puede estar controlado por un atacante) | **Entre el servidor y los clientes** |
| **App móvil** que habla con tu servidor | El servidor remoto que controlas | El canal de comunicación (cífralo con **TLS**), Internet en general y las **otras apps** del teléfono | **Entre tu app e Internet**, y **entre tu app y las otras apps** |

### La confianza no es absoluta

En la app móvil, probablemente confías en que el sistema operativo del teléfono funcionará para ese usuario, **pero ese usuario podría ser un atacante**. Por eso, **ciertos secretos nunca deben llegar a la app móvil**.

```js
// ❌ El secreto viaja dentro de la app móvil o del frontend: cualquiera puede extraerlo
const API_KEY_PROVEEDOR = 'sk_live_...';

// ✅ El secreto vive solo en el servidor (dentro de la frontera de confianza);
//    la app llama a tu backend y es el backend quien usa la clave
app.post('/cotizar', authenticate, async (req, res) => {
  const resultado = await proveedor.cotizar(req.body, { apiKey: process.env.PROVEEDOR_API_KEY });
  res.json(resultado);
});
```

> Los principios de diseño seguro empiezan por **conocer tu estructura y tus fronteras de confianza**.

## Ideas clave

- **Diseño** = dividir el software en componentes y decidir cómo interactúan (arquitectura, no interfaz).
- El diseño es **iterativo** y evoluciona con la funcionalidad: el diseño seguro es **continuo**.
- Los **principios de diseño seguro** son reglas prácticas: ayudan a pensar, **no garantizan** la seguridad, a veces no aplican y a veces chocan.
- **Frontera de confianza** = límite entre lo que confías y lo que no. En un servidor está entre el servidor y los clientes.
- **La confianza no es absoluta**: los secretos se quedan del lado confiable.
