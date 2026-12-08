import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined

/** true si faltan las variables de entorno (se muestra un aviso en pantalla). */
export const faltaConfiguracion = !url || !key

export const supabase = createClient(url ?? 'http://localhost', key ?? 'falta-clave', {
  auth: { persistSession: true, autoRefreshToken: true },
})
