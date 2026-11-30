# 06 · Privacidad

La seguridad y la privacidad están relacionadas, pero **no son lo mismo**. Esta nota cubre qué es la privacidad, cómo se relaciona con la seguridad y por qué importa.

## ¿Qué es la privacidad?

La **IAPP** (International Association of Privacy Professionals, organización sin ánimo de lucro) la define como el derecho a que te dejen en paz, a estar libre de interferencias o intrusiones.

- **Privacidad de la información:** el derecho a tener cierto control sobre **cómo se recopila y usa** tu información personal. Cada cultura tiene una visión distinta de qué derechos implica y cómo regularla.
- **Privacidad de datos:** se centra en el **uso y la gobernanza** de los datos personales, por ejemplo con políticas que aseguren que se recopilan, comparten y usan de forma apropiada.
- **Dato personal:** cualquier información que **identifica** a una persona o que **se puede vincular** a ella.

En pocas palabras: **la privacidad consiste en proteger los datos personales de las personas contra el abuso**.

## Privacidad vs seguridad

| | Seguridad | Privacidad |
| --- | --- | --- |
| **Pregunta** | ¿Está protegido el sistema contra accesos y cambios no autorizados? | ¿Se usan los datos personales de forma apropiada? |
| **Protege** | Todo tipo de información y sistemas | Datos de **personas** |
| **Ejemplo de fallo** | Un atacante roba la base de datos | La empresa vende los datos de sus clientes sin consentimiento |

Se puede tener **seguridad sin privacidad**: un sistema muy bien protegido que igual usa los datos personales para fines que el usuario no aceptó. En cambio, **sin seguridad no hay privacidad**, porque si roban los datos, ya no hay control sobre ellos.

## ¿Por qué importa?

Algunos sostienen que la privacidad ya no es posible o relevante, pero muchos no están de acuerdo, y en todo el mundo se han creado leyes para protegerla (en Colombia, la **Ley 1581 de 2012**).

