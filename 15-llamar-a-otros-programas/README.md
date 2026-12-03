# 15 · Llamar a otros programas

> Parte 2 del curso: **implementación**.

Llamar a otros programas es donde el código seguro **se encuentra con el mundo real**: sistemas operativos, bases de datos, librerías y servicios externos. Este capítulo enseña a invocarlos **sin abrirle la puerta a los atacantes**:

- **Ataques de inyección**, sobre todo **inyección SQL** e **inyección de comandos del sistema operativo**: se evitan con **APIs más seguras**, **sentencias parametrizadas** y un manejo cuidadoso de la entrada.
- **Nombres de archivo y rutas seguros**, para evitar el **path traversal** (`../../etc/passwd`) y los problemas al **seguir enlaces** (*symlinks*).
- **Hábitos para integraciones seguras en producción**: buen **manejo de errores**, **logs resistentes a la manipulación** y patrones defensivos que reducen el riesgo de **denegación de servicio**.

## Introducción (David A. Wheeler)

Los programas reales **suelen llamar a otros programas**:

| Tipo de aplicación | A qué llama |
| --- | --- |
| **Del lado del servidor** | El **sistema operativo** o una **base de datos** |
| **Del lado del cliente** | El **navegador** que la ejecuta |

Este capítulo explica cómo hacerlo de forma segura, sobre todo cómo **contrarrestar los ataques de inyección** (inyección SQL e inyección de comandos del SO) y cómo **manejar correctamente nombres de archivo y rutas**.

### Objetivos

Al terminar el capítulo deberías poder:

- Explicar lo básico de **llamar a otros programas de forma segura**.
- Entender cómo **contrarrestar los ataques de inyección** (incluidas la inyección SQL y la de comandos del SO).
- Explicar el **manejo correcto de nombres de archivo y rutas**.

## Llamar a otros programas de forma segura

Casi ningún programa es autosuficiente: todos llaman a otros. Por ejemplo:

- **programas locales** del sistema operativo;
- **librerías** del propio lenguaje;
- **paquetes** de repositorios como **npm**, PyPI o Maven;
- **servicios en red** mediante **APIs REST o GraphQL**, recibiendo **JSON o XML**.

Y casi todos esos programas llaman a su vez a otros: al usar una librería de terceros dependes de mucha **infraestructura "oculta"**.

Hay que tener cuidado con **qué programas eliges confiar** y **cómo los gestionas** (registrarlos, actualizarlos), y luego con **cómo los usas**. Si un programa **se sabe inseguro** y la seguridad importa, **no lo uses**. El verdadero reto es usar con seguridad los que **no se sabe** que sean inseguros.

### Buenas prácticas

| Práctica | Qué significa | Ejemplo |
| --- | --- | --- |
| **Limitar privilegios** | Si es relativamente fácil limitar los privilegios de lo que llamas, hazlo. Si un atacante logra entrar, el daño será menor y le costará más ir más lejos (**mínimo privilegio**) | Base de datos: dale al usuario de la app solo los permisos necesarios con `GRANT` (p. ej. solo `SELECT` e `INSERT` en ciertas tablas) |
| **Llamar solo con valores válidos** | Si la rutina espera un número de 0 a 9, que sea imposible que un atacante envíe 50. Es más fácil en teoría que en la práctica (los límites no siempre están documentados); si conoces un límite, compruébalo o escribe el programa para que se cumpla siempre | Validar un `limit` de paginación antes de pasarlo a la consulta |
| **Preferir rutinas fáciles de usar con seguridad** | Si una rutina es difícil de usar con seguridad y hay otra forma de hacer la tarea que es más fácil de usar con seguridad, usa esa | `JSON.parse()` en vez de `eval()` para procesar JSON |

### Señales de alerta: rutinas difíciles de usar con seguridad

1. **Ejecuta cualquier programa que le envíes**, y parte de lo que envías puede venir del atacante. Nombres como `eval()`, `exec()`, `execute()` o `system()` tienen muchas papeletas.
2. **Te obliga a concatenar strings constantes con datos del atacante**. Normalmente hay que **escapar** esos datos, y es muy fácil equivocarse escapando a mano.
3. **Su formato de entrada se describe con una especificación de lenguaje** (como la forma de Backus-Naur, BNF): el análisis y la validación se vuelven complejos y dejan espacio a vulnerabilidades sutiles.
4. **Se diseñó para que la use una persona**, no un programa: puede no manejar bien la entrada automatizada.

Se pueden usar con seguridad, y a veces no queda otra, pero si puedes evitarlas tu programa será **más seguro y más fácil de mantener**. Si no puedes evitarlas, **envuélvelas** en funciones especiales (*wrappers*) que las hagan más fáciles de usar con seguridad.

```js
// ❌ eval para JSON: ejecuta cualquier código que mande el atacante
const data = eval('(' + body + ')');
// ✅ JSON.parse solo interpreta datos
const data = JSON.parse(body);

// ❌ exec: pasa por una shell, el atacante puede añadir "; rm -rf /"
exec(`convert ${archivo} salida.png`);
// ✅ execFile: sin shell, los argumentos van separados
execFile('convert', [archivo, 'salida.png']);

// ❌ concatenar SQL
db.query(`SELECT * FROM users WHERE email = '${email}'`);
// ✅ consulta parametrizada
db.query('SELECT * FROM users WHERE email = $1', [email]);
```

## Metacaracteres e inyección

¿Por qué algunas rutinas son difíciles de usar con seguridad? Porque muchas aceptan **lenguajes con metacaracteres**: caracteres que **cambian cómo se interpretan otros caracteres** en lugar de ser datos.

