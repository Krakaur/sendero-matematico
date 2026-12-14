# Compilación y distribución Android

La edición WebView de Sendero 0.33.4 para Android tiene identificador `org.krakaur.sendero`, compilación 10, API mínima 23 y objetivo 36. Conserva el acceso a juegos y datos locales sin red y permite la entrega al aula vinculada. En un teléfono con WebView anterior al mínimo la aplicación indica cómo actualizar el motor. La edición independiente de `native-android/` mantiene su propia numeración. [Guía de la edición nativa](ANDROID-NATIVO.md).

La edición firmada está disponible desde la portada de Sendero y en el repositorio del autor. Se comprobó su instalación sobre la versión anterior y la continuidad del reto en el moto g14. [Descargar la APK 0.33.4](https://raw.githubusercontent.com/Krakaur/sendero-matematico/main/descargas/Sendero-0.33.4-Android.apk) · [Huella SHA-256](../descargas/SHA256SUMS-0.33.4.txt) · [Bitácora de actualización](VALIDACION-MOTO-G14.md)

Para una validación de laboratorio, `gradle -p android assembleAulaLocal` genera el paquete independiente `org.krakaur.sendero.aulaqa`. Sus solicitudes de aula se dirigen al servidor sintético en el puerto 4180 de la conexión USB. La compilación de distribución utiliza el servicio HTTPS de Sendero. Las APK comparten la lógica de entrega y conservan bases de datos separadas en Android.

## Paquetes y firma

La APK sirve para instalación directa; el AAB es el paquete preparado para una futura carga en Google Play y no se instala directamente. Ambos usan la misma identidad de aplicación y una clave de firma persistente. La clave privada y su contraseña no forman parte del repositorio ni de las descargas. Cambiar la clave o perderla puede impedir actualizar las instalaciones directas existentes; la futura configuración de Play App Signing debe considerar esa continuidad. La firma Android identifica continuidad de publicación; no representa validación educativa ni aprobación de una tienda.

La compilación se ejecuta desde el flujo `Android package`, con JDK 17, Gradle 8.13 y Android Gradle Plugin 8.11.1. Se generan APK y AAB de release, se reduce código y recursos no utilizados y se ejecuta Android Lint. Las fuentes web se incluyen como assets sin descargar actividades en el primer arranque. El script de verificación compara sus bytes con las fuentes, rechaza bibliotecas nativas inesperadas, exige en la APK los permisos `android.permission.INTERNET` (conexión al aula) y `android.permission.ACCESS_NETWORK_STATE` (consulta del estado de la red), rechaza permisos adicionales y fija un límite de 8 MB decimales para la APK.

Para reproducir la compilación, configura el SDK Android y JDK 17, y ejecuta `gradle -p android assembleRelease bundleRelease lintRelease` con Gradle 8.13. La firma se obtiene de las variables `SENDERO_KEYSTORE` y `SENDERO_STORE_PASSWORD`; nunca deben incorporarse a comandos publicados, archivos de proyecto o registros. El flujo de GitHub usa los secretos `SENDERO_KEYSTORE_BASE64` y `SENDERO_STORE_PASSWORD`. Sin la clave de publicación pueden generarse paquetes de prueba, pero no actualizaciones compatibles con la firma distribuida.

## Instalación y uso acompañado

Una persona adulta descarga la APK de la publicación oficial. El instalador puede solicitar autorización para instalar desde esa fuente; si una política del equipo lo impide, debe intervenir quien administra el dispositivo. No se requieren configuraciones de Chrome ni opciones de desarrollador. Antes de entregar el teléfono al estudiante conviene probar inicio, una actividad, cierre y reapertura sin conexión.

La APK utiliza el motor WebView del sistema. Conviene comprobar su compatibilidad donde haya conexión para actualizarlo. Los informes pueden guardarse mediante el selector de documentos de Android. Con un aula vinculada y la conexión habilitada, Sendero también entrega los resultados al servidor del aula y muestra el acuse.

Una instalación admite hasta ocho perfiles locales. En un equipo compartido, cada estudiante debe abrir el suyo para que las actividades queden asociadas a su identificador. Antes de desinstalar o borrar los datos, hay que exportar los informes que se necesiten y comprobar los acuses del aula.

## Preparación para Google Play

Compilar una APK no demuestra cumplimiento integral ni garantiza aceptación. Se preparan un AAB, identificador estable, versión, firma, recursos incluidos, recursos sin publicidad y acceso al aula mediante el permiso de Internet. La política de nivel objetivo consultada exige API 36 para nuevas aplicaciones y actualizaciones desde el 31 de agosto de 2026. Los requisitos deben revisarse de nuevo en la fecha efectiva de envío. [Nivel objetivo de API](https://developer.android.com/google/play/requirements/target-sdk), [distribución de app bundles](https://developer.android.com/guide/app-bundle).

Antes de publicar faltan la cuenta y verificación del desarrollador, la configuración de Play App Signing, ficha y capturas, declaración de audiencia, clasificación de contenido, revisión de Seguridad de los datos y política de privacidad acorde al comportamiento efectivo. También debe revisarse si corresponden pruebas cerradas según la fecha y tipo de cuenta. El prototipo está dirigido a niños; no puede eludir las obligaciones de Familias simplemente declarándolo como aplicación para adultos. Los enlaces externos y la exportación de informes requieren revisión específica del flujo para adultos. [Políticas de Familias](https://support.google.com/googleplay/android-developer/answer/9893335?hl=es), [pruebas para cuentas personales nuevas](https://support.google.com/googleplay/android-developer/answer/14151465?hl=es).

El uso de WebView no concede ni impide automáticamente la aceptación: deben evaluarse funcionalidad, contenido, experiencia y cumplimiento completo. Sendero incorpora actividades, progreso local y transferencia de documentos; la revisión de la tienda sigue siendo independiente. No se ha enviado esta versión a Google Play ni se declara aprobada.

Para App Store de Apple se necesita una aplicación iOS y su proceso de compilación, firma, pruebas y revisión. Ni la APK ni el AAB pueden publicarse como aplicaciones iOS.

## Verificación pendiente en campo

La evaluación debe cubrir al menos teléfonos reales representativos del entorno: memoria limitada, almacenamiento lento o casi lleno, distintas versiones de WebView, ausencia de red desde la primera apertura, cierre forzado, cambio de orientación, texto ampliado y uso del selector de archivos. Deben medirse tamaño instalado, memoria, arranque y latencia de respuesta. El peso de descarga y las pruebas en emulador no bastan para afirmar funcionamiento satisfactorio en toda la gama baja.

El análisis complementario de certificados, reputación, costes y canales está en [Firma y distribución](FIRMA-Y-DISTRIBUCION.md). La consulta es preparatoria: no se han tramitado cuentas, certificados comerciales o envíos a tiendas.
