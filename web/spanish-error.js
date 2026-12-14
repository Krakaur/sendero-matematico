// Known browser messages can arrive in the language of the operating system.
export function spanishError(error) {
  const message = String(error?.message || '').trim();
  if (error?.name === 'TimeoutError' || /timed?\s*out/i.test(message))
    return 'El servidor tardó en responder. Vuelve a intentarlo.';
  if (error?.name === 'AbortError' || /operation was aborted/i.test(message))
    return 'La solicitud se interrumpió. Puedes volver a intentarlo.';
  if (error?.name === 'QuotaExceededError' || /quota.*exceed/i.test(message))
    return 'No hay suficiente espacio para guardar los datos en este dispositivo.';
  if (error instanceof SyntaxError || /unexpected token|not valid json|JSON input|JSON.parse/i.test(message))
    return 'Los datos recibidos tienen un formato que Sendero no pudo leer.';
  if (/failed to fetch|networkerror|network request failed|load failed|network connection/i.test(message))
    return 'No se pudo conectar. Revisa la conexión e inténtalo otra vez.';
  if (/is not a function|cannot read properties|is not defined|object could not be cloned/i.test(message))
    return 'Sendero no pudo completar esta acción. Inténtalo de nuevo.';
  return message || 'No se pudo completar la operación.';
}
