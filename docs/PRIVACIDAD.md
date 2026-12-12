# Privacidad de Sendero

Versión del aviso: 14 de octubre de 2026. Desarrollo: Dirk Hans Krakaur Floranes. Contacto público sobre el software: [repositorio de Sendero](https://github.com/Krakaur/sendero-matematico/issues). No publiques nombres, expedientes ni informes de menores en ese canal.

## Partidas compartidas de la web 0.8.0

«Dos en esta pantalla» conserva el recorrido en el almacenamiento de la pestaña para poder recuperarlo tras una recarga. «Elegir otra experiencia» o terminar el recorrido desde la pausa elimina esa copia; cerrar la pestaña normalmente termina su almacenamiento de sesión, aunque algunos navegadores restauran sesiones. La copia no se incorpora al expediente individual.

Al elegir crear o entrar en una sala por enlace se utiliza PeerServer Cloud, en `0.peerjs.com`, para conectar navegadores, y servidores STUN de Google para descubrir rutas de conexión. Estos servicios reciben metadatos técnicos, incluida información de red. Las partidas viajan por canales WebRTC cifrados entre participantes; se comparten ejercicios, respuestas, ayudas, tiempos y nombres predefinidos de personajes. No se envían alias, contraseñas, historial ni expediente individual. Las aplicaciones de los participantes reciben el estado compartido y podrían conservarlo fuera del control de Sendero.

La invitación incluye una llave aleatoria: quien la recibe puede intentar entrar mientras haya plazas y la sala no haya empezado. No acredita identidad. No existen buscador público de salas, chat, cámara o micrófono. La señalización externa se activa solo al elegir el juego en línea. No se contrató alojamiento ni se desplegó un servidor de partidas o TURN propio. Algunas redes impiden la conexión. Cerrar la sala finaliza sus conexiones; no borra copias que otra persona pudiera haber hecho.

## Proyectos y continuidad web 0.9.0

Los proyectos guardan construcciones comprobadas, explicaciones elegidas, uso de pistas, comprobaciones posteriores y una nota libre opcional de hasta 600 caracteres. Esas notas se almacenan localmente y pueden incluir información personal si se escribe en ellas. La entrega de proyectos y notas al aula requiere activar expresamente la casilla correspondiente; las sesiones aritméticas conservan el permiso de entrega establecido al vincular la invitación. Desactivar la casilla detiene envíos futuros y no borra informes ya entregados.

Una sala por enlace conserva en el almacenamiento de sesión una identidad aleatoria de reconexión; el anfitrión conserva también el estado compartido y los secretos de reconexión de la sala. Esto permite recargar la misma pestaña. No es una cuenta pública ni una copia permanente: cerrar o borrar la sesión puede perder la recuperación. El razonamiento compartido no incorpora la nota libre individual.

La copia remota es una acción explícita disponible únicamente con invitación a un servidor configurado. El contenido del respaldo, incluido el alias, se cifra con AES-256-GCM antes de enviarlo; el servidor recibe el código de perfil, invitación, revisión, fecha y contenido cifrado. La contraseña del respaldo no se envía. El receptor guarda por separado los informes educativos autorizados, que no tienen ese cifrado de extremo a extremo. No se fusionan cambios de dispositivos: una revisión remota más reciente impide sobrescribirlos. Revocar la invitación borra su copia remota e impide nuevos accesos; los informes recibidos permanecen. No hay recuperación de una contraseña de copia olvidada ni servidor público suministrado por el proyecto.

## Datos dentro del dispositivo

Actualización 0.4.0: también web y Windows tienen hasta ocho perfiles locales con alias y contraseña. El rol docente es una elección local, no una identidad acreditada. Los respaldos completos se cifran; los datos activos no. Los informes JSON/CSV ordinarios siguen sin cifrado. La carrera añade modalidad, calibración de rivales y tiempo activo a los registros; no añade jugadores reales ni comunicación entre menores.

La edición **Sendero Nativo 0.2.0** añade hasta ocho alias locales y credenciales derivadas con sal para separar usuarios del teléfono. Guarda sus datos en SQLite; no transmite alias ni contraseñas y no los incluye en informes. Cada perfil conserva por separado su práctica y los informes que recibe. No hay recuperación remota de contraseña. Esta protección de acceso no cifra toda la base ni los archivos exportados. Las características de sonido y navegador descritas para la edición anterior no corresponden a la interfaz nativa. Detalles y límites en [Android nativo](ANDROID-NATIVO.md).

Sendero guarda un código de perfil generado localmente, ejercicios, respuestas, errores, pistas solicitadas, solución mostrada, dificultad, fechas, estimaciones de tiempo de interacción y avance. También conserva las preferencias de sonido y los informes que un adulto importe en la sección docente. No solicita nombre, correo, escuela, ubicación, cámara, micrófono ni identificadores publicitarios.

Estos registros sirven para continuar la práctica y producir informes locales. El desarrollo no recibe automáticamente respuestas ni informes, no integra publicidad ni analítica y no lleva a cabo investigación con datos infantiles. La APK Android no declara permiso de internet. Los datos se conservan en el dispositivo hasta que se borren, se eliminen los datos de la aplicación o se desinstale; la conservación también depende del sistema y del espacio disponible.

## Registro de uso y contexto técnico (C27, desde la 0.31.0)

Cada partida que se empieza en los caminos, en Río rápido o en el reto de la semana deja un registro en el dispositivo: juego, fechas de inicio y fin, si se terminó o se dejó, número de respuestas y tiempo de respuesta. Lleva siete categorías técnicas amplias (plataforma, familia del sistema, clase de pantalla, tipo de control, rango de núcleos, rango de memoria y si había conexión). No se guarda el agente de usuario, el modelo, la resolución ni un identificador del aparato, y el formato no admite texto libre. Con un aula vinculada, ese registro y los retos de la semana se envían al servidor del aula (ruta `/use`); sin aula, sólo salen si se exportan a mano.

## Exportación y recepción

En web/Windows, una invitación docente puede activar entrega automática de sesiones completas al servidor que identifica. La interfaz pide confirmación del destino. El servidor recibe códigos persistentes, fechas, respuestas y tiempos; no recibe alias ni contraseñas del perfil. La clave de invitación queda localmente almacenada y debe tratarse como privada. Puede desvincularse desde Docentes. La recepción técnica no confirma lectura ni evaluación del docente. No existe actualmente alojamiento público provisto por el proyecto; solo se probó el servicio local con registros sintéticos. La edición Android mantiene entrega manual y no solicita acceso a internet.

La persona usuaria puede exportar un archivo JSON o CSV y elegir dónde guardarlo. En Android se usa el selector de documentos del sistema; si se elige un proveedor de almacenamiento en la nube instalado en el teléfono, ese proveedor aplica sus propias condiciones. El juego no verifica la identidad del receptor ni confirma la entrega al docente. Corresponde a la persona adulta autorizada decidir el medio y destinatario.

Los códigos persistentes, fechas y secuencias de práctica pueden permitir vincular registros. Los informes no deben denominarse anónimos. Su relación con nombres o expedientes escolares debe mantenerse fuera del repositorio público y bajo control institucional.

## Web y enlaces externos

La versión web se aloja en GitHub Pages. Al abrirla, GitHub puede procesar datos técnicos de acceso conforme a su [declaración de privacidad](https://docs.github.com/es/site-policy/privacy-policies/github-general-privacy-statement). Eso no implica que GitHub reciba el contenido de los informes guardados localmente. Los enlaces a documentación o descargas abren sitios externos, con sus propias prácticas de tratamiento.

## Borrado y cambios de finalidad

La opción «Borrar datos locales» de la sección Acerca de elimina el progreso y los informes guardados dentro del juego en ese dispositivo. No elimina las copias previamente exportadas; estas deben gestionarse donde se hayan guardado o entregado. Conviene conservar las copias necesarias antes de desinstalar o borrar datos.

Antes de desplegar un receptor docente real, la institución debe especificar responsable, destino, conservación, acceso y procedimientos de información aplicables. La investigación necesita un procedimiento separado y sigue desactivada. La existencia de una función de exportación no constituye consentimiento para investigación ni autoriza al desarrollador a reutilizar registros.
