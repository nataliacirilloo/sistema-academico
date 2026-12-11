/** Error de una regla validada en el navegador (modo invitado); su mensaje es para el usuario. */
export class ReglaError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ReglaError';
  }
}

/**
 * Mensaje legible de un error de Axios. La API responde ProblemDetail (RFC 7807),
 * con el texto para el usuario en `detail`.
 */
export function getErrorMessage(error, fallback = 'Ocurrió un error inesperado.') {
  if (error instanceof ReglaError) return error.message;
  const data = error?.response?.data;
  if (data?.detail) return data.detail;
  if (typeof data === 'string' && data.trim()) return data;
  if (error?.request && !error?.response) {
    return 'No se pudo conectar con el servidor. Verificá que el backend esté en ejecución.';
  }
  return fallback;
}
