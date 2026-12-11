const TOKEN_KEY = 'token';

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const saveToken = (token) => localStorage.setItem(TOKEN_KEY, token);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

/** Payload del JWT (base64url, UTF-8). Devuelve null si el token está mal formado. */
export function decodeToken(token) {
  try {
    const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return null;
  }
}

/** Milisegundos hasta que vence el token; 0 o negativo si ya venció o no es válido. */
export function msHastaVencimiento(token) {
  const exp = token ? decodeToken(token)?.exp : null;
  return exp ? exp * 1000 - Date.now() : 0;
}

export const isTokenValid = (token) => msHastaVencimiento(token) > 0;

export function userFromToken(token) {
  const payload = token ? decodeToken(token) : null;
  if (!payload) return null;
  const nombre = [payload.nombre, payload.apellido].filter(Boolean).join(' ').trim();
  return { email: payload.sub, nombre: nombre || payload.sub };
}
