# Criptografía

Este capítulo explica lo básico para **usar bien la criptografía** al desarrollar software seguro: cifrado simétrico, hashes, clave pública, números aleatorios seguros, almacenamiento de contraseñas, TLS y otros temas.

**Objetivos de aprendizaje:**
1. Entender qué es la criptografía.
2. Lo básico del cifrado **simétrico** (clave compartida).
3. Lo básico de los **hashes criptográficos**.
4. Lo básico del cifrado de **clave pública** (asimétrico).
5. Cómo **almacenar contraseñas** de forma segura.
6. Lo básico de los **generadores de números pseudoaleatorios criptográficamente seguros** (CSPRNG).
7. Lo básico de **TLS**.
8. Otros temas clave.

## Introducción

*Criptografía* viene del griego "escritura secreta": el arte o ciencia de transformar información a una forma ininteligible y de revertirlo. El **criptoanálisis** es deshacer esa transformación sin conocer exactamente cómo se hizo.

- La criptografía **no resuelve todos los problemas de seguridad**. De hecho, **la mayoría de vulnerabilidades no tienen nada que ver con ella**.
- Pero en **algunos** sistemas es una parte **vital**.

Usos principales:
- **Confidencialidad** mediante **cifrado**.
- **Integridad y origen** de los datos (con límites), mediante **firmas digitales**.

Se aplica a datos:
1. **En reposo** (*at rest*): almacenados cifrados.
2. **En tránsito** (*in transit*): transmitidos cifrados.
3. **En uso** (*in use*): procesados sin descifrarlos o dentro de un subsistema protegido. Menos común.

No cifrar en reposo o en tránsito cuando hace falta **es una vulnerabilidad**. La información sin cifrar se llama **texto plano** (*cleartext/plaintext*) y en redes como Internet, o en copias de seguridad, puede ser interceptada y modificada.

Usar mal la criptografía puede dar **falsa sensación de seguridad**, y esos errores son difíciles de ver para quien no es experto, así que pueden explotarse durante mucho tiempo.

Algunos países tienen **leyes** sobre criptografía. EE. UU. restringió mucho su exportación hasta 1992; en 2021 relajó las reglas para proyectos open source.

