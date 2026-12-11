# Propuesta · Panel docente simple sin perder funciones (C26)

Criterio del autor: simplificar «no implica quitar opciones, ventajas o beneficios». La referencia es Arcademics, que organiza el trabajo docente en tres verbos —inscribir, asignar y analizar— y deja el resto a un clic de distancia.

## 1. Diagnóstico (fase 1, maestra Rosa)

- **Disperso.** Lo docente está repartido entre Docentes, Mi grupo, `docentes.html` y Mi progreso.
- **Mezclado.** La pestaña Docentes empieza con «Compartir con mi docente», que es una función del estudiante. Dos botones descargan el mismo archivo con nombres distintos.
- **Largo y con jerga.** Sin datos ocupa unas 11 pantallas de teléfono. «Recibir informes» queda en la quinta pantalla. Hay jerga técnica: «cierres», «partición exclusiva», «catálogo versionado admisible», «denominador de cobertura».
- **Informes recibidos (R01–R02).** Aparecen como un código de 36 caracteres. No dicen escuela, grado, grupo ni número de lista, y no se pueden exportar a CSV.
- **Errores en inglés técnico (R03–R04).**

## 2. Arquitectura propuesta

Una sola pantalla docente con cuatro pestañas. Todo lo que hoy existe se conserva y se reubica.

| Pestaña | Pregunta que responde | Contenido (actual → reubicado) |
|---|---|---|
| **Mi grupo** | ¿Quiénes son y quién ya entró? | Crear grupo y enlace de WhatsApp; lista con nombres sólo en el dispositivo; liberar número; tarjetas con código; cuenta portátil. |
| **Asignar** | ¿Qué van a practicar? | Tareas y rutas; talleres y misiones asignados; sala del aula (carrera de cuatro); «Campeonato del grupo». Nuevo: asignar por número de lista, como el contenido personalizado de Arcademics. |
| **Resultados** | ¿Cómo van y qué reforzar? | Resumen del día; fluidez del grupo (mapa por operación); retos más fallados; tendencia por estudiante (detalle al tocar); participaciones multijugador; agregar resultados desde archivo; exportar CSV (incluidos los recibidos); investigación (opcional). |
| **Ajustes** | Casi nunca se usa | Servidor del aula; copia protegida; privacidad y borrado; «Detalles técnicos» (auditoría de cierres y filtros, para investigación). |

Las funciones del estudiante («Compartir con mi docente», «Mi escuela, grado, grupo y número», nube personal) pasan a **Mi progreso**. Así cada pantalla tiene un solo dueño.

## 3. Lo que falta construir

1. **Enrutamiento por rol.** El perfil docente abre el panel en «Resultados» si ya hay datos, o en «Mi grupo» si no.
2. **Resumen del día** arriba de Resultados, en una tarjeta: cuántos jugaron, qué hecho falló más y quién necesita apoyo. Equivale a «Class Fluency» y «Most-Missed Problems».
3. **Informes recibidos integrados a la lista.** Cada archivo se identifica por escuela, grado, grupo y número de lista (ya vienen en el JSON). Se nombra «4.º B · Nº 12» y se cruza con la lista local para mostrar el nombre.
4. **Un solo selector de archivos** que reconozca el tipo: informe, proyecto, misión o participación. Mensajes de error en español claro.
5. **Exportar CSV en español:** fecha local, «sí/no», tiempos redondeados y una columna con el nombre local, si existe.
6. **Glosario visible y texto llano.** «Cierres» se vuelve «partidas terminadas»; «denominador de cobertura», «retos posibles», etc.
7. **Divulgación progresiva.** Cada bloque muestra una línea y un botón «Ver más». El detalle no se borra, se pliega.
8. **Pruebas.** Recorrido de Rosa repetido como prueba automática: «Recibir informes» debe estar como máximo a 2 toques del inicio del panel, sin palabras del glosario prohibido.

Estimación: dos ciclos. C26 para la arquitectura y la reubicación (sin funciones nuevas). C27 para el resumen del día, los informes integrados y el CSV.
