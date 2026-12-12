# Protocolo de publicación formal

Regla del autor (11 de diciembre de 2026): toda declaración de uso de IA va acompañada de su bitácora, en un archivo adjunto que señale su participación crítica, **en cada publicación formal**.

Una publicación formal es la que genera un DOI: una publicación (*release*) de GitHub, que Zenodo archiva automáticamente, o un registro creado a mano en Zenodo. Las actualizaciones ordinarias de la página web no lo son.

## Cuándo

- Programa: sólo en hitos acordados. El primero, al cerrar C29 con la APK actualizada y probada en teléfono. El siguiente, cuando el piloto permita elevar el TRL. Se cita siempre el DOI de concepto.
- Materiales (hojas, guía docente): registro propio en Zenodo; pueden publicarse antes y actualizarse como versiones nuevas.

## Antes de publicar

1. Pruebas automáticas en verde y documento del ciclo al día.
2. `docs/PENDIENTES.md` y `CITATION.cff` actualizados (versión y fecha).
3. Bitácora al día, con la entrada de la autorización de esta publicación.
4. Generar los adjuntos: `python3 tools/release/adjuntos.py <versión> <carpeta>`. Produce `DECLARACION-IA-<versión>.pdf` y `BITACORA-AUTORIA-<versión>.pdf`.
5. El autor lee los dos PDF. La bitácora contiene citas literales suyas y un registro en Zenodo no se puede borrar.
6. Autorización expresa del autor para esa publicación.

## Al publicar

- Adjuntar los dos PDF a la publicación (como archivos del *release* de GitHub o del registro de Zenodo).
- Sin afiliación institucional mientras el autor no indique otra cosa: es un proyecto independiente.
- Licencias: código MIT; contenidos CC BY-SA 4.0.
- Anotar en la bitácora el DOI obtenido.

## Lo que no se publica

Credenciales, invitaciones, enlaces de sesión, rutas de carpetas privadas, lecturas de cuotas y cualquier dato de personas reales.