> Los **fallos criptográficos** son **A02:2021** del OWASP Top 10 (en 2017 era el #3, *Sensitive Data Exposure*). La transmisión en texto plano de información sensible es **CWE-319**.

### Las tres reglas clave

1. **NUNCA inventes tu propio algoritmo o protocolo criptográfico.** Es muy especializado (hace falta prácticamente un doctorado en criptografía). Usa lo que esté **revisado públicamente** por criptógrafos reconocidos.
2. **NUNCA implementes tú mismo algoritmos o protocolos criptográficos** (si tienes alternativa). Hay muchas reglas especiales que la mayoría de desarrolladores no conoce, y **errores diminutos** se convierten en **vulnerabilidades enormes**. Reutiliza buenas implementaciones.
3. **Los sistemas criptográficos a veces se rompen.** Asegúrate de que lo que eliges sigue siendo fuerte y **prepárate para reemplazarlo**.

Al elegir una librería, prefiere las que han tenido **mucha revisión pública** y una **API fácil de usar correctamente**. Y antes de elegir cualquier algoritmo, **busca** si se ha debilitado o roto.

## Cifrado simétrico (clave compartida)

Un algoritmo simétrico toma **texto plano + clave** y produce **texto cifrado**; con el texto cifrado y **la misma clave** se recupera el texto plano.

- Lo importante: **la misma clave cifra y descifra**. Quien deba descifrar necesita recibir esa clave de alguna forma.
- Son **muy rápidos** (a menudo acelerados por hardware) y son la base de muchos sistemas criptográficos.

### Qué algoritmo elegir

- **AES** (*Advanced Encryption Standard*) es el más común. Claves de **128, 192 o 256 bits** (más largas = más fuertes, pero más lentas). 128 bits se considera suficiente para la mayoría de usos (compruébalo, por si cambia). Muy rápido.
- Alternativas consideradas seguras: p. ej. **Twofish** (finalista del concurso de AES); también es habitual **ChaCha20-Poly1305**.

**Inseguros hoy:**

| Algoritmo | Problema |
| --- | --- |
| **DES** | Clave de 56 bits, demasiado corta |
| **RC4** | Muchas vulnerabilidades |
| **3DES** | Bloque de 64 bits: vulnerable a **ataques de cumpleaños** al cifrar muchos datos con la misma clave |
| **Blowfish** | También bloque de 64 bits, mismo problema |

### Qué modo elegir

AES es un algoritmo **de bloque**, así que además hay que elegir un **modo**. La regla más importante:

> **¡Nunca uses el modo ECB (*Electronic Code Book*)!**

ECB es básicamente un modo de prueba: el **mismo bloque de entrada produce siempre el mismo bloque cifrado**, lo que revela muchísimo sobre los datos. El ejemplo famoso es el **"pingüino ECB"**: la imagen de Tux cifrada en ECB se sigue reconociendo perfectamente; cifrada en GCM parece ruido.

- **CBC** (*Cipher Block Chaining*) se usó mucho, pero es **secuencial** (lento en multinúcleo) y muchos sistemas que lo usan son vulnerables si no verifican la integridad primero. **Mejor evitarlo hoy.**
- Lo recomendable es un modo **AEAD** (*Authenticated Encryption with Associated Data*): da **confidencialidad e integridad**, porque añade una **etiqueta** (*tag*) que demuestra que el texto cifrado no se ha manipulado. Muchos modos solo dan confidencialidad, y un atacante podría corromper el texto cifrado sin ser detectado.
- El modo AEAD más común es **GCM** (*Galois/Counter Mode*): rápido, paralelizable y con comprobación de integridad. **AES-GCM** está muy extendido.

```js
// Node.js: AES-256-GCM con la API nativa (no implementes el algoritmo tú)
const crypto = require('node:crypto');

function cifrar(clave, textoPlano) {        // clave: Buffer de 32 bytes
  const iv = crypto.randomBytes(12);         // nonce único por mensaje, NUNCA reutilizar con la misma clave
  const c = crypto.createCipheriv('aes-256-gcm', clave, iv);
  const cifrado = Buffer.concat([c.update(textoPlano, 'utf8'), c.final()]);
  return { iv, cifrado, tag: c.getAuthTag() };
}

function descifrar(clave, { iv, cifrado, tag }) {
  const d = crypto.createDecipheriv('aes-256-gcm', clave, iv);
  d.setAuthTag(tag);                          // si alguien manipuló los datos, final() lanza error
  return Buffer.concat([d.update(cifrado), d.final()]).toString('utf8');
}
```

## Hashes criptográficos (huellas digitales)

Una función **hash criptográfica** toma una cantidad **arbitraria** de datos y produce un número de **longitud fija**, con estas propiedades (para un atacante debe ser **inviable**):
1. Crear otro mensaje con un hash dado (**resistencia a preimagen**).
2. Crear un mensaje modificado con el mismo hash que el original (**resistencia a segunda preimagen**).
3. Encontrar **dos mensajes cualesquiera** con el mismo hash (**resistencia a colisiones**).

Son **de un solo sentido**: no puedes recuperar los datos a partir del hash. Se usan solos y como parte de sistemas mayores.

| Algoritmo | Estado |
| --- | --- |
| **MD4, MD5, SHA-0** | **Rotos**: evítalos |
| **SHA-1** | NIST lo **retiró en 2011**; ya no cumple la definición de hash criptográfico. No lo uses en sistemas nuevos y migra si lo usas |
| **SHA-2** (SHA-256, SHA-512) y **SHA-3** | Considerados **seguros** |

**Lección de git:** git se diseñó dependiendo de **SHA-1**. Hoy usa una variante endurecida y se trabaja en soportar SHA-256, pero la transición ha sido muy difícil porque git **no se diseñó para cambiar de algoritmo**. Moraleja: los algoritmos se rompen, **diseña para poder reemplazarlos** (agilidad criptográfica).

## Criptografía de clave pública (asimétrica)

Usa **pares de claves**: una **privada** (solo la conoce su dueño) y una **pública** (se puede distribuir). Es vital **mantener privada la clave privada**.

Usos (según el algoritmo):
- **Cifrado:** cualquiera cifra con la clave pública; solo el dueño de la privada descifra. Como es **lento**, normalmente se cifra con ella **una clave simétrica** y el resto del mensaje se cifra con esa clave.
- **Firma digital (autenticación):** el emisor firma con su clave privada; cualquiera con la pública verifica que el emisor tiene la privada.
- **Intercambio de claves:** dos partes acuerdan una clave compartida sin que un observador pasivo pueda conocerla.

Algoritmos:
- **RSA:** sirve para los tres usos. **No lo implementes tú**: parece simple (exponenciación de números grandes), pero es facilísimo hacerlo de forma insegura. Necesita **claves largas**: 1024 bits ≈ 80 bits simétricos (**inseguro**); 2048 bits ≈ 112 bits (apenas aceptable, NIST lo permite hasta 2030); usa **3072 bits o más** para sistemas nuevos.
- **Criptografía de curva elíptica (ECC):** misma fuerza con **claves mucho más cortas**. Muchas patentes antiguas ya han expirado.
- **Firmas** (estándar DSS, FIPS 186-5): RSA, **ECDSA** y **EdDSA** (p. ej. Ed25519).
- **Intercambio de claves:** **Diffie-Hellman** y **ECDH** (curvas elípticas).

Usa implementaciones reconocidas y revisa bien los parámetros, sobre todo la **longitud de clave**. Una buena referencia: las recomendaciones de gestión de claves del **NIST** (SP 800-57).

## Números aleatorios seguros (CSPRNG)

Muchos sistemas dependen de valores secretos **imposibles de adivinar**: claves privadas, *nonces*, **IDs de sesión**, tokens de reseteo… Si un atacante puede adivinar un valor (pasado o futuro), el sistema deja de ser seguro.

- Problema histórico: en las librerías, **"random" suele significar NO seguro**. Los generadores normales se diseñaron para **simulaciones** (Monte Carlo), donde interesaba poder **reproducir** la secuencia: son **predecibles**.
- Para seguridad usa **solo un CSPRNG** (*cryptographically secure pseudo-random number generator*).
- **Nunca uses Dual_EC_DRBG**: se acepta ampliamente que fue un algoritmo **subvertido** a propósito.

| Lenguaje | Predecible (no para seguridad) | Seguro |
| --- | --- | --- |
| Java | `Random()` | `SecureRandom()` |
| C# | `System.Random` | `System.Security.Cryptography.RandomNumberGenerator` |
| **JavaScript** | `Math.random` | `crypto.getRandomValues` (navegador) o `crypto.randomBytes` / `crypto.randomInt` / `crypto.randomUUID` (Node) |
| Python | `random` | `secrets` (u `os.urandom`) |
| Ruby | `rand` | `SecureRandom.rand` |

Otros puntos:
- El software es **determinista**. Normalmente **no debes sembrar** tú el CSPRNG (las librerías lo hacen). Si tienes que hacerlo (mala señal), que el atacante no pueda adivinar la semilla.
- La solución: un CSPRNG alimentado por **ruido de hardware**. Los sistemas operativos lo hacen. En Linux usa la llamada **`getrandom`** o el fichero **`/dev/urandom`**.
- Un generador inseguro **parece funcionar bien** pero destruye la seguridad de todo el sistema, y es difícil de detectar.
- A veces se subvierten **a propósito**: en 2020 se reveló que la CIA (con la inteligencia de Alemania Occidental) era dueña de **Crypto AG** y vendió productos criptográficos manipulados.
- Es un problema grave en **IoT**: un informe de 2021 estimó unos **35.000 millones de dispositivos** con vulnerabilidades por generar mal los números aleatorios (acceso directo a registros de hardware, ignorar errores). Deben usar un CSPRNG del sistema operativo bien sembrado desde varias fuentes de hardware.

> **Historia: OpenSSL en Debian/Ubuntu (2006).** Alguien sin experiencia en criptografía modificó la versión de OpenSSL de Debian para **quitar un aviso** y, sin querer, rompió su generador aleatorio. Hubo un breve contacto con OpenSSL, pero el cambio **nunca se propuso al proyecto original** para que lo revisaran. Resultado: todas las claves generadas con OpenSSL en Debian y Ubuntu (incluidas las de **OpenSSH**) fueron inseguras hasta que se descubrió en 2008 (**CVE-2008-0166**). Siete años después aún había claves vulnerables con acceso a repositorios importantes de GitHub (Spotify, Yandex, el núcleo de Python…). Lección: no toques código criptográfico sin entenderlo y propón los cambios al proyecto original.

### Números aleatorios en un rango: cuidado con el sesgo del módulo

Para obtener un número entre 0 y N **no uses `%` directamente**: algunos valores salen más que otros (**sesgo del módulo**, *modulo bias*), y eso a veces es explotable. Usa una función de la librería que dé números **sin sesgo** en un rango.

```js
const crypto = require('node:crypto');
const malo  = crypto.randomBytes(1)[0] % 6;  // ❌ sesgo: 256 no es múltiplo de 6
const bueno = crypto.randomInt(0, 6);         // ✅ sin sesgo (0..5)
const token = crypto.randomBytes(32).toString('base64url'); // ✅ 256 bits para un token
```

## Almacenar contraseñas

Para la **autenticación entrante** (que alguien demuestre quién es ante tu servicio) hay tres enfoques comunes:
1. **Delegar** en otro servicio (**OAuth**, **OpenID Connect**). Cómodo para el usuario, pero ese servicio ve cada inicio de sesión y debes confiar en él.
2. Exigir una **clave privada** al cliente (SSH, certificados cliente en HTTPS). El servidor solo guarda **claves públicas** (importa su integridad, no tanto su confidencialidad), pero el usuario tiene que configurarlo.
3. **Contraseñas** (al menos en parte). Tienen problemas conocidos, pero si las usas, **hazlo bien**.

Una base de datos de contraseñas es un **objetivo muy tentador**, y muchos atacantes la han conseguido (entrando al servicio o robando un backup). El sistema debe diseñarse para que **no puedan aprovecharla fácilmente** aunque la roben.

**Formas incorrectas:**
- **En texto plano.** Si las roban, las tienen todas. **¡No!**
- **Hash simple** (MD5, SHA-1, SHA-256). Los atacantes prueban **miles de millones** de contraseñas por segundo y comparan. **¡No!**
- **Hash con sal por usuario.** Mejor, pero los hashes modernos son **tan rápidos** que se siguen probando miles de millones. **¡Tampoco!**

**Forma correcta:** un **hash criptográfico iterado con sal por usuario** (también llamado **función de derivación de claves**), diseñado para ser **lento**:

| Algoritmo | Valoración |
| --- | --- |
| **Argon2id** | **El recomendado** salvo razón de peso. Fuerte contra ataques por software y por hardware |
| **bcrypt** | Bueno contra software; más difícil de atacar con hardware que PBKDF2 (usa más RAM), pero peor que Argon2id |
| **PBKDF2** | Bueno contra software, pero el **más vulnerable** a hardware (GPU, circuitos) porque necesita poca RAM. Evítalo en sistemas nuevos |
| **scrypt** | También fuerte contra hardware, pero menos revisado que Argon2id |

- Su **configuración** importa muchísimo: usa los valores de la **OWASP Password Storage Cheat Sheet**.
- Permite a los usuarios activar **2FA** (directamente o delegando).
- Puedes aplicar el hash también en el **cliente** (así el servidor nunca ve la contraseña), pero **siempre también en el servidor**. Si solo se hace en el cliente, lo que guarda el servidor equivale a una contraseña en texto plano.

```js
// Node.js con el paquete argon2
const argon2 = require('argon2');
const hash = await argon2.hash(password, { type: argon2.argon2id }); // la sal va incluida en el hash
const ok = await argon2.verify(hash, intento);
```

> **Historia: Ashley Madison (2015).** Usaban **bcrypt** correctamente… pero en muchos casos **también** guardaban una versión débil (MD5) de la contraseña para otro propósito. Con esos hashes MD5, los atacantes descifraron **más de 11 millones** de contraseñas en solo 10 días. Un sistema es tan fuerte como su eslabón más débil.

> **Historia: Meta (2024).** Fue multada con **91 millones de euros** por guardar contraseñas de usuarios **en texto plano**.

## TLS (Transport Layer Security)

**TLS** es el protocolo criptográfico más usado para proteger la comunicación en red entre dos partes: da **privacidad e integridad**. Su antecesor, **SSL**, es **inseguro** (aunque a veces se usan los nombres como sinónimos). Cuando usas `https://`, usas TLS.

### Validación de certificados

- El servidor necesita al menos un **certificado** para demostrar quién es. Puedes crear uno propio e instalar su clave pública en cada cliente (vale para pruebas), pero normalmente se usa uno firmado por una **autoridad de certificación (CA)**. **Let's Encrypt** los da gratis y de forma automática.
- Los navegadores verifican cada conexión con su lista de CAs.
- **Cuidado si tu programa es el cliente** (no un navegador): muchas APIs de TLS **no verifican completamente** el certificado por defecto. Pueden aceptar conexiones **sin certificado**, **cualquier certificado** (no solo el del host correcto) o certificados **caducados o revocados**. Lee la documentación y verifica que validas todo.

```js
// ❌ Nunca en producción: desactiva toda la validación
// process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
// https.request({ ..., rejectUnauthorized: false });
// En Node la validación está activa por defecto: no la apagues "para que funcione".
```

> La **validación incorrecta de certificados** es **CWE-295** (#26 del CWE Top 25 de 2021).

### Suites de cifrado (*ciphersuites*)

Al iniciar la conexión, ambas partes **negocian** qué algoritmos y longitudes de clave usarán: la **suite de cifrado**. Por eso importa tener **buenas configuraciones por defecto**.

Para configurar un sitio HTTPS, consulta **Mozilla Server Side TLS**, que ofrece tres perfiles:
- **Modern:** el más seguro, pero algunos clientes no podrán conectarse.
- **Intermediate:** compromiso entre compatibilidad y seguridad. **Recomendado en la mayoría de casos.**
- **Old:** para clientes muy antiguos; mucho más débil.

Ejemplo de suite: `TLS_AES_128_GCM_SHA256` = TLS con **AES de 128 bits en modo GCM** y **SHA-256**.

Después de desplegar, **prueba** tu configuración. Si el sitio es público, usa el **SSL Server Test de Qualys** (SSL Labs), gratuito.

## Otros temas de criptografía

### Pedir consejo

Lo más importante: **no crees algoritmos ni protocolos**, **no crees implementaciones**, reutiliza lo reconocido. Al configurar, busca **recomendaciones actuales** de fuentes fiables (NIST, Mozilla, OWASP).

### Algoritmos de tiempo constante

Muchas operaciones tardan **distinto según los datos**: una comparación de arrays normal **se detiene en el primer valor distinto**. Si un atacante puede medir esos tiempos, puede adivinar un secreto **carácter a carácter**.

- Quienes escriben librerías criptográficas deben hacer que sus algoritmos tarden lo mismo sin importar los datos (otra razón para no escribir tu propia librería).
- Fuera de las librerías, el caso típico es **comparar secretos**: usa **comparaciones de tiempo constante** (tardan lo mismo para datos de igual longitud; no es lo mismo que O(1)).

| Entorno | Función |
| --- | --- |
| **Node.js** | `crypto.timingSafeEqual` |
| Ruby on Rails | `ActiveSupport::SecurityUtils.secure_compare` |
| Java | `MessageDigest.isEqual` |
| C#/.NET | `CryptographicOperations.FixedTimeEquals` |
| C/OpenSSL | `CRYPTO_memcmp` |

```js
const crypto = require('node:crypto');
function tokenValido(recibido, esperado) {
  const a = Buffer.from(recibido), b = Buffer.from(esperado);
  return a.length === b.length && crypto.timingSafeEqual(a, b); // timingSafeEqual exige igual longitud
}
```

No hace falta para un **hash iterado con sal calculado en el servidor** (el atacante tardaría demasiado en explotar el tiempo).

### Minimizar el tiempo que existen claves o datos descifrados

Por **mínimo privilegio**, mantén las claves, contraseñas y datos descifrados en memoria **el menor tiempo posible**.
- A nivel de sistema operativo puedes **bloquearlos en memoria** (`mlock()` / `VirtualLock()`) para que no vayan al swap.
- Para **borrarlos**, no basta un `memset` normal: el compilador puede eliminarlo por optimización. Usa **`explicit_bzero`** (Linux) o **`SecureZeroMemory`** (Windows).
- En lenguajes con recolector de basura es más difícil; en Node, rellena los `Buffer` con ceros (`buf.fill(0)`) cuando ya no los necesites.

### Computación confidencial

Ejecutar cálculos dentro de un **entorno de ejecución confiable (TEE)** o **enclave** implementado en hardware (CPU o GPU). Los datos confidenciales solo se entregan al TEE después de que este demuestra ser de confianza (**atestación**).

- Las implementaciones de TEE **se han roto varias veces** cuando el atacante tiene **acceso físico** al hardware.
- No dependas de un TEE si el atacante controla el hardware; úsalo como refuerzo de **mínimo privilegio** cuando confías en quien controla el hardware.

### Cifrado homomórfico

Permite **calcular directamente sobre datos cifrados**, sin descifrarlos nunca; el usuario descifra el resultado con sus claves.
- **Totalmente homomórfico (FHE):** cualquier cálculo, pero el más ineficiente.
- **Parcialmente homomórfico:** solo ciertos cálculos, más eficiente.
- Hoy su coste es alto y se usa poco, pero puede crecer.

### Computación cuántica

- Un ordenador cuántico **"criptográficamente relevante"** podría romper todos los algoritmos de clave pública populares (RSA, ECC, Diffie-Hellman) con el **algoritmo de Shor**. No se sabe si se podrá construir, ni cuándo.
- Por eso existe la **criptografía poscuántica (PQC)**. NIST ya publicó estándares:
  - **ML-KEM** (FIPS 203, basado en Kyber) para establecer claves.
  - **ML-DSA** (FIPS 204, Dilithium), **SLH-DSA** (FIPS 205, SPHINCS+) y **FN-DSA** (FIPS 206, Falcon, aún no final al escribirse el curso) para firmas.
  - El proyecto **Open Quantum Safe (OQS)** implementa estos algoritmos y los integra en protocolos.
- La criptografía **simétrica y los hashes** se ven menos afectados: el **algoritmo de Grover** reduce a la mitad la fuerza efectiva de la clave. **AES-128** quedaría como 64 bits (débil) → usa **AES-256**.
- Aplica **agilidad criptográfica**: diseña para poder **cambiar un algoritmo por otro** (p. ej. de RSA a ML-KEM) sin grandes cambios de código.
- **"Recolectar ahora, descifrar después"** (*harvest now, decrypt later*): hay organizaciones que graban tráfico hoy para descifrarlo en el futuro. Si tus datos deben seguir secretos durante años, **protégete ya**.
- Retos: el **hardware** aún no lo soporta bien, y los cifrados y firmas son **mucho más grandes** (problema en redes con MTU pequeña como Zigbee o BLE).
- Crear algoritmos nuevos es arriesgado: cerca de **la mitad** de los candidatos del concurso de NIST no cumplieron su nivel de seguridad. **SIKE**, uno de los favoritos, se rompió en 2022 **con un portátil en unas horas**. Por eso se recomienda usarlos en **modo híbrido** (clásico + poscuántico).

### Humildad

Muchos algoritmos que parecían seguros acabaron rotos. Es arrogante creer que los actuales no lo serán.
- Ten un **plan para cuando (no "si") se rompan** tus algoritmos y protocolos, y que todo el equipo lo conozca (en proyectos OSS, ponlo en **CONTRIBUTING.md**). **Planifica el cambio.**
- **Pide revisión a expertos** y valórala con cuidado. Los errores criptográficos pueden ser devastadores y durar años porque no se ven.

## Ideas clave

- La criptografía no resuelve la mayoría de problemas de seguridad, pero cuando hace falta es vital. Protege datos en reposo, en tránsito y (a veces) en uso. Fallos criptográficos = A02:2021.
- Tres reglas: no inventes algoritmos ni protocolos, no los implementes tú, y prepárate porque se rompen.
- Simétrico: AES (128+ bits) en modo AEAD como GCM. Nunca ECB, evita CBC. DES, RC4, 3DES y Blowfish son inseguros.
- Hashes: SHA-2 o SHA-3. MD5, SHA-0 y SHA-1 están rotos. Git muestra por qué hay que poder cambiar de algoritmo.
- Clave pública: cifrado, firmas e intercambio de claves. RSA ≥ 3072 bits (2048 apenas), mejor curvas elípticas (ECDSA, EdDSA, ECDH). Nunca implementes RSA.
- Valores impredecibles (tokens, IDs de sesión, claves) solo con CSPRNG: en Node `crypto.randomBytes`/`randomInt`, nunca `Math.random`. Cuidado con el sesgo del módulo. Nunca Dual_EC_DRBG.
- Contraseñas: nunca texto plano ni hash simple ni hash rápido con sal. Usa Argon2id (o bcrypt/scrypt) con la configuración de OWASP, siempre en el servidor, y ofrece 2FA.
- TLS: valida bien los certificados (CWE-295), usa el perfil "intermediate" de Mozilla y prueba con SSL Labs.
- Compara secretos en tiempo constante (`crypto.timingSafeEqual`). Minimiza el tiempo que viven claves y datos descifrados.
- Computación confidencial, cifrado homomórfico y PQC son temas emergentes. Prepárate para la computación cuántica con agilidad criptográfica, AES-256 y modo híbrido.
- Sé humilde: planifica el cambio y pide revisión de expertos.
