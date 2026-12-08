import { parsearNumero } from './format'

export type Errores<K extends string> = Partial<Record<K, string>>

export function requerido(valor: string, max = 120): string | undefined {
  if (!valor.trim()) return 'Este campo es obligatorio.'
  if (valor.trim().length > max) return `Máximo ${max} caracteres.`
  return undefined
}

export function longitudMaxima(valor: string, max: number): string | undefined {
  return valor.length > max ? `Máximo ${max} caracteres.` : undefined
}

export function emailOpcional(valor: string): string | undefined {
  if (!valor.trim()) return undefined
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valor.trim()) ? undefined : 'El email no es válido.'
}

export function telefonoOpcional(valor: string): string | undefined {
  if (!valor.trim()) return undefined
  return /^[+\d][\d\s().-]{5,29}$/.test(valor.trim()) ? undefined : 'El teléfono no es válido.'
}

/** Valida un número escrito por el usuario. Devuelve error o undefined. */
export function numeroEnRango(
  texto: string,
  { min, max, entero = false, obligatorio = false }: { min: number; max: number; entero?: boolean; obligatorio?: boolean },
): string | undefined {
  if (!texto.trim()) return obligatorio ? 'Este campo es obligatorio.' : undefined
  const n = parsearNumero(texto)
  if (n === null) return 'Escribe un número válido.'
  if (entero && !Number.isInteger(n)) return 'Debe ser un número entero.'
  if (n < min || n > max) return `Debe estar entre ${min} y ${max}.`
  if (!entero && Math.round(n * 100) !== n * 100 && Math.abs(Math.round(n * 100) - n * 100) > 1e-6) {
    return 'Máximo dos decimales.'
  }
  return undefined
}

/** Texto vacío → null; si no, recortado. */
export function textoONulo(valor: string): string | null {
  const t = valor.trim()
  return t === '' ? null : t
}

export function numeroONulo(texto: string): number | null {
  return parsearNumero(texto)
}

export function sinErrores(errores: Record<string, string | undefined>): boolean {
  return Object.values(errores).every((e) => !e)
}
