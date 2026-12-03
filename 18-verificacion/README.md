# 18 · Verificación

> Parte 3 del curso: **verificación y temas más especializados**. Presenta: David A. Wheeler.

Este capítulo explica cómo **verificar la seguridad** del software:

- Las **limitaciones de las herramientas**.
- Qué significan el **análisis estático** y el **análisis dinámico**.
- Tipos comunes de herramientas que ayudan a mejorar la seguridad:
  - **escáneres de código de seguridad**, también llamados herramientas de **pruebas estáticas de seguridad de aplicaciones** (**SAST**, *static application security testing*);
  - ***fuzzers***;
  - **escáneres de aplicaciones web**.

## Enfoques de verificación: estático y dinámico

Las técnicas de verificación de software se agrupan en **dos categorías principales**, según **si se ejecuta o no el código** durante el proceso. Cada una ofrece una forma distinta de encontrar defectos y mejorar la fiabilidad.

| Categoría | Qué es | Ejemplos |
| --- | --- | --- |
| **Análisis estático** | Cualquier forma de verificar el software (incluido encontrar defectos) **sin ejecutarlo** | Herramientas que examinan el **código fuente** buscando vulnerabilidades (SAST: CodeQL, Semgrep, SonarQube); **personas leyendo el código** (revisión de código en un PR); *linters* como ESLint; el compilador de TypeScript |
| **Análisis dinámico** | Cualquier forma de verificar el software **ejecutándolo** con entradas concretas y **comprobando los resultados** | Las **pruebas tradicionales** (Jest, `node:test`, Supertest); el ***fuzzing*** (enviar **muchas entradas aleatorias** para ver si hace algo que no debería); escáneres web (DAST, como OWASP ZAP) |

- Algunos hablan de una tercera categoría, el **análisis híbrido**, que **combina ambos** (p. ej. IAST: un agente dentro de la app que observa el código mientras se ejecutan pruebas). Otros lo incluyen dentro del análisis **dinámico**.

```mermaid
flowchart LR
    V["Verificación"] --> E["Estático<br/>(sin ejecutar)"]
    V --> D["Dinámico<br/>(ejecutando)"]
    E --> E1["SAST / escáneres de código"]
    E --> E2["Revisión humana del código"]
    D --> D1["Pruebas tradicionales"]
    D --> D2["Fuzzing"]
    D --> D3["Escáneres web (DAST)"]
```

## Límites de las herramientas: falsos positivos y falsos negativos

Hay una larga historia de usar **detectores** para identificar situaciones graves, muchas sin relación con el software. Un **detector de humo**, por ejemplo, intenta detectar el humo de un incendio peligroso. Por desgracia, **ningún detector es perfecto**.

En seguridad usamos herramientas que intentan encontrar y reportar ciertos tipos de vulnerabilidades. Lo ideal sería que siempre reportaran **exactamente** lo que queremos y nada más; en la práctica, **casi nunca pasa**.

Una herramienta puede reportar algo o no, y ese reporte (o su ausencia) puede ser correcto o no. De ahí salen **cuatro posibilidades clásicas**:

| | **Reporte correcto** | **Reporte incorrecto** |
| --- | --- | --- |
| **Reporta un defecto** | **Verdadero positivo (TP)**: reportó correctamente un defecto real | **Falso positivo (FP)**: reportó un "defecto" que **no lo es** (*error de tipo I*) |
| **No reporta** | **Verdadero negativo (TN)**: correctamente no reportó nada porque no había defecto | **Falso negativo (FN)**: **no reportó un defecto que sí existe** (*error de tipo II*) |

Con el detector de humo:
- **TP**: suena y hay fuego. ✅
- **FP**: suena porque se quemó la tostada. Molesto, pero inofensivo.
- **TN**: no suena y no hay fuego. ✅
- **FN**: **no suena y hay fuego**. Peligroso.

### El equilibrio entre ambos

Suele haber un **compromiso** entre falsos positivos y falsos negativos:

- Una herramienta se puede diseñar o configurar para **reducir los falsos positivos** (menos reportes incorrectos), pero esa **menor sensibilidad** suele traer **más falsos negativos** (defectos que se escapan).
- Y al revés: muy sensible → encuentra más, pero con mucho **ruido** (y el equipo acaba ignorando las alertas).

```mermaid
flowchart LR
    A["Más sensible"] -->|"menos FN<br/>más FP (ruido)"| B["Equilibrio"]
    C["Menos sensible"] -->|"menos FP<br/>más FN (se escapan defectos)"| B
```

> Ninguna herramienta encuentra **todo**: que una herramienta no reporte nada **no demuestra** que el código sea seguro. Más detalles: NIST, *SATE V Report: Ten Years of Static Analysis Tool Expositions* (2018).

## Cómo añadir herramientas a un proyecto

La mejor forma de configurar las herramientas de seguridad depende de si el proyecto **ya existe** o **está empezando**:

| Situación | Configuración recomendada | Por qué |
| --- | --- | --- |
| **Proyecto existente** | **Limita mucho lo que reportan** y céntrate en las vulnerabilidades que más te preocupan. Cuando las resuelvas, **sube la sensibilidad** o **añade más herramientas** | Te da tiempo de **aprender a ajustar** la herramienta y entender sus resultados. **No tiene sentido detectar más problemas de los que puedes atender** (miles de alertas → nadie las mira) |
| **Proyecto nuevo** | Configúralas **muy sensibles** desde el principio | No te vas a ver **abrumado** por los reportes y recibes **feedback inmediato** de lo que pueden detectar |

```js
// Ejemplo con ESLint en un proyecto existente: empezar con pocas reglas como error
// y el resto como aviso; ir endureciendo con el tiempo.
rules: {
  'no-eval': 'error',            // lo crítico, desde ya
  'no-implied-eval': 'error',
  'eqeqeq': 'warn',              // lo demás, primero como aviso
}
```

### ¿Dónde se añaden?

**Como mínimo, en el *pipeline* de integración continua (CI).** Así cada cambio incremental se analiza una y otra vez y los problemas de seguridad se detectan **pronto** (en el *pull request*, no en producción).

```yaml
# GitHub Actions / Azure DevOps: cada PR pasa por SAST, SCA y pruebas
- run: npm ci
- run: npm run lint          # estático
- run: npm audit --audit-level=high   # SCA
- run: npm test              # dinámico
# + CodeQL / Semgrep como SAST
```

### Coste

- Algunas herramientas son **de código abierto (OSS)** y otras **propietarias**.
- Algunas propietarias son **caras**, pero si las usas para desarrollar **OSS**, muchas herramientas o servicios son **gratis** o tienen **grandes descuentos** (p. ej. CodeQL y Dependabot son gratis en repos públicos de GitHub).

## Ideas clave

- Verificar la seguridad combina análisis estático (sin ejecutar: SAST) y dinámico (ejecutando: fuzzing, escáneres web), conociendo los límites de cada herramienta.
- Estático = sin ejecutar (SAST, revisión de código, linters); dinámico = ejecutando con entradas y comprobando (pruebas, fuzzing, DAST); híbrido = ambos.
- Ningún detector es perfecto: TP, FP (alerta falsa, tipo I), TN y FN (defecto que se escapa, tipo II). Menos falsos positivos suele implicar más falsos negativos. Que una herramienta no encuentre nada no prueba que el código sea seguro.
- Proyecto existente: herramientas poco sensibles al principio y ir subiendo (no detectes más de lo que puedes arreglar); proyecto nuevo: muy sensibles desde el día uno. Ponlas al menos en el CI. Muchas herramientas son gratis para proyectos OSS.
