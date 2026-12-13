# Contribuciones a Sendero Matemático

**Dirk Hans Krakaur Floranes** dirige el proyecto. Esta relación documenta las decisiones de diseño que pueden vincularse con sus indicaciones, las tareas ejecutadas con herramientas y el alcance de la revisión de laboratorio. Corte del 13 de diciembre de 2026. [Bitácora de autoría](BITACORA-AUTORIA.md) · [Expediente de decisiones](EXPEDIENTE-AUTORIA.md)

## Contribuciones de Dirk Hans Krakaur Floranes

| Decisión documentada | Consecuencia en Sendero |
| --- | --- |
| Definió el uso escolar y doméstico con conectividad intermitente. Pidió pocos pasos para entrar, jugar sin red y entregar el resultado al volver a conectarse. | El alumno puede practicar en casa y la docente consultar después la actividad del grupo. [Bitácora](BITACORA-AUTORIA.md) |
| Condujo la comparación con Arcademics desde el lugar del alumno y del profesor. Seleccionó el mapa por operación y, para la regata, los rivales visibles y el impulso al acertar. | El juego y el panel se evalúan con criterios distintos. En Río interesa que el niño perciba su avance. En el panel interesa a qué alumno y a qué operación corresponde la práctica. [Expediente de decisiones](EXPEDIENTE-AUTORIA.md) |
| Objetó la supresión del reloj y de la corrección en la sonda. Acordó opciones para el grupo y una señal breve al responder, con explicación al terminar. | La ficha distingue los aciertos por minuto en la ventana de evaluación, la precisión y las condiciones de aplicación. [Ficha de la sonda](FICHA-SONDA-v1.md) |
| Definió como criterio de aceptación recuperar la trayectoria del mismo niño tras cambiar de dispositivo. Confirmó que el investigador pudiera descargar directamente las series autorizadas y que el retiro excluyera a ese participante en la siguiente descarga. | En laboratorio se siguieron la entrega al aula, el tiempo por juego, la vista docente y el acceso del investigador para la misma trayectoria. [Plan integrado](PLAN-INTEGRADO-C26-C29.md) · [Prueba de tarjetas y trayectorias](C27-TARJETAS-Y-TRAYECTORIAS.md) |

## Ejecución técnica asistida y revisión

**Claude (Anthropic)** asistió en la implementación y documentación de la sonda semanal, las opciones de grupo y la gráfica por serie. Dos cambios del repositorio permiten inspeccionar las modificaciones concretas. [Pantalla de la sonda, 0.30.0](https://github.com/Krakaur/sendero-matematico/commit/795cba5c3564543c8dac7459edfcdf15d066245a) · [Opciones y gráfica, 0.32.0](https://github.com/Krakaur/sendero-matematico/commit/357fe6407bc9da76bb98d79651ac730f6de70d37)

**Codex (OpenAI)** asistió en la corrección del cálculo y del guardado, la implementación de tarjetas y trayectorias por juego, y las pruebas de la APK, el panel y el canal de investigación. Los cambios y el informe de C27 documentan esos trabajos. El nombre registrado por Git identifica la cuenta o herramienta consignada en cada cambio. La atribución de las decisiones de diseño procede de la bitácora y del expediente. [Medición, guardado y entrega, 0.32.2](https://github.com/Krakaur/sendero-matematico/commit/1905ade0d2eda377813e11735e3a6e08ab8ee2a8) · [Tarjetas y trayectorias, 0.33.0](https://github.com/Krakaur/sendero-matematico/commit/aac395398bb148b18ab8e1a5c44611c9f4f93f7f) · [Informe de laboratorio de C27](C27-TARJETAS-Y-TRAYECTORIAS.md)

En los ensayos de diciembre, agentes de Codex operaron los controles con perfiles sintéticos. Un agente asumió el papel docente y consultó las vistas autorizadas. Otro contrastó los registros de origen con los acuses, los indicadores y las descargas. Estos papeles identifican quién realizó cada comprobación técnica. La reproducción por otra persona y su dictamen nominal siguen pendientes para el expediente académico. Las decisiones de septiembre y octubre que la bitácora señala como reconstruidas quedan abiertas a precisión por el autor. [Verificación del recorrido de laboratorio](C27-TARJETAS-Y-TRAYECTORIAS.md) · [Bitácora de autoría](BITACORA-AUTORIA.md)
