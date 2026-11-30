# 12 · Reutilizar software de forma segura

> Presenta: **Christopher Robinson (CRob)**, presidente del Consejo Asesor Técnico (TAC) de la OpenSSF y enlace del grupo de trabajo de Buenas Prácticas para Desarrolladores.

Hoy casi nunca se desarrolla todo desde cero: se **reutiliza mucho software**. De hecho, en promedio, **la mayor parte de un producto de software es software reutilizado**.

Este capítulo explica cómo reutilizar software pensando en la seguridad: **elegirlo, descargarlo, instalarlo y actualizarlo**. Reutilizar software más seguro, en general, da resultados más seguros.

> En un proyecto Node.js típico, tu código es una parte pequeña: la mayoría está en `node_modules`. Lo que entra ahí también forma parte de tu superficie de ataque.

## Objetivos del capítulo

Al terminar, deberías poder explicar:

1. El **impacto vital** que tiene el software externo en la seguridad.
2. Cómo tener en cuenta la seguridad al **elegir** software.
3. Cómo tener en cuenta la seguridad al **descargar e instalar** software.
4. La importancia de **actualizar** el software reutilizado.
5. La importancia de **evitar o reemplazar interfaces obsoletas**.

## Ideas clave

- La mayor parte de un producto de software es **software reutilizado**: su seguridad es tu seguridad.
