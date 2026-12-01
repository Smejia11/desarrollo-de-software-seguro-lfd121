# 13 · Validación de entrada

> Parte 2 del curso: **implementación**.

## Validar formatos de datos: JSON

### Por qué JSON es seguro por defecto

JSON **no tiene** la capacidad incorporada de declarar **entidades externas** ni **expresiones** que muchas herramientas intentarían ejecutar (algo que sí tienen otros formatos, como XML). Desde el punto de vista de la seguridad, eso es una **ventaja**.

Además, hay herramientas que **validan la sintaxis** de JSON fácilmente, muchas veces como parte de convertirlo a un formato interno útil (por ejemplo, `JSON.parse` o el middleware `express.json()`).

### Ir más allá: JSON Schema

Que un JSON tenga **sintaxis válida** no significa que tenga **los datos correctos**. Con **JSON Schema** puedes definir con precisión el **formato esperado** de los datos, y un validador comprueba que lo que llega **cumple esa estructura**:

- **Campos obligatorios**
- **Tipos de datos**
- **Restricciones de valores** (longitudes, rangos, patrones, valores permitidos)

> JSON es simple y seguro por defecto, pero **no te saltes la validación**: usa JSON Schema para imponer las reglas.

### Ejemplo en Express con Ajv

```js
const Ajv = require('ajv');
const addFormats = require('ajv-formats');

const ajv = new Ajv({ allErrors: true });
addFormats(ajv);

const cotizacionSchema = {
  type: 'object',
  required: ['placa', 'anioModelo', 'email'],
  additionalProperties: false,              // rechaza campos no esperados (evita mass assignment)
  properties: {
    placa:      { type: 'string', pattern: '^[A-Z]{3}[0-9]{3}$' },
    anioModelo: { type: 'integer', minimum: 1980, maximum: 2027 },
    email:      { type: 'string', format: 'email', maxLength: 254 },
    uso:        { type: 'string', enum: ['particular', 'publico'] },
  },
};

const validarCotizacion = ajv.compile(cotizacionSchema);

app.post('/cotizaciones', express.json({ limit: '10kb' }), (req, res) => {
  if (!validarCotizacion(req.body)) {
    return res.status(400).json({ errores: validarCotizacion.errors });
  }
  // aquí req.body ya cumple el esquema
});
```

| Regla del esquema | Qué evita |
| --- | --- |
| `required` | Peticiones incompletas |
| `type` | Que llegue un objeto o un array donde esperabas un número o un texto |
| `pattern`, `minimum`, `maximum`, `maxLength` | Valores fuera de rango o con formato inválido |
| `enum` | Valores que no están en la lista de permitidos |
| `additionalProperties: false` | Campos extra que no deberían aceptarse, como `isAdmin: true` |
| `express.json({ limit })` | Cuerpos gigantes que consuman memoria |

## Ideas clave

- JSON **no permite entidades externas ni expresiones ejecutables**: es seguro por defecto.
- Sintaxis válida ≠ datos válidos: usa **JSON Schema** para exigir campos, tipos y restricciones de valores.
- En Node, valida con **Ajv** (o el esquema de tu framework) y usa `additionalProperties: false` para rechazar campos inesperados.
