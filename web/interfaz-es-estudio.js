import {comun} from './interfaz-es-comun.js';
// Catálogo de interfaz en español. Las claves identifican la escena y el texto presentado.
import {rotulosHTML} from './interfaz-html.js';

export const investigacion = Object.freeze({
  "cambioLaAutorizacionConsultaDeNuevo": "Cambió la autorización. Consulta de nuevo.",
  "laLlaveYaNoEsValida": "La llave ya no es válida.",
  "laSerieNoCorrespondeALaMismaRevision": "La serie no corresponde a la misma revisión.",
  "participante": "Participante",
  "juego": comun.juego,
  "camino": "Camino",
  "modalidad": "Modalidad",
  "nivel": "Nivel",
  "terminadas": "Terminadas",
  "abandonadas": "Abandonadas",
  "respuestas": "Respuestas",
  "intentos": "Intentos",
  "aciertos": "Aciertos",
  "minutosActivos": "Minutos activos",
  "sinTiempo": "Sin tiempo",
  "otroJuego": "Otro juego",
  "otroCamino": "Otro camino",
  "sinCamino": "Sin camino",
  "otraModalidad": "Otra modalidad",
  "ritmoPorSemanaDeLaFormaLosValores": "Ritmo por semana de la forma. Los valores se incluyen en la tabla.",
  "elIntervaloQuedaFueraDelPeriodoAutorizado": "El intervalo queda fuera del periodo autorizado.",
  "semanasDesdeElLunesUtcLaPrimeraY": "Semanas desde el lunes (UTC). La primera y la última pueden estar cubiertas sólo en parte.",
  "periodoObservado": "Periodo observado",
  "registro": "Registro",
  "juegoOForma": "Juego o forma",
  "tiempoActivo": "Tiempo activo",
  "respondidos": "Respondidos",
  "observacion": "Observación",
  "sinDato": "Sin dato",
  "sinRitmo": "Sin ritmo",
  "sinPrecision": "Sin precisión",
  "consultandoAutorizacionesYRegistros": "Consultando autorizaciones y registros…",
  "revisaLaDireccionDelServidor": "Revisa la dirección del servidor.",
  "noHayPeriodoAutorizadoParaEstaDescarga": "No hay periodo autorizado para esta descarga.",
  "seleccionaVerSemanasParaAplicarElIntervalo": "Selecciona Ver semanas para aplicar el intervalo."
});
export const investigacionHTML = rotulosHTML(investigacion);

export const hojas = Object.freeze({
  "senderoMatematicoElNidoDeLosNumerosHojaDirk": "Sendero Matemático · El nido de los números · hoja {0} · Dirk Hans Krakaur Floranes · Contenido con licencia CC BY-SA 4.0",
  "nivelNumerosHasta": "Nivel {0} · números hasta {1}",
  "senderoElNidoDeLosNumerosN": "Sendero · El nido de los números · N{0}-{1}",
  "elNidoDeLosNumeros": comun.elNidoDeLosNumeros,
  "nombre": "Nombre:",
  "fecha": "Fecha:",
  "claveYGuiaParaDocentes": "Clave y guía para docentes",
  "claveDeRespuestas": "Clave de respuestas",
  "paraQueSirve": "Para qué sirve",
  "antesDeSumarYRestarCadaNinaY": "Antes de sumar y restar, cada niña y cada niño necesita contar con seguridad, saber qué número sigue y cuál va antes, comparar cantidades y formar números con grupos de diez. Esta hoja practica esas bases. No lleva calificación: sirve para ver qué idea conviene reforzar.",
  "comoUsarla10A15Minutos": "Cómo usarla (10 a 15 minutos)",
  "leaEnVozAltaCadaIndicacionSiEl": "Lea en voz alta cada indicación si el grupo todavía no lee con soltura; lo que se evalúa es el número, no la lectura.",
  "permitaUsarLosDedosSemillasFichasOCorcholatas": "Permita usar los dedos, semillas, fichas o corcholatas. Contar con objetos es parte del aprendizaje.",
  "dejeQueCadaQuienAvanceASuPaso": "Deje que cada quien avance a su paso. Si alguien termina pronto, puede explicar a otra persona cómo lo supo.",
  "alRevisarPidaQueDiganComoLoPensaron": "Al revisar, pida que digan cómo lo pensaron. Un error explicado enseña más que una respuesta corregida.",
  "queObservar": "Qué observar",
  "contar": "Contar:",
  "senalaCadaObjetoUnaSolaVezSePierde": "¿señala cada objeto una sola vez?, ¿se pierde después de 10?",
  "sigueYAntes": "Sigue y antes:",
  "dudaAlCambiarDeDecena192030": "¿duda al cambiar de decena (19 → 20, 30 → 29)?",
  "comparar": "Comparar:",
  "miraPrimeroLasDecenasOSeGuiaPor": "¿mira primero las decenas o se guía por la última cifra (47 y 74)?",
  "formar": "Formar:",
  "cuentaLasBarrasDeDiezEnDiezO": "¿cuenta las barras de diez en diez o vuelve a contar de una en una?",
  "completar": "Completar:",
  "sabeCuantoFaltaPara10SinContarTodo": "¿sabe cuánto falta para 10 sin contar todo de nuevo?",
  "cuandoCambiarDeNivel": "Cuándo cambiar de nivel",
  "siResuelveCasiTodaLaHojaSinAyuda": "Si resuelve casi toda la hoja sin ayuda, pase al nivel siguiente. Si se equivoca en más de la mitad, regrese un nivel y practique con objetos. Aunque el grupo esté en segundo o tercer grado, puede empezar con esta hoja si necesita practicar estas ideas. El mismo camino está en el juego. Si el dispositivo tiene una voz en español disponible, el botón Escuchar lee el reto."
});
export const hojasHTML = rotulosHTML(hojas);

export const registrosAutorizados = total => 'Registros autorizados: ' + total + '.';
export const serieNoDisponible = estado => 'No se pudo obtener la serie (' + estado + ').';
export const tituloForma = numero => 'Forma ' + numero;
export const detalleForma = (dia, forma, ritmo) => dia + ' · forma ' + forma + ' · ' + ritmo + ' aciertos por minuto';
export const intervaloFechas = (desde, hasta) => desde + ' a ' + hasta;
export const indicadorRitmo = valor => valor + ' aciertos/min';
export const segundos = valor => valor + ' s';
export const datoParcial = (valor, parcial) => valor + (parcial ? ' (parcial)' : '');
export const formaNivel = (forma, nivel) => 'Forma ' + forma + ' · N' + nivel;
export const tituloRitmo = serie => 'Aciertos por minuto · ' + serie;
export const resumenPartidas = (terminadas, abandonadas, intentos) => terminadas + ' terminadas, ' + abandonadas + ' abandonadas · ' + intentos + ' intentos';
