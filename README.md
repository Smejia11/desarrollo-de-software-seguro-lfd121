# Desarrollo de software seguro (LFD121)

Notas, recursos y ejercicios del curso **[Developing Secure Software (LFD121)](https://trainingportal.linuxfoundation.org/courses/developing-secure-software-lfd121)** de la Linux Foundation, desarrollado por la **OpenSSF (Open Source Security Foundation)**.

## Sobre el curso

El software moderno está bajo ataque constante, pero muchos desarrolladores nunca aprendieron a contrarrestar esos ataques. Este curso explica los **fundamentos del desarrollo de software seguro**, empezando por lo básico de la ciberseguridad, como qué significa realmente la gestión de riesgos.

- **Autor / instructor:** David A. Wheeler (Director de Open Source Supply Chain Security, Linux Foundation)
- **Modalidad:** en línea, a tu propio ritmo
- **Duración aproximada:** 14–18 horas
- **Costo:** gratuito (certificado de finalización gratuito)
- **Nivel:** intermedio (requiere conocer los fundamentos del desarrollo de software)
- **Dirigido a:** desarrolladores de software (open y closed source), profesionales DevOps, ingenieros de software y desarrolladores web

## Estructura del curso

El curso se organiza en tres partes:

1. **Requisitos, diseño y reutilización** — gestión de riesgos, pensar como un atacante, requisitos de seguridad, diseño seguro y reutilización segura de software (dependencias).
2. **Implementación** — prácticas de codificación segura: validación de entradas, manejo seguro de salidas, criptografía, gestión de secretos y errores comunes.
3. **Verificación y temas especializados** — pruebas de seguridad, análisis estático y dinámico, modelado de amenazas, despliegue y métodos formales.

## Conceptos base

- **Tríada CIA:** Confidencialidad, Integridad y Disponibilidad.
- **AAA:** Autenticación (¿quién eres?), Autorización (¿qué puedes hacer?) y Auditoría (registro de eventos).
- **Pensar como un atacante** antes de escribir o modificar el código.
- **La seguridad es un proceso**, no un estado final.

## Recursos oficiales

- Curso: https://trainingportal.linuxfoundation.org/courses/developing-secure-software-lfd121
- Contenido abierto del curso (OpenSSF): https://github.com/ossf/secure-sw-dev-fundamentals
- OpenSSF: https://openssf.org

## Notas

1. [Conceptos básicos de seguridad](01-fundamentos-de-seguridad/README.md) — tríada CIA y AAA
2. [Requisitos de seguridad](02-requisitos-de-seguridad/README.md) — qué son, leyes y regulaciones, dónde registrarlos
3. [Objetivos comunes de seguridad](03-objetivos-de-seguridad/README.md) — de los objetivos a los requisitos, no repudio
4. [Cómo identificar requisitos de seguridad](04-identificar-requisitos/README.md) — sujeto/objeto, casos de abuso y mal uso, modelo de atacante, Common Criteria
5. [Confianza y seguridad](05-confianza/README.md) — confiable vs confianza, usuario no confiable
6. [Privacidad](06-privacidad/README.md) — qué es, relación con la seguridad, por qué importa
7. [Gestión de riesgos](07-gestion-de-riesgos/README.md) — qué es un riesgo, el riesgo cero no existe, pensar en riesgos desde el diseño
8. [Defensa en amplitud](08-defensa-en-amplitud/README.md) — la seguridad en cada fase del ciclo de desarrollo
9. [Seguridad en operaciones](09-seguridad-en-operaciones/README.md) — NIST Cybersecurity Framework: proteger, detectar, responder
10. [Vulnerabilidades](10-vulnerabilidades/README.md) — qué son, divulgación coordinada, CVE, CWE, OWASP Top 10 y CWE Top 25
11. [Diseño seguro](11-diseno-seguro/README.md) — principios de Saltzer y Schroeder, mínimo privilegio, mediación completa, TOCTOU, hardening
12. [Reutilizar software de forma segura](12-reutilizacion-de-software/README.md) — evaluar OSS, typosquatting, confusión de dependencias, SBOM, actualizar e interfaces obsoletas
13. [Validación de entrada](13-validacion-de-entrada/README.md) — validar formatos de datos, JSON y JSON Schema
14. [Procesamiento seguro de datos](14-procesamiento-seguro-de-datos/README.md) — datos no confiables, credenciales, seguridad de memoria y comportamiento indefinido
15. [Llamar a otros programas](15-llamar-a-otros-programas/README.md) — inyección SQL y de comandos, rutas seguras, errores, logs y DoS
16. [Envío de salida](16-envio-de-salida/README.md) — XSS, cabeceras HTTP de endurecimiento y formato seguro
17. [Parte 3: Verificación y temas especializados](17-parte-3-verificacion-y-temas-especializados/README.md) — objetivos: SAST, SCA, fuzzing, STRIDE, despliegue, métodos formales
18. [Verificación](18-verificacion/README.md) — límites de las herramientas, SAST, SCA, pruebas y cobertura, fuzzing, escáneres web
19. [Modelado de amenazas](19-modelado-de-amenazas/README.md) — cuándo y cómo modelar, DFD, STRIDE y ejercicios
20. [Criptografía](20-criptografia/README.md) — AES-GCM, hashes, clave pública, CSPRNG, contraseñas (Argon2id), TLS, tiempo constante, poscuántica
21. [Otros temas](21-otros-temas/README.md) — divulgación de vulnerabilidades, casos de aseguramiento, CI/CD seguro, despliegue, IA, métodos formales, OWASP Top 10 y CWE Top 25

## Progreso

| Módulo | Estado |
| --- | --- |
| Conceptos básicos de seguridad | Completado |
| Requisitos de seguridad | Completado |
| Objetivos comunes de seguridad | Completado |
| Cómo identificar requisitos de seguridad | Completado |
| Confianza y seguridad | Completado |
| Privacidad | Completado |
| Gestión de riesgos | Completado |
| Defensa en amplitud | Completado |
| Seguridad en operaciones | Completado |
| Vulnerabilidades | Completado |
| Diseño seguro | Completado |
| Reutilizar software de forma segura | Completado |
| Validación de entrada | Completado |
| Procesamiento seguro de datos | Completado |
| Llamar a otros programas | Completado |
| Envío de salida | Completado |
| Parte 3: introducción | Completado |
| Verificación | Completado |
| Modelado de amenazas | Completado |
| Criptografía | Completado |
| Otros temas | Completado |
| Parte 1 — Requisitos, diseño y reutilización | Completado |
| Parte 2 — Implementación | Completado |
| Parte 3 — Verificación y temas especializados | Completado |

✅ **Curso completado** — certificado emitido el 4 de diciembre de 2026 ([insignia en Credly](https://www.credly.com/)).

---

Repositorio personal de estudio. El contenido del curso es propiedad de la Linux Foundation / OpenSSF.
