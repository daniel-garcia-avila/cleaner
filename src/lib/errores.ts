/** Convierte errores de Supabase/Postgres/red en mensajes entendibles. */
export function mensajeError(error: unknown): string {
  if (!error) return 'Ha ocurrido un error desconocido.'
  const e = error as { code?: string; message?: string; status?: number }
  const msg = e.message ?? String(error)

  if (e.code === '23503') {
    return 'No se puede borrar porque tiene datos asociados (casas o servicios). Puedes desactivarlo en su lugar.'
  }
  if (e.code === '23514') return 'Algún dato no es válido. Revisa el formulario.'
  if (e.code === '23505') return 'Ya existe un registro igual.'
  if (e.code === '42501' || e.code === 'PGRST301') {
    return 'No tienes permiso. Vuelve a iniciar sesión.'
  }
  if (/Failed to fetch|NetworkError|Load failed/i.test(msg)) {
    return 'No hay conexión con el servidor. Comprueba tu internet e inténtalo de nuevo.'
  }
  if (/Invalid login credentials/i.test(msg)) return 'Email o contraseña incorrectos.'
  if (/Email not confirmed/i.test(msg)) {
    return 'Tienes que confirmar tu email. Revisa tu bandeja de entrada (y la carpeta de spam).'
  }
  if (/Database error saving new user|solo admite un usuario/i.test(msg)) {
    return 'CLEANER solo admite un usuario y ya existe. Inicia sesión con esa cuenta.'
  }
  if (/Password should be at least/i.test(msg)) {
    return 'La contraseña es demasiado corta (mínimo 8 caracteres).'
  }
  if (/rate limit/i.test(msg)) return 'Demasiados intentos. Espera unos minutos.'
  return msg
}
