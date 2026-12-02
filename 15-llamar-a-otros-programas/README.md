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

## Ideas clave

- Al llamar a otro programa (SO, BD, servicio), los datos no confiables pueden convertirse en **código**: usa APIs que separen datos y comandos (consultas parametrizadas, `execFile` en vez de `exec`).
- Rutas y nombres de archivo también son entrada peligrosa: path traversal y enlaces.
- Errores, logs y DoS también forman parte de una integración segura.
- Al llamar a otros programas: limita sus privilegios (GRANT mínimo), pásales solo valores válidos y prefiere las rutinas fáciles de usar con seguridad (`JSON.parse` > `eval`, `execFile` > `exec`, consultas parametrizadas > concatenar). Desconfía de `eval/exec/system`, de concatenar strings con datos del atacante, de entradas con gramáticas complejas y de herramientas pensadas para humanos.