- Ejemplo: la **comilla doble `"`** es metacarácter en SQL y en la shell (también `'`, `;`, `|`, `$`, `` ` ``…).
- Si hay una **especificación de lenguaje**, casi seguro hay metacaracteres.
- Son muy flexibles y no son problema **si toda la entrada es confiable**. Si parte de los datos puede venir de un atacante, hay que extremar las precauciones.

Si un atacante puede meter metacaracteres en la entrada y **no se escapan exactamente bien**, cuando un **intérprete** lea esa entrada suelen aparecer vulnerabilidades graves y fáciles de explotar: los **ataques de inyección**.

> Una vulnerabilidad de inyección ocurre cuando un programa **acepta datos del atacante** y se los **pasa incorrectamente a un intérprete de comandos**.

```mermaid
flowchart TD
    A["CWE-74: Inyección<br/>(neutralización incorrecta de elementos especiales)"] --> B["CWE-94: Inyección de código"]
    A --> C["CWE-77: Inyección de comandos"]
    A --> D["CWE-89: Inyección SQL"]
    A --> E["CWE-78: Inyección de comandos del SO"]
```

| Fuente | Posición |
| --- | --- |
| OWASP Top 10 "Injection" | **#1** en 2017, **#3** en 2021 (y A05 en 2025) |
| CWE-94 (inyección de código) | #28 en el Top 25 de 2021, #18 en 2019 |
| CWE-77 (inyección de comandos) | #25 en 2021 |

### Tres formas de enviar datos de forma segura

| Método | Qué hace |
| --- | --- |
| **Sanear** (*sanitizing*) | **Quitar** los caracteres ilegales o potencialmente maliciosos (normalmente metacaracteres) |
| **Escapar** (*escaping*) | **Modificar** caracteres (incluidos algunos metacaracteres) para que no se interpreten mal |
| **Normalizar** (*normalizing*) | Pasar los datos a un **formato común** (y, como efecto secundario, evitar que causen un problema) |

**Usa librerías y APIs bien probadas** que hagan esto por ti: suelen ser más fáciles de usar con seguridad que hacerlo tú mismo.

### Lo que sigue

Los problemas más frecuentes son enviar datos no confiables a:

1. una **base de datos** → **inyección SQL**;
2. un **intérprete de comandos del sistema operativo** → **inyección de comandos del SO**.

Si entiendes estos dos casos, es mucho más fácil manejar otros intérpretes (por ejemplo **LDAP**).

## Inyección SQL

La mayoría de las bases de datos tienen un **lenguaje** para hacer consultas arbitrarias y muchas otras operaciones (crear, modificar…). **SQL** es el más común, y otros lenguajes de bases de datos se le parecen. Todos tienen **metacaracteres**.

Cuando un atacante mete metacaracteres en un comando de base de datos para causar un problema de seguridad, se llama **ataque de inyección SQL** (y la debilidad, **vulnerabilidad de inyección SQL**, abreviada **SQLi**). En la práctica se llama así aunque el lenguaje no sea SQL (p. ej. MongoDB → "inyección NoSQL"). Si sabes contrarrestarla en SQL, es fácil generalizar a otros.

### Ejemplo vulnerable (Java)

```java
String QueryString = "select * from authors where lastname = '" +
    search_lastname + "';";                    // CÓDIGO VULNERABLE
rs = statement.executeQuery(QueryString);      // CÓDIGO VULNERABLE
```

- Si `search_lastname` es `Fred` → `select * from authors where lastname='Fred';` ✅ consulta razonable.
- Pero cumple **las señales de alerta**: **concatena strings** (con datos que probablemente vienen del atacante) y hace algo llamado **"execute"**.
- Si el atacante envía `Fred' OR 'a'='a` → `select * from authors where lastname='Fred' OR 'a'='a';`
  - `'a'='a'` **siempre es verdad** → el atacante obtiene **toda la tabla**.
  - Según el caso, también podría **modificar o borrar datos**.

```mermaid
flowchart LR
    A["Entrada: Fred' OR 'a'='a"] --> B["Concatenación"]
    B --> C["WHERE lastname='Fred' OR 'a'='a'"]
    C --> D["Condición siempre verdadera<br/>→ devuelve todos los registros"]
```

La comilla `'` del atacante **cierra el string** antes de tiempo, y lo que sigue se interpreta como **código SQL** en lugar de como dato: el atacante inyecta comandos nuevos o modificados.

### Muchos metacaracteres, y cambian según la base de datos

Hay muchas formas de provocar una inyección SQL: **comillas simples** (rodean texto constante), **punto y coma** (separa comandos), **`--`** (comentario)… y la lista no está completa: cada sistema de BD interpreta los caracteres a su manera (la comilla doble suele ser metacarácter, pero con significados distintos), e incluso cambian entre **versiones o configuraciones** del mismo sistema.

- Una lista de caracteres "malos" sería una **lista negra** (*denylist*): mala idea.
- Una lista blanca de caracteres seguros y escapar el resto es posible, pero **muy difícil de hacer bien en SQL**.

### No concatenes strings para crear consultas

**Es inseguro por defecto.** Y eso incluye cualquier mecanismo que solo pegue texto:

| Lenguaje | Mecanismo igual de peligroso |
| --- | --- |
| Python | *f-strings* `f'{year}-{month}'` y `.format()` |
| **JavaScript** | **template strings** `` `${year}-${month}` `` |
| PHP | interpolación `"${year}-${month}"` |
| Ruby | interpolación `"#{year}-#{month}"` |
| Go | plantillas de strings |
| Cualquiera | cualquier otro lenguaje de plantillas o formato basado en texto |

Todos son **peligrosos por defecto** para construir comandos SQL.

### Escapar cada valor a mano: mala idea

```java
String QueryString = "select * from authors where lastname = '" +
    sql_escape(search_lastname) + "';";   // MALA IDEA
```

El fallo de fondo: **lo inseguro es lo que pasa por defecto**. Si hay que acordarse de llamar a la función de escape **cada vez** que se usa un dato no confiable, y hay muchos usos, **tarde o temprano alguien se olvida**, al principio o en un cambio posterior. La experiencia demuestra que **el error va a ocurrir**.

### Caso real: Heartland Payment Systems (2007-2008)

| | |
| --- | --- |
| **Víctima** | Heartland, que procesaba **100 millones** de transacciones con tarjeta al mes para **175.000 comercios** |
| **Ataque** | A finales de 2007, una **inyección SQL** permitió insertar código en los scripts web de la **página de login** |
| **Después** | Instalaron un *sniffer* (programa espía) que capturó los datos de las tarjetas durante varios meses de 2008 |
| **Consecuencias** | Perdió temporalmente el cumplimiento de **PCI DSS** (imprescindible para su negocio) y pagó unos **145 millones de dólares** en compensaciones por pagos fraudulentos |

> Inyección SQL: [CWE-89](https://cwe.mitre.org/data/definitions/89.html), **#6** del CWE Top 25 en 2021 y en 2019. Como caso de inyección, forma parte del **#1** del OWASP Top 10 de 2017.

## La solución: sentencias parametrizadas y preparadas

Casi todos los lenguajes tienen al menos una librería que soporta **sentencias parametrizadas** (*parameterized statements*) y/o **sentencias preparadas** (*prepared statements*). La consulta se escribe con **marcadores** (`?`, `$1`, `:nombre`) y los datos se envían **por separado**: el motor nunca los interpreta como SQL.

| Ventaja | Por qué |
| --- | --- |
| **Más simple y fiable** | La librería se encarga de manejar los datos por ti, así que es más fácil de usar y mucho más probable que esté bien |
| **Más fácil de mantener** | El código queda más limpio y legible |
| **Compatible con distintos motores SQL** | Muchas librerías absorben automáticamente las diferencias de sintaxis entre sistemas de bases de datos |

```java
// Java (JDBC): sentencia preparada
PreparedStatement ps = conn.prepareStatement(
    "select * from authors where lastname = ?");
ps.setString(1, search_lastname);   // "Fred' OR 'a'='a" se busca como texto literal
ResultSet rs = ps.executeQuery();
```

```js
// Node + PostgreSQL (pg)
await db.query('SELECT * FROM authors WHERE lastname = $1', [lastname]);

// Node + MySQL (mysql2)
await db.execute('SELECT * FROM authors WHERE lastname = ?', [lastname]);

// MongoDB (Mongoose): no hay SQL, pero hay que forzar el tipo para evitar {"$ne": ""}
await Author.find({ lastname: String(lastname) }); // o rechazar si no es string
```

Lo seguro pasa a ser **lo que ocurre por defecto**: menos errores peligrosos, código más claro y más compatible.

### Ejemplos en distintos lenguajes

Están disponibles en casi todas partes; lo que cambia es la API y la **sintaxis de los marcadores** según el lenguaje, la librería y la base de datos.

| Lenguaje | Librería | Marcador | Ejemplo |
| --- | --- | --- | --- |
| **Python** | Librerías que siguen la **PEP 249** (DB-API 2.0); su atributo `paramstyle` indica la sintaxis | `?` en `sqlite3` | `cur.execute("insert into test(d, ts) values (?, ?)", (today, now))` |
| **Go** | Paquete estándar `database/sql` | `?` | `rows, err := db.Query("SELECT * FROM album WHERE artist = ?", artist)` |
| **Node/JS** | `node-postgres` (`pg`) | `$1`, `$2`… | ver abajo |
| **C** | `libpq` de PostgreSQL | `$1`, `$2`… | ver abajo |

```js
// node-postgres (interfaz con callback)
const text = 'INSERT INTO users(name, email) VALUES($1, $2) RETURNING *';
const values = ['brianc', 'brian.m.carlson@gmail.com'];
client.query(text, values, (err, res) => { /* ... */ });
```

**C con libpq (PostgreSQL)**

| Función | Qué hace | ¿Segura con datos no confiables? |
| --- | --- | --- |
| `PQexec` | Ejecuta directamente un comando que es un único string | ❌ Si concatenas datos |
| `PQexecParams` | **Sentencia parametrizada**: marcadores `$1`, `$2`… y los valores van como parámetros aparte en la misma llamada | ✅ |
| `PQprepare` + `PQexecPrepared` | **Sentencia preparada**: `PQprepare` envía la plantilla a la BD para prepararla; luego `PQexecPrepared` pasa los valores y la ejecuta | ✅ |

> **Distinta sintaxis, misma protección:** sea cual sea el lenguaje o la base de datos, todas logran lo mismo: **mantener los datos no confiables separados del SQL ejecutable**.

Más ejemplos para muchos lenguajes y frameworks: [OWASP Query Parameterization Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Query_Parameterization_Cheat_Sheet.html) y [Bobby Tables](https://bobby-tables.com/).

## ¿Dónde se procesan los parámetros? Lado de la BD vs. lado de la aplicación

Un detalle importante y sutil de las sentencias parametrizadas es **dónde se procesan los parámetros**:

| | **Lado del DBMS** (*server-side*) | **Lado de la aplicación** (*client-side*) |
| --- | --- | --- |
| Quién hace el trabajo | La propia **base de datos** | Una **librería** dentro de tu aplicación |
| Cómo | Recibe la plantilla y los datos por separado | Inserta **caracteres de escape** en el texto y envía un único string |
| Seguridad | ✅ **Lo mejor** | ⚠️ Mejor que escapar a mano, pero puede fallar |
| Facilidad | Más trabajo de implementar | Más fácil de implementar (por eso varias librerías lo usan) |

**Por qué el lado del DBMS es más seguro:**
- Conoce las **reglas de escape actuales** y puede usar mecanismos eficientes en vez de insertar caracteres de escape.
- Conoce las **codificaciones de caracteres** y los **tipos de datos** esperados.
- Su código suele estar **revisado por expertos en seguridad**.

### Cómo puede fallar el lado de la aplicación

La librería puede **interpretar la entrada de forma distinta** a la base de datos:

1. Está pensada para **otra versión** del DBMS, con otra lista de caracteres que escapar.
2. Interpreta o escapa mal los **caracteres multibyte** (ver los *exploits* multibyte de PHP/MySQL).
3. Parametriza **tipos complejos** (arrays, objetos, diccionarios). No analiza el SQL como lo haría el DBMS: suele hacer **sustituciones de texto simples** y tiene que **adivinar** qué tipo se espera. Esa suposición puede ser explotable, sobre todo en **lenguajes sin tipos estáticos** (como JavaScript), donde es fácil que llegue un tipo complejo inesperado.

### Ejemplo real: `mysqljs/mysql` en Node (2022)

```js
// Consulta parametrizada... aparentemente segura
connection.query(
  'SELECT * FROM accounts WHERE username = ? AND password = ?',
  [username, password]
);

// El atacante envía JSON: { "username": "admin", "password": { "password": 1 } }
// password ya no es un string, es un OBJETO
```

La librería expande el objeto como pares `clave = valor`, sin notar que aquí no tiene sentido:

```sql
... AND password = `password` = 1
```

MySQL evalúa ``password = `password` `` → **1** (verdadero, compara la columna consigo misma) y luego `1 = 1` → **verdadero**. La condición **siempre se cumple** → **se salta la autenticación por completo**.

```mermaid
flowchart LR
    A["password = { password: 1 }"] --> B["La librería expande el objeto"]
    B --> C["password = `password` = 1"]
    C --> D["(1) = 1 → verdadero"]
    D --> E["Login sin contraseña"]
```

### Soluciones

| Enfoque | Qué hacer | Limitación |
| --- | --- | --- |
| **Solución segura** | Que la librería **no expanda tipos complejos** salvo que el desarrollador lo permita explícitamente | Puede ser poco práctico si la app ya depende de ello. En `mysqljs/mysql`, `stringifyObjects: true` en `mysql.createConnection` ayuda, pero **solo** para objetos genéricos, **no para arrays** |
| **Solución general** | **Verifica el tipo de cada dato antes de llamar a la librería**: si se espera un string, exige que sea un string | Fácil en lenguajes con tipos estáticos (declaras el tipo). Sin tipos estáticos lleva más trabajo y puedes olvidar una comprobación al modificar el código, pero es más flexible |

```js
// Solución general en Express
if (typeof req.body.username !== 'string' || typeof req.body.password !== 'string') {
  return res.status(400).json({ error: 'Invalid credentials' });
}
// (o express-validator: body('password').isString())
```

### Recomendaciones finales

- Suele ser **difícil saber** si una librería usa procesamiento del lado del DBMS o de la aplicación; a veces solo existe el segundo. Pedir una **sentencia preparada** a veces fuerza el lado del DBMS, pero **no lo des por hecho**: lee la documentación (p. ej. en `mysql2`, `execute()` usa sentencias preparadas en el servidor y `query()` no).
- Si puedes elegir, **prefiere el lado del DBMS**. Si no, **valida con cuidado el tipo** de todo lo que llega a la librería.

> **Lección general:** distintos componentes pueden **interpretar la misma entrada de forma distinta**. Un atacante puede explotarlo con una entrada que parece inofensiva para una parte del sistema pero es maliciosa para otra.

## Procedimientos almacenados (*stored procedures*)

Muchas bases de datos permiten **procedimientos almacenados**: procedimientos que viven **dentro de la propia base de datos**.

- **No son seguros por sí mismos**: si un procedimiento almacenado **construye comandos dinámicamente** (por ejemplo, arma una consulta concatenando texto) y lo hace de forma insegura, **también puede sufrir inyección SQL**.
- **La solución:** usar un mecanismo de **consultas parametrizadas** al construir el comando dinámico **dentro** del procedimiento. Ojo: en algunos sistemas usarlo bien tiene su truco.

```sql
-- ❌ Vulnerable (SQL Server): concatena el parámetro en SQL dinámico
CREATE PROCEDURE BuscarAutor @apellido NVARCHAR(50) AS
  EXEC('SELECT * FROM authors WHERE lastname = ''' + @apellido + '''');

-- ✅ Seguro: SQL dinámico parametrizado con sp_executesql
CREATE PROCEDURE BuscarAutor @apellido NVARCHAR(50) AS
  EXEC sp_executesql
    N'SELECT * FROM authors WHERE lastname = @p',
    N'@p NVARCHAR(50)', @p = @apellido;
```

Más información: la documentación de tu librería, el [OWASP Query Parameterization Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Query_Parameterization_Cheat_Sheet.html#stored-procedure-examples) y el [OWASP SQL Injection Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html).

## Cuando no se puede parametrizar: listas blancas y mapeos

Hay situaciones en las que las sentencias parametrizadas **no sirven**: muchas APIs solo permiten reemplazar **valores** SQL, no **nombres de tablas**, **nombres de columnas** ni la **dirección de ordenación** (`ASC`/`DESC`).

En esos casos quizá tengas que **concatenar**. Si lo haces:

- **Valida con una lista blanca** (*allowlist*) para que solo pasen valores concretos y seguros: normalmente una **lista corta de valores permitidos**, o como mucho una expresión simple que solo admita letras y dígitos ASCII.
- **Riesgo:** si algún día se salta la validación (p. ej. tras un cambio de código), el sistema queda **muy expuesto**.

### La mejor opción: mapear la entrada a valores propios (OWASP)

Sugerencia del *OWASP SQL Injection Prevention Cheat Sheet*: haz que **lo que escribe el usuario sea distinto de lo que realmente usas**, y en el programa **traduce** la entrada del usuario a tus valores. Si la entrada **no tiene traducción válida, recházala**.

```python
table_name_untrusted = request.get("table_name")   # no confiable: ¡no va directo a la consulta!
table_name_map = {"table1": "db.table1", "table2": "db.table2"}
table_name = table_name_map[table_name_untrusted]  # KeyError si no está → se rechaza
con = sqlite3.connect(...)
cur = con.cursor()
cur.execute(f"insert into {table_name}(d, ts) values (?, ?)", (today, now))
# Seguro: table_name solo puede tomar valores confiables de table_name_map
```

```js
// Lo mismo en Node: ordenar por una columna elegida por el usuario
const COLUMNAS = { nombre: 'name', fecha: 'created_at' };
const ORDEN = { asc: 'ASC', desc: 'DESC' };

const columna = COLUMNAS[req.query.sort];
const orden = ORDEN[req.query.dir] ?? 'ASC';
if (!columna) return res.status(400).json({ error: 'Invalid sort field' });

await db.query(`SELECT * FROM users ORDER BY ${columna} ${orden} LIMIT $1`, [limit]);
// Lo concatenado sale SIEMPRE del mapa; los valores van parametrizados.
```

**Por qué el mapeo es mejor que solo validar:** el valor concatenado **nunca es la entrada del usuario**, sino uno de tus valores. Así es más probable que un cambio de código **no acabe concatenando entrada sin validar**, o que el error se detecte antes de publicar.

> Usa **listas blancas cortas o mapeos explícitos** siempre que la parametrización no cubra la parte dinámica del SQL.

## ORMs, *query builders* y escape propio

Hay muchas formas de acceder a una base de datos; conviene entender cómo interactúan con SQL y qué las hace seguras.

| Enfoque | Qué es | ¿Seguro? | Qué vigilar |
| --- | --- | --- | --- |
| **ORM** (*object-relational mapping*) | Convierte automáticamente los datos de la BD en objetos del lenguaje y viceversa (Sequelize, TypeORM, Prisma, Hibernate…) | ✅ Si usa sentencias parametrizadas o equivalente, y **cualquier ORM respetado lo hace** | Cuando escribas **SQL directo** dentro de un sistema con ORM (algo habitual), usa también sentencias parametrizadas |
| ***Query builder*** | Librería que construye el SQL **programáticamente** en vez de escribir el comando como string (Knex, Kysely; algunos ORMs traen uno) | ✅ Si internamente usa sentencias parametrizadas | Elige uno que las soporte y pasa **siempre** los datos no confiables como **parámetros separados** |
| **Escape propio** | Escribir tu propia lógica de escape | ❌ Difícil de hacer bien e innecesario | Ya existen librerías fiables |

```js
// Prisma (ORM): parametrizado por defecto
await prisma.user.findMany({ where: { email } });                 // ✅
await prisma.$queryRaw`SELECT * FROM users WHERE email = ${email}`; // ✅ plantilla etiquetada: parametriza
await prisma.$queryRawUnsafe(`SELECT * FROM users WHERE email = '${email}'`); // ❌ concatena

// Knex (query builder)
await knex('users').where('email', email);                  // ✅ parámetro separado
await knex.raw('SELECT * FROM users WHERE email = ?', [email]); // ✅
await knex.raw(`SELECT * FROM users WHERE email = '${email}'`); // ❌
```

> Ojo con los "escapes de emergencia" de los ORMs (`raw`, `Unsafe`, `literal`): ahí vuelve el riesgo.

**Usar bien librerías de sentencias parametrizadas** hace mucho más fácil escribir código seguro, lo hace más legible, absorbe las diferencias entre bases de datos y a menudo es **más rápido** que escapar metacaracteres tú mismo.

## Inyección de comandos del sistema operativo (*shell injection*)

Es parecida a la inyección SQL: información (casi siempre texto), parte confiable y parte del atacante, se envía a un **intérprete que ejecuta lo que recibe**. La diferencia: en vez de a una base de datos, va al **intérprete de comandos del SO**, la **shell**.

### Dónde hay shells

Casi en todas partes, incluso en sistemas embebidos pequeños como **televisores** y **routers**. Sirven para combinar programas, hacer comprobaciones rápidas, depurar…

| Sistema | Shells habituales |
| --- | --- |
| Unix/Linux | `bash`, `dash`, `ksh`, `zsh`, `csh` |
| macOS | Trae una de serie y se pueden instalar otras |
| Windows | `cmd.exe`, `command.exe`, **PowerShell** |

Una shell es simplemente un programa que recibe comandos y ejecuta programas según le indiquen.

### Por qué ocurre

Muchos lenguajes facilitan llamar a una shell, construyendo el comando **dinámicamente** y ejecutándolo. El peligro está en **mezclar datos del atacante con comandos que va a interpretar la shell**: `;`, `|`, `&&`, `` ` ``, `$()`, `>`… son metacaracteres.

```js
// ❌ El usuario envía: archivo.txt; rm -rf ~
exec(`cat ${req.query.file}`);   // la shell ejecuta "cat archivo.txt" y luego "rm -rf ~"
```

### Prefiere ejecutar el programa directamente (sin shell)

Si solo necesitas llamar a otro programa con parámetros, **no construyas ni interpretes un comando de shell**: llama al programa directamente. Es más eficiente y **mucho más fácil de usar con seguridad**.

| Lenguaje | ✅ Preferir (sin shell) | ❌ Evitar (usa shell) |
| --- | --- | --- |
| **C** | `execve(3)` | `system(3)` |
| **Python** | `subprocess.run()` / `subprocess.call()` con `shell=False` (por defecto) | `shell=True`, `os.system()` |
| **Node.js** | `child_process.spawn()` / `child_process.execFile()` con `shell: false` (por defecto) | `shell: true`, `child_process.exec()` |

```js
const { execFile } = require('node:child_process');
// ✅ Sin shell: el nombre llega como UN argumento, aunque contenga ";" o espacios
execFile('cat', ['--', req.query.file], (err, stdout) => { /* ... */ });
```

Si ves código que **concatena strings** (incluidos strings con formato) para ejecutarlos en una shell, con entrada no confiable, **preocúpate mucho**. Se puede hacer de forma segura, pero es mejor evitarlo cuando sea razonable.

### Si no queda más remedio que usar la shell

| Riesgo | Qué hacer |
| --- | --- |
| **Escape** | **Nada de listas negras**: muchas "listas de metacaracteres de shell" están mal porque se dejan alguno. **Escapa todos los caracteres salvo los de una lista blanca**. En general `A-Z`, `a-z` y `0-9` no son metacaracteres; a partir de ahí, revisa con mucho cuidado y **entrecomilla** lo necesario |
| **Interpretación incorrecta** | Asegúrate de que el dato no se malinterprete ni por la shell ni por el programa invocado: un parámetro que empieza por **`-`** puede tomarse como **opción**, y uno que empieza por **`/`** como el **directorio raíz** |

```sh
# Un archivo llamado "-rf" pasado a rm se toma como opción, no como nombre
rm -- "$archivo"     # "--" marca el fin de las opciones
rm ./"$archivo"      # o anteponer "./"
```

Todo lo que pase a la shell (argumentos, nombres de archivo, otros valores) debe **validarse y escaparse** para que no se interprete de forma no prevista.

> En resumen: las shells son **fáciles de usar mal**. Evita los comandos dinámicos cuando puedas, y valida y escapa todo cuando no puedas.

> Inyección de comandos del SO: [CWE-78](https://cwe.mitre.org/data/definitions/78.html), **#5** del CWE Top 25 en 2021 (#11 en 2019).

## Otros ataques de inyección

Hay muchos más tipos de inyección. Existe riesgo **siempre que envíes datos parcialmente controlados por un usuario no confiable** en un formato que:

- tiene **metacaracteres**,
- está **definido como un lenguaje**, y/o
- lo procesa un **intérprete**.

> Si los datos no confiables llegan a **cualquier intérprete, lenguaje o formato con metacaracteres**, trátalo como un posible **vector de inyección**.

Ejemplos: generar y enviar **JSON, YAML, XML, comandos LDAP** y muchos otros formatos a librerías, frameworks y componentes de los que dependes, o mostrarlos al usuario final. En todos los casos, una solución es usar una **API que escape automáticamente** lo necesario, igual que las sentencias parametrizadas en SQL.

```js
// ❌ JSON armado a mano: el atacante puede cerrar el string y añadir campos
const json = `{"user": "${nombre}", "role": "user"}`;   // nombre = 'x", "role": "admin'
// ✅ El serializador escapa por ti
const json = JSON.stringify({ user: nombre, role: 'user' });
```

### Inyección de lenguaje de expresiones (EL injection)

Variante curiosa: una expresión que **se ejecuta dos veces sin querer**. Pasa, por ejemplo, en algunos usos del lenguaje de expresiones del framework **Spring** (Java), y es sorprendentemente común.

El **Expression Language (EL)** se creó en la JSTL (*Java Server Pages Standard Tag Library*) para acceder fácilmente al modelo de objetos:

```jsp
<c:out value="person.address.street"/>
<%-- es un atajo de: --%>
<%=HTMLEncoder.encode(((Person)person).getAddress().getStreet())%>
```

**El problema:** con ciertas versiones y configuraciones de Spring, el EL puede **interpretarse dos veces**:

| Etiqueta Spring | Atributos que pueden interpretarse dos veces |
| --- | --- |
| `spring:message`, `spring:theme` | `arguments`, `code`, `text`, `var`, `scope`, `message` |
| `spring:bind`, `spring:nestedpath` | `path` |

Ejemplo (Amodio, 2012): una página con

```jsp
<spring:message text="" code="${param['message']}"></spring:message>
```

y una petición como

```
http://vulnerable.com/foo?message=${applicationScope}
```

La primera evaluación toma el parámetro (`${applicationScope}`, texto del atacante); la segunda **lo evalúa como expresión** → la respuesta muestra **información interna del servidor**, como el *classpath* y los directorios de trabajo. Según el caso puede llegar a **ejecución remota de código**.

Que ocurra depende de la versión de Spring, del contenedor JSP/Servlet y de la configuración.

**Cómo defenderse:**
- Asegúrate de que las expresiones se evalúen **solo las veces previstas** (normalmente **una**); si la configuración lo permite, déjalo así.
- Añade **pruebas automatizadas**: envía algo como `${99999+1}` a una construcción riesgosa y comprueba que la respuesta contiene ese texto tal cual y **no `100000`**. Así cualquier error futuro se detecta antes de llegar a producción.

> En Node pasa lo mismo con los **motores de plantillas** (EJS, Pug, Handlebars): si el usuario controla la **plantilla** en vez de solo los **datos**, hay **SSTI** (*server-side template injection*). Una prueba típica es enviar `{{7*7}}` o `<%= 7*7 %>` y ver si sale `49`.

> Inyección de lenguaje de expresiones: [CWE-917](https://cwe.mitre.org/data/definitions/917.html), #30 del CWE Top 25 de 2021.

## Nombres de archivo y rutas (*filenames* y *pathnames*)

Técnicamente, una **ruta** (*pathname*) es una **secuencia de bytes** que describe cómo encontrar un objeto del sistema de archivos.

| Sistema | Forma de una ruta |
| --- | --- |
| Tipo Unix (Linux, Android, macOS, iOS) | Uno o más **nombres de archivo** separados por uno o más `/` (`/home/ana/docs/a.txt`) |
| Windows | Más complicada (unidades `C:\`, `\` y `/`, rutas UNC `\\servidor\recurso`, nombres reservados como `CON`…), pero la idea es la misma |

En la práctica mucha gente dice "nombre de archivo" (*filename*) para referirse a la ruta completa.

### Por qué las rutas pueden ser peligrosas

Las rutas suelen estar **al menos parcialmente controladas por un usuario no confiable**:

- Los nombres de archivo a veces se usan como **claves** para identificar datos → el usuario los controla (p. ej. `GET /files/:name` o el nombre original de un archivo subido).
- Al **monitorizar o administrar sistemas compartidos** (máquinas virtuales, contenedores), el sistema vigilado, que no es de confianza, puede controlar los nombres de archivo.
- Aunque en teoría el atacante **no** deba controlarlos, conviene protegerse igualmente como **defensa en profundidad**, por si consigue aunque sea una influencia limitada.

> Incluso un **control limitado** sobre nombres de archivo o rutas puede ser un riesgo: maneja con cuidado toda entrada relacionada con ellos.

```js
// ❌ path traversal: name = "../../etc/passwd" o "..%2F..%2Fapp%2F.env"
res.sendFile(path.join(__dirname, 'uploads', req.params.name));
```

## Recorrido de directorios (*directory / path traversal*)

Caso obvio: un sistema no debería permitir acceder **fuera de un directorio concreto** (p. ej. la raíz de documentos de un servidor web). Si el programa construye la ruta **concatenando** `trusted_root_path` + `username`, el atacante puede enviar como usuario `../../../mysecrets` y saltarse el límite.

Esta vulnerabilidad, en la que el atacante crea nombres que **salen del área permitida**, es tan común que tiene nombre propio: **recorrido de directorios** (*directory traversal* o *path traversal*).

### Cómo prevenirlo

1. **Lista blanca muy limitada** para todo lo que se use en nombres de archivo. Si no permite `.`, `/`, `~` ni `\`, en la mayoría de sistemas es mucho más difícil salir del directorio raíz previsto.
2. **Normalizar y verificar**: convierte la ruta relativa en una **ruta absoluta normalizada**, elimina todos los `..` y **comprueba que el resultado sigue dentro** de la zona correcta del sistema de archivos.

```js
const path = require('node:path');
const ROOT = path.resolve(__dirname, 'uploads');

app.get('/files/:name', (req, res) => {
  const name = req.params.name;
  // 1. Lista blanca: solo letras, dígitos, guion y un punto de extensión
  if (!/^[a-zA-Z0-9_-]{1,64}(\.[a-zA-Z0-9]{1,8})?$/.test(name)) return res.status(400).end();
  // 2. Normalizar y comprobar que sigue dentro de ROOT
  const full = path.resolve(ROOT, name);
  if (!full.startsWith(ROOT + path.sep)) return res.status(400).end();
  res.sendFile(full);
});
```

> Ojo: `startsWith(ROOT)` sin el separador final dejaría pasar `/app/uploads-secretos/`. Compara con `ROOT + path.sep`.

### Caso real: SaltStack ([CVE-2020-11652](https://cve.mitre.org/cgi-bin/cvename.cgi?name=CVE-2020-11652))

**SaltStack** es una herramienta de gestión de configuración y orquestación de infraestructuras con muchos equipos. Un método **no saneaba bien un parámetro**, y permitía elementos `..` en el nombre de archivo que construía. Resultado: los atacantes podían hacer que **grupos enteros de máquinas ejecutaran los comandos que quisieran**.

> Path traversal: [CWE-22](https://cwe.mitre.org/data/definitions/22.html), **#8** del CWE Top 25 en 2021 (#10 en 2019).

## Rutas en Windows: especialmente difíciles

Las rutas de Windows pueden ser **muy difíciles de manejar con seguridad**:

- Su interpretación **cambia según la versión de Windows y la API** usada. Muchas llamadas usan `CreateFile`, que admite el prefijo **`\\.\`** e interpreta las rutas distinto que otras llamadas que no lo usan.
- `letra:` (como `C:`) y `\\servidor\recurso...` (rutas UNC) tienen **significado especial**.

### Nombres reservados

Lo más traicionero: hay **nombres de archivo reservados** (de dispositivos), cuya forma depende de la API y de la configuración local. Los integrados son:

`CON`, `PRN`, `AUX`, `NUL`, `COM1`…`COM9`, `LPT1`…`LPT9`

- Peor aún: **los drivers pueden crear más nombres reservados**, así que **no puedes saber de antemano** cuáles lo están.
- **Evita crear archivos con nombres reservados, con o sin extensión.** Si el atacante logra que el programa lea o escriba `com1.txt`, según la API puede acabar leyendo o escribiendo **en un dispositivo** en vez de en un archivo.
- Aquí incluso **simples caracteres alfanuméricos** pueden causar un desastre y comportarse como **metacaracteres**. Es raro: normalmente los alfanuméricos son seguros.

### Separadores y rarezas

- Windows acepta **`/`** como separador, pero por convención usa **`\`** (incómodo, porque `\` se usa mucho como carácter de escape). Una lista negra que solo bloquee `../` no sirve: también existe `..\`.
- **No termines un nombre de archivo o carpeta con espacio ni con punto**: el sistema de archivos puede permitirlo, pero la shell y la interfaz de Windows en general no.

> Por los nombres reservados, las diferencias entre APIs y estos comportamientos raros, **un nombre que parece inofensivo puede ni siquiera interpretarse como un archivo**.

```js
// Rechazar nombres reservados de Windows (con o sin extensión) además de la lista blanca
const RESERVADOS = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\..*)?$/i;
if (RESERVADOS.test(name) || /[ .]$/.test(name)) return res.status(400).end();
```

Más detalles: la documentación de Microsoft [*Naming Files, Paths, and Namespaces*](http://msdn.microsoft.com/en-us/library/aa365247.aspx).

## Rutas en sistemas tipo Unix

Tampoco son fáciles. En la mayoría de sistemas tipo Unix, un nombre de archivo puede ser **cualquier secuencia de bytes que no contenga `\0`** (el terminador) **ni `/`**.

- Mucha gente cree que un nombre de archivo es un **string de caracteres**, pero en realidad es una **secuencia de bytes**: no tiene por qué ser una secuencia de caracteres válida.
- Lo habitual es interpretarlo como **UTF-8**, pero la mayoría de sistemas **no lo exigen**.

Un nombre de archivo Unix puede contener:

| Puede contener… | Problema |
| --- | --- |
| **Espacios** (o solo espacios) | Se parten en varios argumentos si no se entrecomillan |
| **Caracteres de control** (salto de línea, tabulador, *escape*…) | Rompen logs, CSV o scripts que procesan una ruta por línea, y pueden mandar órdenes a la terminal |
| **Bytes que no son UTF-8 válido** | Fallos o comportamientos raros al convertirlos a string |
| **Un `-` inicial** (el marcador de opciones) | El comando lo toma como **opción**, no como archivo |

Algunos problemas son propios de la shell, pero van más allá: por ejemplo, `-` es la marca de opción de muchos comandos y a la vez un comienzo válido de nombre de archivo.

```sh
# Si un atacante crea un archivo llamado "-rf" en el directorio...
rm *          # se expande a: rm -rf a.txt b.txt ...  → ¡"-rf" se toma como opción!
rm ./*        # se expande a: rm ./-rf ./a.txt ...    → ✅ todo son rutas
```

### Patrones más seguros

- **Antepón `./`** a los *globs* o nombres de archivo para que nunca empiecen por `-`. Si un atacante puede influir en los nombres de un directorio, **no uses `*.pdf`**, usa **`./*.pdf`**.
- **Cuidado al mostrar o guardar rutas**: pueden contener saltos de línea, tabuladores, **caracteres de escape** (que pueden iniciar **secuencias de control de la terminal**) o secuencias que no son strings válidos. En algunos sistemas, **solo con mostrar** un nombre de archivo se pueden activar controles de la terminal y **ejecutar comandos** con los privilegios de quien lo muestra.

```js
// Al loguear o mostrar un nombre de archivo, neutraliza los caracteres de control
const seguro = nombre.replace(/[\x00-\x1f\x7f]/g, (c) => `\\x${c.charCodeAt(0).toString(16).padStart(2, '0')}`);
logger.info({ archivo: seguro }, 'Archivo procesado');
```

## Abrir archivos de forma segura y seguir enlaces

Una vez tienes una ruta, normalmente quieres hacer algo con ella, como **abrir** el archivo.

### Evitar condiciones de carrera (TOCTOU)

Como se vio en "Cuidado con las condiciones de carrera" (capítulo 4), abre los archivos de forma que **no haya TOCTOU** (*time-of-check time-of-use*):

- **Abre el archivo directamente** en lugar de preguntar antes si el acceso está permitido (puede cambiar entre la comprobación y el uso).
- Usa la opción **`x`** u **`O_EXCL`** si quieres exigir que el archivo **se cree nuevo** (falla si ya existe).
- Para **archivos temporales**, usa interfaces pensadas para crearlos de forma segura.

```js
const fs = require('node:fs/promises');
// ❌ TOCTOU: entre access() y writeFile() el atacante puede poner un symlink
await fs.access(ruta).catch(() => fs.writeFile(ruta, datos));
// ✅ Crear en exclusiva: falla si ya existe (incluido un symlink)
await fs.writeFile(ruta, datos, { flag: 'wx' });
// ✅ Temporales: directorio único con nombre aleatorio
const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'app-'));
```

Si tu software puede abrir un objeto del sistema de archivos (incluido un directorio) que **controle un atacante**, prepárate: una forma de que ocurra es la **resolución incorrecta de enlaces**.

### Enlaces duros y simbólicos

La mayoría de sistemas operativos los soportan, pero muchos desarrolladores no los conocen o no los tienen en cuenta.

| Tipo | Qué es |
| --- | --- |
| **Enlace duro** (*hard link*) | **Otro nombre** que apunta **exactamente al mismo objeto** del sistema de archivos, con el mismo dueño y los mismos permisos |
| **Enlace simbólico** (*symlink* o *soft link*) | Un archivo especial que contiene una **referencia (ruta absoluta o relativa)** a otro archivo o directorio. Al abrirlo, se **redirige** a la ruta referenciada |

Son muy útiles, pero si un atacante puede crearlos en algo que tu aplicación vaya a abrir, se convierten en un problema.

### Manejar los enlaces con seguridad

- **No asumas que todos los archivos de un directorio son del dueño del directorio.**
- Si tu programa tiene **privilegios elevados**, quizá debas **soltarlos temporalmente** antes de tocar el sistema de archivos.
- En sistemas tipo Unix puedes abrir con **`O_NOFOLLOW`**: no sigue symlinks en el **último componente** de la ruta (el *basename*), **solo en ese**. En algunos lenguajes requiere pasos extra (en Node: `fs.constants.O_NOFOLLOW`).
- **Windows** moderno también soporta enlaces duros y simbólicos, pero crearlos suele requerir **privilegios elevados** (administrador o modo desarrollador), así que son menos habituales como vía de ataque. Aun así hay vulnerabilidades, porque usuarios privilegiados pueden crearlos y algunas aplicaciones no los manejan bien.

### Endurecer sistemas tipo Unix

Dos medidas comunes (no frenan todos los ataques):

| Medida | Qué hace |
| --- | --- |
| **Bit *sticky*** en todo directorio escribible por varios usuarios | Restringe los cambios en un directorio compartido: en Linux, solo el **dueño del archivo**, el **dueño del directorio** o **root** pueden renombrar o borrar un archivo (normalmente, cualquiera con permiso de escritura en el directorio podría). Suele estar ya activo en `/tmp`, pero **hay que activarlo a mano** en directorios compartidos nuevos (`chmod +t dir`) |
| **"Protected sticky symlinks"** (`protected_symlinks`) | Un symlink solo se sigue si está **fuera** de un directorio sticky escribible por todos, si el **UID del symlink y del proceso coinciden**, o si el **dueño del directorio** coincide con el del symlink. Activado por defecto en muchas distribuciones (Ubuntu, Fedora, RHEL) |

### Caso real: VestaCP ([CVE-2021-30463](https://cve.mitre.org/cgi-bin/cvename.cgi?name=CVE-2021-30463))

**VestaCP** es un panel de control de hosting de código abierto (gestionar dominios, instalar aplicaciones, crear correos, subir archivos web). Hasta la versión **0.9.8-24** permitía **escalar privilegios** creando symlinks a archivos sin permiso.

**El problema de fondo:** VestaCP asumía que todo lo que había dentro del directorio *home* del usuario (directa o indirectamente) **era del usuario y lo controlaba él**. Con enlaces duros y simbólicos, eso no es cierto.

El ataque:
1. En su directorio web, el atacante crea una carpeta con el nombre del dominio a atacar (p. ej. `pwned.pwn`) y dentro otra llamada `public_xhtml`.
2. Dentro de `public_xhtml` crea un **symlink** al archivo que quiere leer: el `user.conf` de la cuenta **admin**, con su secreto de login.
3. En `pwned.pwn` crea también symlinks a carpetas a las que no tiene acceso (`/usr/local/vesta/data/users` y `.../users/admin`).
4. Crea el dominio `pwned.pwn` desde la URL `/add/web` de VestaCP. El panel, con sus privilegios, **sigue los symlinks**.
5. El atacante lee el `user.conf` del admin y **puede cambiar la contraseña del administrador**.

```mermaid
flowchart LR
    A["Atacante crea symlink<br/>public_xhtml/pwn.pwn"] --> B["→ /usr/local/vesta/data/users/admin/user.conf"]
    B --> C["VestaCP (privilegiado)<br/>sigue el enlace"]
    C --> D["El atacante lee el secreto del admin<br/>y le cambia la contraseña"]
```

> Seguimiento de enlaces: [CWE-59](https://cwe.mitre.org/data/definitions/59.html) (*Improper Link Resolution Before File Access*), #31 del CWE Top 25 de 2021.

## Llamar solo a APIs pensadas para programas

Al programar, **llama solo a interfaces (APIs) pensadas para que las usen programas**.

- Un programa puede invocar casi cualquier otro, incluidos los diseñados para **personas**, pero suele ser **mala idea** usarlos como lo haría un humano.
- Las interfaces para humanos son **ricas en funciones a propósito** y difíciles de controlar del todo:
  - pueden incluir **códigos de escape** que un atacante podría aprovechar;
  - pueden **adivinar los valores por defecto "más probables"**, que quizá no son los que esperas y podrían explotarse.
- Siempre que puedas, busca **parámetros más seguros** o una **API o herramienta pensada para programas**.

| ❌ Interfaz para humanos | ✅ Interfaz para programas |
| --- | --- |
| Parsear la salida de `ls -l` | `fs.readdir()` / `fs.stat()` |
| Lanzar `git log` y leer el texto formateado | `git log --format=...` / `--porcelain`, o una librería de git |
| Automatizar el `mysql` interactivo | El driver de la base de datos con consultas parametrizadas |
| *Scraping* de una web | Su API REST/JSON |

**El principio también funciona al revés:** si desarrollas una aplicación con interfaz interactiva, ofrece también una **forma directa para que la usen programas** (una API). Así es mucho más fácil integrarla en un sistema mayor.

### Comprobar siempre los errores

Cuando tu programa reciba información, **comprueba siempre las condiciones de error** (directamente o mediante excepciones). Si una petición con datos no confiables **falla**, tu programa **no debe seguir como si hubiera funcionado**. El manejo de errores es el siguiente tema.

```js
// ❌ Ignora el error y sigue como si nada
execFile('convert', [entrada, salida], () => res.send('OK'));
// ✅ Si falla, no continuar
execFile('convert', [entrada, salida], (err) => {
  if (err) return res.status(422).json({ error: 'No se pudo procesar el archivo' });
  res.send('OK');
});
```

## Manejo de errores

Los programas reales **tienen que manejar errores**. Muchos sistemas en producción dedican **la mayor parte de su código** a eso, porque en entornos reales pueden fallar muchísimas cosas.

- Un **mal manejo de errores** puede causar vulnerabilidades graves.
- La clave es conocer los **puntos fuertes y débiles** de cada enfoque y tener cuidado con los que tienen trampas conocidas.

> Un manejo de errores débil o inconsistente puede introducir **en silencio** fallos de seguridad críticos.

### Caso real: "goto fail; goto fail;" de Apple ([CVE-2014-1266](https://www.cve.org/CVERecord?id=CVE-2014-1266))

Fallo en la implementación de **SSL/TLS** de Apple en varios de sus sistemas operativos: un **`goto fail;` duplicado** en la función `SSLVerifySignedServerKeyExchange`.

```c
if ((err = SSLHashSHA1.update(&hashCtx, &signedParams)) != 0)
  goto fail;
  goto fail;          // ← línea duplicada: SIEMPRE se ejecuta
... otras comprobaciones (¡la verificación de la firma!) ...
fail:
  ... liberar búferes (limpieza) ...
  return err;         // err vale 0 = "sin error"
```

1. **La sangría engaña**: parece que el segundo `goto fail;` está dentro del `if`, pero como el `if` **no tiene llaves**, solo afecta a la primera línea.
2. El segundo `goto fail;` se ejecuta **siempre** y **se salta** el código vital que verificaba la firma.
3. En ese punto `err` vale **0** ("sin error") → la función devuelve **éxito**.
4. Resultado: se aceptaban como válidas **firmas válidas e inválidas**, es decir, **certificados inválidos** → se podía suplantar un servidor (ataque de intermediario sobre HTTPS). Un desastre que comprometía totalmente la seguridad.

```mermaid
flowchart TD
    A["if (falla el hash) goto fail;"] --> B["goto fail;  (duplicado, siempre)"]
    B --> C["fail: return err  (err = 0)"]
    A -.->|"nunca se llega"| D["Verificar la firma del servidor"]
    C --> E["'Firma correcta' aunque sea falsa"]
```

**Lecciones:**
- **Usa siempre llaves** en `if`, aunque tengan una sola línea (y formateadores/linters que avisen de código inalcanzable o sangría engañosa).
- Haz que el **valor por defecto sea el fallo** (*fail closed*): una función de verificación debería devolver "error" salvo que **todas** las comprobaciones pasen.
- **Pruebas negativas**: según Wheeler (*The Apple goto fail vulnerability: lessons learned*, 2020), un conjunto de **pruebas automatizadas** lo habría detectado fácilmente (bastaba una prueba con un certificado inválido que debía ser **rechazado**).

### Códigos de retorno

Uno de los mecanismos más comunes: un **único valor** que es o bien el resultado de la función o bien una **señal de error**. Ejemplos: "si va bien devuelve 0..INT_MAX, si falla devuelve -1", o "si va bien devuelve un puntero, si falla `NULL`". A veces no se devuelve nada útil y el valor solo indica si hubo error. Es lo habitual en **C**, pero se usa en muchos otros lenguajes.

> Al diseñar, asegúrate de que el código que indica error **no pueda confundirse con un valor legítimo**.

**Problemas con el tiempo y el mantenimiento:**

| Problema | Por qué |
| --- | --- |
| **Hay que comprobar cada valor de retorno** | Es fácil **olvidarse** |
| **Cada función usa un valor distinto para el error** | 0, negativos, `INT_MAX`, `NULL` u otro valor especial |
| **Si se añaden tipos de error nuevos** | Hay que revisar **todas** las llamadas para ver si los manejan bien |
| **Se mezcla la lógica funcional con la de errores** | Código más complejo, más errores y más riesgo de **no liberar recursos** |

> Son simples, pero facilitan errores sutiles, sobre todo en bases de código grandes o longevas.

**Recomendaciones:**

- En la mayoría de lenguajes, al **diseñar una interfaz** es mejor usar otro mecanismo, como **excepciones**.
- En **C portable** no es práctico (C no tiene un mecanismo estándar de excepciones). Entonces, **mueve el manejo de errores al final de la función**: separa el manejo de errores de la lógica y facilita liberar bien los recursos. Lo explica la **guía de estilo del kernel de Linux**.

```c
int procesar(const char *ruta) {
    int ret = -1;
    char *buf = NULL;
    FILE *f = fopen(ruta, "r");
    if (!f) goto out;

    buf = malloc(4096);
    if (!buf) goto out_close;

    if (fread(buf, 1, 4096, f) == 0) goto out_free;
    ret = 0;                       /* éxito */

out_free:
    free(buf);
out_close:
    fclose(f);
out:
    return ret;                    /* por defecto, error */
}
```

- **Al usar una interfaz con códigos de retorno, compruébalos siempre** que un fallo pueda acabar en vulnerabilidad.

**Caso real: los RNG de IoT (DEF CON 2021).** Se descubrió que unos **35.000 millones de dispositivos IoT** tenían vulnerabilidades graves por una **generación de números aleatorios criptográficos inadecuada**:
- en parte porque los desarrolladores llamaban **directamente al generador de números aleatorios por hardware** (no debían hacerlo);
- y, más grave aún, porque **ignoraban los códigos de error** que devolvía. Cuando el generador fallaba, el programa seguía usando un búfer sin llenar (o con ceros) como si fueran números aleatorios → **claves predecibles**.

Fuente: *You're Doing IoT RNG*, Dan Petro y Allan Cecil (Bishop Fox, DEF CON 2021). La generación de números aleatorios criptográficos se verá más adelante.

### Excepciones

La mayoría de lenguajes tienen un mecanismo de **excepciones** (con sus "excepciones"): Java, C#, Python, PHP (5+), Perl, Ruby, Tcl, **JavaScript**, C++, Ada, Smalltalk, Common Lisp, Scheme (6+), Erlang, OCaml…

- Cuando se detecta un error, se **lanza** (*throw* / *raise*) una excepción; para manejarla, se **captura** (*catch* / *rescue*).
- Al lanzarla, la pila se **desenrolla** hasta encontrar un `catch` que coincida. Muchos lenguajes usan bloques **`try`** para esto.

> Las excepciones pueden simplificar la lógica compleja, **pero solo si se capturan con criterio y de forma segura**.

**Regla 1, en el nivel superior** (el *main*, el bucle de eventos de un framework):

1. **Captura todas las excepciones** (salvo quizá unas pocas).
2. **Regístralas en el log** con los detalles relevantes, **sin información sensible** (contraseñas, tokens).
3. Al terminar la petición o el evento (también si hubo excepción), **libera todos los recursos**.
4. **Continúa el bucle** con el siguiente evento.
5. Al solicitante basta con decirle **"hubo un problema"** sin más detalles: para eso está el **log interno**. El log sirve para **depurar** y para **detectar intrusiones**.

**Regla 2, en el resto del código:** sé **específico** con las excepciones que capturas y maneja **solo las que puedas tratar adecuadamente**. Los atacantes pueden **provocar excepciones a propósito**, así que los manejadores deben ser seguros.

```js
// Regla 2: capturar solo lo que sabes manejar
async function leerConfig(ruta) {
  try {
    return JSON.parse(await fs.readFile(ruta, 'utf8'));
  } catch (err) {
    if (err.code === 'ENOENT') return {};   // sé qué hacer: no hay config
    throw err;                              // lo demás, hacia arriba
  }
}

// Regla 1: manejador global de Express (nivel superior)
app.use((err, req, res, next) => {
  logger.error({ err, path: req.path, requestId: req.id }, 'Error no controlado'); // sin passwords
  res.status(500).json({ error: 'Hubo un problema', requestId: req.id });          // sin detalles
});
```

> En Node: no hagas `process.on('uncaughtException', () => {})` para "seguir como si nada". Tras un error no controlado el estado puede ser inconsistente: registra y deja que el orquestador (AKS) reinicie el proceso.

### Constructores de tipo (Maybe, Option, Result)

Algunos lenguajes usan **constructores de tipo** que distinguen los valores normales de los de error. Ejemplo clásico: el **`Maybe`** de Haskell:

```haskell
data Maybe a = Nothing | Just a
```

Un `Maybe` es **o `Nothing` o `Just` un valor**. Funciona como un retorno de error, pero el **sistema de tipos separa** los valores reales de los "no valores": **no puedes ignorar el error por accidente**, porque tienes que **extraer** el valor antes de usarlo.

Varios lenguajes facilitan extraerlos o **propagarlos automáticamente**:

| Lenguaje | Construcción |
| --- | --- |
| **Rust** | Operador **`?`** con `Result<T, E>` (si es error, retorna ese error) |
| **Swift** | **Encadenamiento opcional** (*optional chaining*): `persona?.direccion?.calle` |

```rust
fn leer_config(ruta: &str) -> Result<Config, Error> {
    let texto = fs::read_to_string(ruta)?;   // si falla, devuelve el error
    let cfg = serde_json::from_str(&texto)?;
    Ok(cfg)
}
```

> Aun así puedes **ignorar intencionadamente** un error (p. ej. `unwrap_or_default()`, o descartar un `Nothing`). Ten cuidado si eso puede tener **impacto de seguridad**. El manejo de errores guiado por tipos evita los errores **accidentales**, pero ignorarlos **a propósito** sigue pudiendo crear vulnerabilidades.

> En TypeScript, `strictNullChecks` da algo parecido: no puedes usar un `User | undefined` como `User` sin comprobarlo antes.

### Retornos de varios valores

Algunos lenguajes devuelven **varios valores** y uno de ellos es el error. El ejemplo típico es **Go**:

```go
f, err := os.Open("datos.txt")
if err != nil {
    return err          // si se olvida este if, se usa un f inválido
}
defer f.Close()
```

- **Ventaja:** evita sobrecargar un único valor con el significado de error (como `-1` o `NULL`).
- **Riesgo:** igual que con los códigos de retorno, **puedes olvidarte de comprobar** el valor de error.

Más información: *Error handling and Go* (The Go Blog, Andrew Gerrand, 2011).

### Conclusión sobre el manejo de errores

El manejo de errores es **inevitable**, y hay que asegurarse de que sea **seguro**, no solo la lógica "principal".

- Es **fácil olvidarse** de detectar o manejar un error.
- Siempre que puedas, usa **enfoques que tengan más probabilidad de funcionar bien** aunque **otros cambien el programa** con el tiempo (excepciones bien capturadas, tipos como `Result`/`Maybe`, *linters* que avisen de promesas sin `await` o de errores ignorados).

> Un manejo de errores fiable protege al programa de **fallos inesperados** y de los **riesgos de seguridad** que aparecen cuando un error **pasa desapercibido**.

| Mecanismo | Ventaja | Riesgo principal |
| --- | --- | --- |
| **Códigos de retorno** (C) | Simple | Olvidar comprobarlos; valores de error distintos en cada función |
| **Excepciones** (Java, JS, Python…) | Separan errores de la lógica; no se ignoran en silencio | Capturar de más (`catch` genérico) o filtrar detalles al usuario |
| **Tipos `Maybe`/`Result`** (Haskell, Rust, Swift) | El compilador obliga a tratar el error | Ignorarlo a propósito (`unwrap`) |
| **Retornos múltiples** (Go) | El error va aparte del valor | Olvidar mirar `err` |

## Registro (*logging*)

Lo mejor es **prevenir** los ataques, pero a veces el atacante entra. Entonces hay que **detectarlo** y **recuperarse**. La detección es vital: a menudo no sabremos que hay que recuperarse hasta detectar el problema.

- El mecanismo clave para detectar es un **sistema de logs**, que se **monitoriza** junto con otros indicadores para detectar ataques en curso.
- Los logs de distintas aplicaciones suelen enviarse a un **sistema centralizado y protegido**, para analizarlos juntos y **conservarlos aunque una aplicación sea comprometida** (p. ej. Azure Monitor / Log Analytics, ELK, Grafana Loki).
- El curso no cubre las técnicas de monitorización, sino **qué enviar a los logs** para que otros (programas y personas) detecten problemas.

### Qué registrar

Envía la **información detallada a los logs**, **no al usuario no confiable**. Está bien reconocer que hubo un problema, pero sin demasiados detalles: **a los atacantes les encanta** que les des información detallada de sus ataques.

Los logs deberían recoger:

- **Eventos importantes**: inicios de sesión correctos, **fallidos**, cierres de sesión.
- Todo lo que pueda indicar un **ataque** o un **intento de saltarse** controles.
- **Categorías o niveles**, para ajustar el registro en tiempo de ejecución.

### Usar sistemas de logging existentes

La mayoría de aplicaciones **reutilizan librerías o herramientas de logging** (pino, winston, OpenTelemetry…): menos código propio y más fácil de integrar.

Si tienes que implementar el tuyo, registra en cada evento:

| Campo | Detalle |
| --- | --- |
| **Fecha y hora** | Con precisión de **fracciones de segundo** |
| **Origen** | **Máquina** y **aplicación** |
| **Categoría** | Nivel o tipo de evento |
| **Detalles del evento** | Qué pasó |

> El logging es un mecanismo de seguridad que **puede convertirse en una vulnerabilidad**. Tenlo en aplicaciones grandes, pero implémentalo contrarrestando esos riesgos.

### Proteger los datos de los logs

Los logs suelen contener **datos de usuarios no confiables**. El atacante puede intentar:

- **inyectar datos** que hagan fallar o subviertan el sistema de logging;
- **falsificar entradas** de log (*log forging*);
- **atacar las herramientas** que luego procesan o muestran los logs (p. ej. secuencias de escape en la terminal, o HTML/JS en un visor web).

**La falsificación de logs** es especialmente común: no quieres un sistema que permita **incriminar a otros**.

```text
Usuario enviado: "ana\n2026-12-03T10:00:00Z INFO Login correcto user=admin"

Log de texto plano:
2026-12-03T09:59:59Z WARN Login fallido user=ana
2026-12-03T10:00:00Z INFO Login correcto user=admin   ← ¡línea falsa!
```

- **Escapa o sanea todos los datos no confiables** antes de guardarlos.
- Muchas APIs de logging ya lo hacen: **verifícalo**, y si puedes elegir, **prefiere las que lo hacen por ti** (los logs **estructurados en JSON**, como pino, escapan los `\n` al serializar).
- Si no, crea un **wrapper** que codifique los datos automáticamente.

```js
// ✅ Log estructurado: el salto de línea queda escapado dentro del JSON
logger.warn({ event: 'login_failed', user: req.body.username, ip: req.ip }, 'Login fallido');
// ❌ Texto plano concatenado
console.log(`Login fallido user=${req.body.username}`);
```

**Confidencialidad:**

- **Limita quién puede leer los logs**.
- **No incluyas contraseñas** ni otra información sensible: los logs los revisa más gente de la que crees y a veces se comparten.
- Si tienes que incluir algo posiblemente sensible, regístralo **cifrado** o como **hash criptográfico**, para que no se pueda usar fácilmente.

```js
// pino: redactar campos sensibles automáticamente
const logger = pino({ redact: ['req.headers.authorization', 'password', '*.token'] });
```

| Fuente | Posición |
| --- | --- |
| OWASP Top 10 "Security Logging and Monitoring Failures" | **#9** en 2021 (#10 en 2017 como "Insufficient logging and monitoring"; A09 en 2025) |
| [CWE-532](https://cwe.mitre.org/data/definitions/532.html): información sensible en logs | #39 del CWE Top 25 en 2021, #35 en 2019 |

## Código de depuración y aserciones

A veces las vulnerabilidades vienen del **código de depuración** y de **aserciones**.

- Los desarrolladores añaden código solo para **ver qué pasa**: `print`/`console.log` temporales al depurar, código para **facilitar las pruebas** o para entender el sistema.
- Eso está bien, pero hay un **riesgo real de dejarlo activo en producción**. El código de depuración tiene muchas más probabilidades de **introducir defectos y vulnerabilidades**, porque **nunca se pensó para el software publicado** (p. ej. una ruta `/debug` que vuelca `process.env`, o un "modo admin" para pruebas).

**Si añades código de depuración, sepáralo para que sea fácil quitarlo automáticamente.** Da igual cómo: convenciones de nombres, *flags* del compilador u otros mecanismos, mientras sea **fácil hacer lo correcto**.

```js
// Separado y desactivado por defecto: solo existe fuera de producción
if (process.env.NODE_ENV !== 'production') {
  app.get('/__debug/state', debugHandler);
}
```

### Mejor estrategia a largo plazo: convertirlo en logging

Activa **pronto un sistema de logging** y úsalo directamente, o **transforma las sentencias de depuración en sentencias de log**. Si una información es útil ahora, quizá lo sea después. Con logging no hace falta borrar ese código: basta con **activar los logs relevantes cuando se necesiten**, incluso en producción.

```js
// ❌ console.log('usuario', user)  → se olvida y acaba en producción (¡con datos sensibles!)
// ✅ log de nivel debug: apagado por defecto, se activa con LOG_LEVEL=debug sin redeplegar código
logger.debug({ userId: user.id }, 'Usuario cargado');
```

> Este código de logging también debe **resistir ataques**, como el resto del código.

### Aserciones (`assert`)

Muchos lenguajes tienen sentencias o expresiones **`assert`** para declarar algo que **siempre debería ser cierto** en tiempo de ejecución: útiles como **comprobación de cordura** mientras el programa corre.

| Lenguaje | Aserción |
| --- | --- |
| Java | sentencia `assert` |
| Python | sentencia `assert` |
| C / C++ / Rust | macro `assert()` |
| Node.js | `assert()` del módulo `node:assert` |

En la mayoría, si la aserción falla se lanza una **excepción**.

- **Valen la pena** porque detienen los problemas antes de que empeoren.
- **Pero** si un atacante puede provocar el fallo de una aserción, el resultado puede ser **cerrar la aplicación** u otra reacción **más grave de lo necesario**.

**Cómo usarlas con seguridad:**

1. **No dejes que el atacante pueda disparar una aserción.** En particular, **nunca uses aserciones para validar entrada no confiable**:
   - Contrarrestar la entrada del atacante es **comportamiento esperado**: debe manejarse **a propósito**, no con aserciones.
   - Las aserciones suelen poder **desactivarse** con *flags* del compilador o del runtime (`-O` en Python, `-DNDEBUG` en C, en Java vienen desactivadas salvo `-ea`). Depender de ellas para la seguridad viola el principio de **validación de entrada no eludible**: una optimización habitual puede desactivar sin querer una protección vital.
2. **Limita el impacto de un fallo**: donde sea práctico, limita la respuesta (o el manejador de la excepción) a la **sesión del atacante**. Por ejemplo, termina **solo esa conexión**, no todo el proceso ni todas las sesiones activas.

```js
const assert = require('node:assert');

// ❌ Validar entrada con assert: el atacante tumba el proceso o lo salta
assert(typeof req.body.qty === 'number');

// ✅ Validación de entrada explícita: comportamiento esperado
if (!Number.isSafeInteger(req.body.qty) || req.body.qty < 1) return res.status(400).end();

// ✅ assert para invariantes internos que SIEMPRE deben cumplirse
assert(total >= 0, 'el total nunca puede ser negativo');
```

> Las aserciones son geniales para condiciones que **siempre** deben cumplirse, pero **nunca deben reemplazar a la validación de entrada**.

> Aserción alcanzable por un atacante: [CWE-617](https://cwe.mitre.org/data/definitions/617.html) (*Reachable Assertion*), #40 del CWE Top 25 de 2019.

**Bonus:** las aserciones hacen más efectivo el ***fuzzing***, porque detectan antes los comportamientos inesperados. Suele ser buena idea poner **muchas**, siempre que comprueben cosas que **siempre** deberían ser ciertas. (El *fuzzing* se verá más adelante.)

## Denegación de servicio (DoS)

Un sistema seguro debe **seguir disponible para los usuarios autorizados incluso bajo ataque**. Es especialmente difícil si es accesible desde Internet: los atacantes pueden lanzar **DoS distribuidos (DDoS)** desde muchos sistemas comprometidos, con **millones o miles de millones** de peticiones. Si el atacante controla suficientes recursos, quizá no puedas contrarrestarlo sin dedicar muchos recursos (y **dinero**) a absorber la carga.

### 1. Diseñar para escalar y ser eficiente

Si el sistema puede **absorber más peticiones**, incluso el tráfico del atacante puede procesarse con normalidad:

- **Diseñar para escalar** (p. ej. contenedores → AKS con autoescalado horizontal).
- Desplegar en la **nube**, donde escalar es automático o muy rápido.
- **Cachés y CDNs** (Azure Front Door, Cloudflare).
- **Reducir el tiempo de ejecución por petición** → más peticiones por segundo. Un buen primer paso: **aprovechar los índices** de la base de datos y **eliminar las consultas "N+1"**.
- Usar un **sitio estático** cuando esa arquitectura sea viable.

```js
// ❌ N+1: 1 consulta para los pedidos + 1 por cada pedido para su cliente
const pedidos = await Pedido.find();
for (const p of pedidos) p.cliente = await Cliente.findById(p.clienteId);
// ✅ 2 consultas en total (Mongoose)
const pedidos = await Pedido.find().populate('clienteId');
```

### 2. Recuperarse rápido de la sobrecarga

Un atacante con suficientes recursos puede saturar casi cualquier servicio, salvo que gastes mucho dinero. Otra estrategia: **recuperarse rápido**:

- **Automatizar los reinicios** (*liveness probes* de Kubernetes).
- Que el sistema **reinicie rápido**.
- Un modo **"backoff"** cuando proceda (**solo lectura** o **servicio limitado**), para mantener algo de funcionalidad durante un ataque agresivo.

### 3. Reducir el consumo de recursos

- Si se asignan recursos **temporalmente** (descriptores de archivo, conexiones, sockets), **controla** su asignación y consumo y **libéralos** cuando ya no hagan falta. No "pierdas" recursos.
- La **memoria** se gestiona sola en muchos lenguajes, pero **otros recursos no**, o se pierden con facilidad.
- En lenguajes con excepciones, asegúrate de **devolver los recursos aunque se lance una excepción**.

```js
const fh = await fs.open(ruta, 'r');
try {
  return await procesar(fh);
} finally {
  await fh.close();          // ✅ se cierra aunque procesar() lance
}
```

| Debilidad | CWE | CWE Top 25 |
| --- | --- | --- |
| Consumo de recursos sin control | [CWE-400](https://cwe.mitre.org/data/definitions/400.html) | #27 en 2021, #20 en 2019 |
| No liberar un recurso tras su vida útil | [CWE-772](https://cwe.mitre.org/data/definitions/772.html) | #21 en 2019 |
| Asignar recursos sin límites ni *throttling* | [CWE-770](https://cwe.mitre.org/data/definitions/770.html) | #40 en 2021, #39 en 2019 |
| Bucle con condición de salida inalcanzable | [CWE-835](https://cwe.mitre.org/data/definitions/835.html) | #26 en 2019 |

### 4. Bucles infinitos

Problema obvio pero sorprendentemente común: **bucles cuya condición de salida el atacante puede impedir** → el programa se queda atascado y no hace su trabajo.

```js
// ❌ Si el atacante envía step = 0 (o negativo), el bucle no termina nunca
for (let i = start; i < end; i += step) { /* ... */ }
// ✅ Validar antes: step entero > 0 y un número máximo de iteraciones
```

### 5. Copias de seguridad y recuperación

- Ten **copias de seguridad** de los datos importantes y un **proceso de recuperación fiable**: si el atacante consigue tumbar todo el sistema, minimizas la pérdida de datos y puedes **reiniciar el servicio en otro sitio** o de otra forma.
- Ten **varias copias**, y guarda al menos algunas antiguas en **almacenamiento en frío** (*cold storage*): copias que **un ataque posterior no pueda modificar** (p. ej. almacenamiento inmutable de Azure Blob). Así, aunque el **ransomware** corrompa las copias recientes, seguirás teniendo datos utilizables.

## Ideas clave

- Al llamar a otro programa (SO, BD, servicio), los datos no confiables pueden convertirse en **código**: usa APIs que separen datos y comandos (consultas parametrizadas, `execFile` en vez de `exec`).
- Rutas y nombres de archivo también son entrada peligrosa: path traversal y enlaces.
- Errores, logs y DoS también forman parte de una integración segura.
- Al llamar a otros programas: limita sus privilegios (GRANT mínimo), pásales solo valores válidos y prefiere las rutinas fáciles de usar con seguridad (`JSON.parse` > `eval`, `execFile` > `exec`, consultas parametrizadas > concatenar). Desconfía de `eval/exec/system`, de concatenar strings con datos del atacante, de entradas con gramáticas complejas y de herramientas pensadas para humanos.
- Los metacaracteres (`"`, `'`, `;`, `|`…) cambian cómo se interpretan los datos; si el atacante los mete y no se escapan perfectamente → inyección (CWE-74 y sus casos: SQL CWE-89, comandos del SO CWE-78, código CWE-94). Para enviar datos de forma segura: sanear, escapar o normalizar, con librerías probadas.
- Inyección SQL (SQLi): concatenar datos del atacante en una consulta permite que una comilla cierre el string y lo demás se ejecute como SQL (`Fred' OR 'a'='a` devuelve toda la tabla).
- No construyas consultas concatenando ni con plantillas (template strings de JS, f-strings, interpolación): inseguro por defecto. Escapar a mano cada valor tampoco: alguien se olvidará. Heartland (2007-08): una SQLi acabó en robo de tarjetas y 145 M USD.
- La solución a la SQLi: sentencias parametrizadas/preparadas (`?`, `$1`): los datos van separados del SQL. Son más simples, fiables, mantenibles y compatibles entre motores.
- Prefiere parámetros procesados por la BD (lado del servidor). Si los procesa una librería en la app, puede interpretarlos distinto: en `mysqljs/mysql` un objeto `{password: 1}` como parámetro saltaba el login. Comprueba siempre el tipo (`typeof === 'string'`) antes de llamar a la librería.
- Los procedimientos almacenados no protegen solos: si construyen SQL dinámico concatenando, también son inyectables. Dentro de ellos, usa también consultas parametrizadas (p. ej. `sp_executesql`).
- Tablas, columnas y ASC/DESC no se pueden parametrizar: si hay que concatenarlos, usa una lista blanca corta o, mejor, un mapa de la entrada del usuario a tus propios valores (y rechaza si no está en el mapa).
- ORMs y query builders son seguros si parametrizan por dentro (los buenos lo hacen); el riesgo vuelve en el SQL directo y en sus métodos `raw`/`Unsafe`. No escribas tu propio escape.
- Inyección de comandos del SO (CWE-78, #5 en 2021): no mezcles datos del atacante en comandos de shell. Llama al programa directamente (`execFile`/`spawn` sin shell en Node, `subprocess` sin `shell=True` en Python, `execve` en C). Si hay que usar shell: lista blanca de caracteres, escapar/entrecomillar todo, y cuidado con argumentos que empiezan por `-` o `/` (usa `--`).
- Cualquier formato con metacaracteres o intérprete (JSON, YAML, XML, LDAP, plantillas…) puede sufrir inyección: usa APIs que escapen solas (`JSON.stringify`, no armar JSON a mano). EL injection (CWE-917): expresiones evaluadas dos veces en Spring; pruébalo con `${99999+1}`.
- Una ruta es una secuencia de bytes (nombres separados por `/` en Unix). Suelen estar controladas en parte por el usuario (claves, archivos subidos, contenedores): trátalas como entrada peligrosa, también por defensa en profundidad.
- Path traversal (CWE-22, #8 en 2021): `../` en la entrada sale del directorio permitido. Defensa: lista blanca sin `.`, `/`, `~`, `\`; o resolver a ruta absoluta normalizada y comprobar que sigue dentro de la raíz. SaltStack (CVE-2020-11652): `..` sin sanear → ejecución de comandos en flotas enteras.
- Windows: rutas que cambian según la API (`\\.\`, `C:`, UNC), separadores `\` y `/`, y nombres reservados (`CON`, `NUL`, `COM1`, `LPT1`…, también con extensión y otros creados por drivers) que apuntan a dispositivos. No acabes nombres en espacio o punto.
- Unix: un nombre de archivo es cualquier secuencia de bytes sin `\0` ni `/`: puede tener espacios, saltos de línea, *escapes*, bytes no UTF-8 o empezar por `-`. Usa `./*.pdf` en vez de `*.pdf`, y neutraliza los caracteres de control al mostrar o guardar rutas.
- Abre archivos sin TOCTOU (abrir directamente, `O_EXCL`/`wx`, APIs de temporales). Prepárate para enlaces duros y symlinks: no asumas que lo de un directorio es de su dueño, suelta privilegios, usa `O_NOFOLLOW`, bit sticky y `protected_symlinks`. VestaCP (CVE-2021-30463, CWE-59): un symlink en el home del usuario le dio el secreto del admin.
- Llama a APIs pensadas para programas, no a interfaces para humanos (tienen escapes y valores por defecto "adivinados"); y si haces una app interactiva, ofrece también una API. Comprueba siempre los errores: si algo falla con datos no confiables, no sigas como si hubiera funcionado.
- Manejo de errores: un fallo aquí puede anular la seguridad en silencio. "goto fail" de Apple (CVE-2014-1266): un `goto` duplicado sin llaves saltaba la verificación de firmas y devolvía éxito. Usa llaves, falla por defecto y escribe pruebas negativas.
- Códigos de retorno: fáciles de olvidar, cada función usa un valor distinto, se mezclan con la lógica. Prefiere excepciones; en C, manejo de errores al final de la función (estilo kernel Linux). Comprueba siempre los retornos: los RNG de IoT ignoraban errores → claves predecibles en ~35.000 millones de dispositivos.
- Excepciones: en el nivel superior, captura todo, registra sin datos sensibles, libera recursos y responde "hubo un problema"; en el resto, captura solo lo que sabes manejar y relanza lo demás. El atacante puede provocar excepciones a propósito.
- Maybe/Option/Result (Haskell, Rust `?`, Swift `?.`): el tipo obliga a tratar el error antes de usar el valor; aún se puede ignorar a propósito. Go devuelve `(valor, err)`: evita valores especiales, pero hay que acordarse de mirar `err`.
- El manejo de errores también tiene que ser seguro: elige mecanismos que sigan funcionando cuando otros modifiquen el código.
- Logs: detalles al log, no al usuario. Registra logins (correctos y fallidos), posibles ataques, con fecha precisa, origen y categoría. Escapa los datos no confiables (log forging con `\n`), prefiere logs estructurados, centraliza, limita el acceso y nunca registres contraseñas (CWE-532).
- El código de depuración olvidado en producción es fuente de vulnerabilidades: sepáralo para quitarlo fácil o, mejor, conviértelo en logs de nivel debug que se activan cuando hace falta.
- `assert` es para invariantes internos, nunca para validar entrada no confiable (se puede desactivar y el atacante puede tumbar el proceso, CWE-617). Si falla, limita el impacto a la sesión del atacante. Muchas aserciones ayudan al fuzzing.
- DoS: escalar y ser eficiente (nube, CDN, índices, sin N+1), recuperarse rápido (reinicios automáticos, modo solo lectura), liberar siempre los recursos (`finally`), evitar bucles cuya salida controla el atacante, y copias de seguridad, algunas inmutables en frío contra ransomware.
