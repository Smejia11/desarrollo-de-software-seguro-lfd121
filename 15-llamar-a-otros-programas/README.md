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

## Ideas clave

- Al llamar a otro programa (SO, BD, servicio), los datos no confiables pueden convertirse en **código**: usa APIs que separen datos y comandos (consultas parametrizadas, `execFile` en vez de `exec`).
- Rutas y nombres de archivo también son entrada peligrosa: path traversal y enlaces.
- Errores, logs y DoS también forman parte de una integración segura.
- Al llamar a otros programas: limita sus privilegios (GRANT mínimo), pásales solo valores válidos y prefiere las rutinas fáciles de usar con seguridad (`JSON.parse` > `eval`, `execFile` > `exec`, consultas parametrizadas > concatenar). Desconfía de `eval/exec/system`, de concatenar strings con datos del atacante, de entradas con gramáticas complejas y de herramientas pensadas para humanos.
- Los metacaracteres (`"`, `'`, `;`, `|`…) cambian cómo se interpretan los datos; si el atacante los mete y no se escapan perfectamente → inyección (CWE-74 y sus casos: SQL CWE-89, comandos del SO CWE-78, código CWE-94). Para enviar datos de forma segura: sanear, escapar o normalizar, con librerías probadas.
- Inyección SQL (SQLi): concatenar datos del atacante en una consulta permite que una comilla cierre el string y lo demás se ejecute como SQL (`Fred' OR 'a'='a` devuelve toda la tabla).
- No construyas consultas concatenando ni con plantillas (template strings de JS, f-strings, interpolación): inseguro por defecto. Escapar a mano cada valor tampoco: alguien se olvidará. Heartland (2007-08): una SQLi acabó en robo de tarjetas y 145 M USD.
- La solución a la SQLi: sentencias parametrizadas/preparadas (`?`, `$1`): los datos van separados del SQL. Son más simples, fiables, mantenibles y compatibles entre motores.