El curso usa como referencia la charla TED de Glenn Greenwald, [*Why privacy matters*](https://www.ted.com/talks/glenn_greenwald_why_privacy_matters) (2014). Sus ideas principales, en resumen:

| Idea | Resumen |
| --- | --- |
| **Privacidad y autorrespeto** | Decir "si no quieres que lo sepan, no lo hagas" equivale a aceptar volverse alguien inofensivo y sin interés para no tener nada que temer |
| **Privacidad en la vida diaria** | Muchos de quienes dicen eso, en la práctica, sí toman medidas para proteger su propia privacidad |
| **Conducta bajo vigilancia** | Muchos estudios muestran que, cuando una persona sabe que la pueden observar, se vuelve mucho más conformista y obediente |
| **Impacto psicológico y social** | La vigilancia masiva funciona como una "prisión mental": impone las normas sociales de forma más sutil y más eficaz que la fuerza |
| **Libertad y tiranía** | Una sociedad vigilada todo el tiempo fomenta la conformidad y la sumisión, y por eso todo régimen autoritario la desea |
| **El costo para la libertad** | La vigilancia constante debilita la esencia de la libertad humana |
| **El costo del monitoreo constante** | Elimina opciones de comportamiento sin que la persona se dé cuenta de que ocurrió |

**Conclusión del curso:** la privacidad permite la **autonomía**, la **creatividad** y el **disenso**, elementos esenciales de la libertad personal y de las sociedades democráticas. Cuando se erosiona, las personas cambian su conducta, limitan sus opciones y pierden control sobre su vida.

## Cómo abordar la privacidad

El primer paso es **reconocer que la privacidad importa**. El segundo, pensar cómo asegurar que el software ofrezca una privacidad adecuada si recopila información de personas.

### Regla de oro: no recopilar

La forma **más simple y más eficaz** de proteger la privacidad es **no recopilar información personal a menos que sea absolutamente necesaria**.

> Si no recopilas un dato, no lo puedes filtrar después ni tienes que decidir cómo evitar su mal uso. Eliminar los datos innecesarios es siempre lo mejor para la privacidad.

### Si no hay más remedio que recopilar

1. **Minimiza:** guarda solo la información personal que de verdad necesitas.
2. **Protege:** aplica las protecciones adecuadas, como mínimo las que exigen las leyes y regulaciones.
3. **Revisa qué normas aplican:** puede ser complicado, porque muchas leyes y regulaciones pueden aplicar a la vez (según el país del usuario, el sector, el tipo de dato…).

| Pregunta | Si la respuesta es "no"… |
| --- | --- |
| ¿Necesito este dato para que el sistema funcione? | No lo pidas |
| ¿Necesito el dato completo? | Guarda solo una parte (por ejemplo, el año de nacimiento en vez de la fecha completa) |
| ¿Necesito guardarlo para siempre? | Define un plazo y bórralo cuando venza |
| ¿Necesito que sea identificable? | Anonimízalo o seudonimízalo |

## Leyes y regulaciones de privacidad

Las leyes de privacidad están **muy extendidas** y reciben varios nombres: *privacidad de la información*, *privacidad de datos* o *protección de datos*.

Que afecten o no a tu software **depende del tipo de datos que recopile**:

- En muchos casos, el software **no necesita hacer nada especial** por privacidad.
- En otros casos, estas leyes **importan muchísimo** (salud, finanzas, datos de menores, datos biométricos…).

### Base internacional

La privacidad está reconocida como derecho humano en el **artículo 17 del Pacto Internacional de Derechos Civiles y Políticos** (ONU, 1966):

> Nadie será objeto de injerencias arbitrarias o ilegales en su vida privada, su familia, su domicilio o su correspondencia, ni de ataques ilegales a su honra y reputación. Toda persona tiene derecho a la protección de la ley contra esas injerencias o esos ataques.

[Texto oficial del Pacto (ONU)](https://www.ohchr.org/en/instruments-mechanisms/instruments/international-covenant-civil-and-political-rights)

### Cada país tiene sus propias reglas

Cada país, e incluso cada región dentro de un país, tiene sus propias leyes de privacidad. El curso compara dos enfoques: el de **Estados Unidos** y el de **Europa**.

| Jurisdicción | Enfoque | Norma principal |
| --- | --- | --- |
| Colombia | Ley general | Ley 1581 de 2012 (protección de datos personales) |
| Unión Europea | **Una ley única e integral** | GDPR (Reglamento General de Protección de Datos) |
| Estados Unidos | **Leyes por sector** + leyes estatales | No hay una ley única (ver abajo) |

### Estados Unidos: leyes por sector

EE. UU. **no tiene una ley única e integral** de privacidad. El gobierno federal aplica varias leyes, cada una para un **sector o situación** concreta:

| Ley | Año | Qué protege |
| --- | --- | --- |
| **FERPA** (*Family Educational Rights and Privacy Act*) | 1974 | Registros educativos de estudiantes |
| **HIPAA** (*Health Insurance Portability and Accountability Act*) | 1996 | Datos de salud |
| **COPPA** (*Children's Online Privacy Protection Act*) | 1998 | Datos recopilados de niños |
| **FACTA** (*Fair and Accurate Credit Transactions Act*) | 2003 | Ciertos datos financieros |

#### US Privacy Act de 1974

La [US Privacy Act (5 U.S.C. 552a)](https://www.govinfo.gov/content/pkg/USCODE-2018-title5/pdf/USCODE-2018-title5-partI-chap5-subchapII-sec552a.pdf) regula cómo las **agencias federales** manejan los registros de ciudadanos y residentes permanentes. Les exige:

1. **Recopilar solo** la información relevante y necesaria para su función.
2. **Explicar**, al momento de recopilarla, para qué se necesita y cómo se usará.
3. **Usarla solo** para el propósito declarado, o pedir permiso antes de usarla para otro.
4. **Protegerla** contra accesos o divulgaciones no autorizados.
5. **Permitir que cada persona vea** sus registros y **corrija** los errores.

Estos cinco puntos son, en la práctica, una buena lista de **principios de privacidad** para cualquier sistema.

#### Leyes estatales (ejemplo: California)

| Ley | Qué exige |
| --- | --- |
| **CalOPPA** (*California Online Privacy Protection Act*) | Los sitios o servicios en línea que recopilan datos personales identificables de residentes de California deben **publicar de forma visible su política de privacidad** y cumplirla |
| **CCPA** (*California Consumer Privacy Act*, 2018, vigente desde 2020) | Da a los residentes de California el derecho a **saber qué datos personales** recopiló una empresa y a **negarse a su venta** (*opt-out*) |

> Nota: el curso fecha CalOPPA en 2023, pero la ley es de **2003** (vigente desde 2004); probablemente es un error tipográfico del curso.

### Unión Europea: GDPR

A diferencia de EE. UU., Europa tiene **una sola ley integral**: el **GDPR** (*General Data Protection Regulation*, en español RGPD). Entenderlo ayuda a interpretar casi cualquier otro requisito de privacidad.

#### ¿A quién aplica?

Protege los datos personales de las personas **que están en la UE**:

- **Aunque el tratamiento ocurra fuera de la UE** (por ejemplo, un servidor en Colombia).
- **Aunque las personas no sean ciudadanas europeas** (por ejemplo, un turista en Madrid).

Por eso aplica en muchísimos casos, incluso a empresas de fuera de Europa.

#### Multas

Las infracciones graves pueden costar hasta **20 millones de euros** o el **4 % de la facturación anual mundial** del ejercicio anterior, **lo que sea mayor**.

#### Dato personal (artículo 4)

Según el [artículo 4 del GDPR](https://gdpr-info.eu/art-4-gdpr/), es **toda información sobre una persona física identificada o identificable** (el "interesado"). Es identificable si se la puede identificar, directa o indirectamente, mediante un nombre, un número de identificación, datos de ubicación, un identificador en línea, o uno o varios rasgos de su identidad física, fisiológica, genética, psíquica, económica, cultural o social.

Lo importante: no es solo el dato que identifica a alguien, sino **también todo dato vinculado** a ese dato.

| Ejemplo | ¿Dato personal? |
| --- | --- |
| La dirección postal de una persona | Sí |
| Sus habilidades o preferencias | Sí, **si están vinculadas** (o se pueden vincular razonablemente) a datos que la identifican |

#### Datos sensibles (categorías especiales)

Tienen **restricciones más fuertes** para recopilarlos y tratarlos:

- Origen racial o étnico
- Opiniones políticas, creencias religiosas o filosóficas, afiliación sindical
- Datos genéticos
- Datos biométricos usados para identificar de forma única a una persona
- Datos de salud
- Datos sobre la vida sexual u orientación sexual

#### Tratamiento, responsable y encargado

- **Tratamiento** (*processing*): **cualquier operación** sobre datos personales: recopilar, almacenar, consultar, transmitir o borrar, sea automatizada o no.
- **Responsable** (*controller*): quien **decide el propósito y los medios** del tratamiento.
- **Encargado** (*processor*): un tercero que trata los datos **por cuenta del responsable**.

> Ejemplo: una aseguradora (responsable) contrata a una empresa de software que aloja y procesa los datos de sus clientes (encargado). Ambos deben cumplir el GDPR.

#### Los 7 principios del GDPR

Guían todo el reglamento. Conocerlos permite juzgar si un uso de datos personales es aceptable.

| # | Principio | Qué significa |
| --- | --- | --- |
| 1 | **Licitud, lealtad y transparencia** | Tratar los datos de forma legal, justa y transparente para la persona |
| 2 | **Limitación de la finalidad** | Usar los datos solo para fines compatibles con los fines legítimos por los que se recopilaron |
| 3 | **Minimización de datos** | Recopilar solo lo adecuado para esos fines |
| 4 | **Exactitud** | Mantener los datos exactos y actualizados; borrar o corregir los inexactos |
| 5 | **Limitación del plazo de conservación** | Guardar los datos de forma identificable solo el tiempo necesario |
| 6 | **Integridad y confidencialidad** | Tratar los datos con la seguridad adecuada |
| 7 | **Responsabilidad proactiva** (*accountability*) | El responsable debe cumplir los principios anteriores **y poder demostrarlo** |

El principio 6 conecta directamente con la tríada CIA de la [nota 01](../01-fundamentos-de-seguridad/README.md): sin seguridad, no hay privacidad.

#### Los principios llevados al código

| Principio | En la práctica |
| --- | --- |
| Minimización | El formulario solo pide los campos imprescindibles |
| Limitación de finalidad | Los datos de la cotización no se usan para marketing sin consentimiento |
| Exactitud | El usuario puede editar sus datos desde su perfil |
| Plazo de conservación | Un job (por ejemplo, con BullMQ) anonimiza o borra los datos cuando vence el plazo |
| Integridad y confidencialidad | HTTPS, cifrado en reposo y control de acceso |
| Responsabilidad proactiva | Logs de auditoría y documentación de qué datos se tratan y por qué |

#### Derechos de las personas (solicitudes GDPR)

Seis artículos del GDPR dan derechos concretos a las personas. Pueden contactar al responsable y pedirle que actúe (**solicitudes GDPR**). Como son **exigibles por ley**, el software y los procesos de la organización **deben diseñarse para poder cumplirlos**.

| Derecho | Artículo | Qué puede pedir la persona | Qué necesita el sistema |
| --- | --- | --- | --- |
| **Acceso** | 15 | Saber si se tratan sus datos y recibir una copia e información sobre el tratamiento | Poder encontrar y exportar todos los datos de una persona |
| **Rectificación** | 16 | Corregir o actualizar datos inexactos | Edición de datos (por el usuario o por soporte) |
| **Supresión** ("derecho al olvido") | 17 | En ciertos casos, que se borren sus datos | Borrado real en BD, backups, logs y servicios de terceros |
| **Limitación del tratamiento** | 18 | En ciertos casos, limitar cómo se usan sus datos (se pueden seguir guardando salvo que también pida borrarlos) | Una marca que excluya esos datos de ciertos procesos |
| **Portabilidad** | 20 | Exportar o transferir sus datos en un formato estructurado, de uso común y legible por máquina | Exportación a JSON o CSV |
| **Oposición** | 21 | Oponerse al tratamiento, sobre todo para marketing directo o elaboración de perfiles | Preferencias de opt-out que se respeten en todos los procesos |

#### Bases legales del tratamiento

Para tratar datos personales bajo el GDPR hace falta **al menos una base legal**. Entre ellas:

| Base legal | Cuándo aplica |
| --- | --- |
| **Obligación legal** | El tratamiento es necesario para cumplir una ley |
| **Ejecución de un contrato** | Es necesario para cumplir un contrato **con la propia persona** (normalmente no aplica a un contrato con un tercero, como su empleador) |
| **Interés legítimo** | Es coherente con intereses legítimos del negocio, **salvo que prevalezcan los derechos** de la persona |
| **Consentimiento** | La persona da su consentimiento |

#### Consentimiento válido

Es una de las bases más comunes, pero solo vale si cumple tres condiciones:

1. **Específico e informado:** la persona sabe qué datos se recopilan y para qué se usarán.
2. **Acción afirmativa clara:** por ejemplo, marcar una casilla que **no** viene marcada por defecto.
3. **Revocable libremente** en cualquier momento.

Aun con consentimiento, conviene identificar **otra base legal**, sobre todo si los datos se van a conservar: si la persona lo revoca, el tratamiento se queda sin base.

```html
<!-- ❌ Consentimiento inválido: casilla marcada por defecto -->
<input type="checkbox" name="marketing" checked> Acepto recibir publicidad

<!-- ✅ Consentimiento válido: casilla vacía, finalidad explicada -->
<input type="checkbox" name="marketing">
Acepto recibir ofertas de seguros por correo. Puedo retirar este permiso cuando quiera desde mi perfil.
```

#### Elaboración de perfiles (*profiling*)

Es **cualquier tratamiento automatizado** de datos personales para **evaluar aspectos de una persona** (por ejemplo, calcular su nivel de riesgo para tarificar un seguro).

- Normalmente requiere **consentimiento explícito**, que se puede retirar en cualquier momento.
- Por eso suele exigir **revisión adicional y salvaguardas** extra para proteger esos datos.

#### Recursos

- [Texto oficial del GDPR (EUR-Lex)](https://eur-lex.europa.eu/eli/reg/2016/679/oj)
- [Guía del GDPR — ICO (Reino Unido)](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/)
- [Uso responsable de blockchain con datos personales — CNIL (Francia)](https://www.cnil.fr/sites/default/files/atoms/files/blockchain_en.pdf)
- California Online Privacy Protection Act, capítulo 22, *Internet Privacy Requirements* (secciones 22575–22579)

## Telemetría

La **telemetría** son datos sobre **cómo se usa o cómo rinde** el software. Normalmente se recopilan con un mecanismo de **"llamar a casa"** (*phone home*) integrado en el propio software, que envía esos datos a otro lugar.

### Por qué es delicada

La telemetría trae **muchos problemas de privacidad y confidencialidad**. Lo habitual es ofrecer al usuario una opción (*opt-in*) para compartir estadísticas con los desarrolladores, pero **ese acuerdo puede no ser suficiente**.

### Transparencia y control

El usuario debería **saber del todo** qué datos se envían a qué partes (incluido el propio proveedor) y **poder controlar** esa transferencia. Idealmente puede:

1. **Saber** qué datos se envían.
2. **Entender** quién los recibe.
3. **Decidir** si se comparten o no.

### Criterios de la política de la Linux Foundation

La [política de telemetría de la Linux Foundation](https://www.linuxfoundation.org/legal/telemetry-data-policy) fija estas reglas para sus proyectos. Sirven como checklist para cualquier software que recopile telemetría:

| Criterio | Qué exige |
| --- | --- |
| **Desactivada por defecto** | No se recopila nada por defecto; el usuario debe consentir **antes** de que empiece (opt-in). Los diseños opt-out se consideran problemáticos |
| **Qué es telemetría** | Datos sobre cómo se usa o rinde el software. Las estadísticas agregadas externas (por ejemplo, el total de descargas) no cuentan |
| **Revisión dato por dato** | Cada dato que se propone recopilar se revisa de forma individual |
| **Anonimización total** | Nada que sea dato personal según las leyes aplicables, ni datos del usuario final, ni información sensible o confidencial |
| **Transparencia** | Informar al usuario de todo: qué se recopila, cómo se usa y a quién se distribuye. Documentarlo en la documentación pública del proyecto |
| **Datos compartidos** | Lo recopilado debe estar disponible para toda la comunidad del proyecto |
| **Implementación segura** | El mecanismo debe evitar recopilaciones no intencionadas y no introducir vulnerabilidades, también para quien no acepta |
| **Aprobación previa** | No se empieza a recopilar hasta tener aprobación legal y haber aplicado los cambios solicitados |

**Checklist rápido antes de añadir telemetría:**

- [ ] ¿Está desactivada por defecto y requiere consentimiento explícito?
- [ ] ¿Revisé uno por uno los datos que se envían?
- [ ] ¿Ningún dato es personal, del usuario final o confidencial?
- [ ] ¿Está documentado públicamente qué se envía, a quién y para qué?
- [ ] ¿Si el usuario no acepta, de verdad no sale nada?

## Qué significa para un desarrollador

Proteger la privacidad empieza con **intención**:

- **Recopila solo lo necesario** (minimización de datos): si no lo necesitas, no lo pidas ni lo guardes.
- **Define cómo se maneja** cada dato personal: quién lo ve, cuánto tiempo se guarda y cuándo se borra.
- **Conoce la ley**: las regulaciones (Ley 1581, GDPR, etc.) marcan los límites y también son **requisitos** (ver [nota 02](../02-requisitos-de-seguridad/README.md)).

```js
// ❌ Devuelve el documento completo, con datos personales que el cliente no necesita
res.json(user);

// ✅ Devuelve solo lo necesario
res.json({ id: user.id, name: user.name });
```

## Ideas clave

- **Privacidad = proteger los datos personales contra el abuso.**
- Seguridad y privacidad están **relacionadas pero son distintas**: la seguridad es necesaria, pero no suficiente.
- La privacidad sostiene la **autonomía y la libertad**.
- La mejor protección es **no recopilar**; si no queda más remedio, **minimizar y proteger**, como mínimo según la ley.
- Como desarrollador: **recopila lo mínimo, define su manejo y cumple la ley**.
