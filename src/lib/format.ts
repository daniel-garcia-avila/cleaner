const formatoEuros = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
  minimumFractionDigits: 2,
})

/** 1234.5 → "1.234,50 €" */
export function euros(valor: number | string | null | undefined): string {
  const n = Number(valor ?? 0)
  return formatoEuros.format(Number.isFinite(n) ? n : 0)
}

/** 33.3 → "33,3 %" */
export function porcentaje(valor: number | string | null | undefined): string {
  const n = Number(valor ?? 0)
  return `${n.toLocaleString('es-ES', { maximumFractionDigits: 2 })} %`
}

/** "2026-12-08" → "8 dic 2026" */
export function fecha(iso: string | null | undefined): string {
  if (!iso) return '—'
  const [a, m, d] = iso.split('-').map(Number)
  return new Date(a, m - 1, d).toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

/** "2026-12-08" → "Mar, 8 dic" */
export function fechaCorta(iso: string): string {
  const [a, m, d] = iso.split('-').map(Number)
  return capitalizar(
    new Date(a, m - 1, d).toLocaleDateString('es-ES', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    }),
  )
}

/** Fecha local de hoy en formato YYYY-MM-DD (sin problemas de zona horaria). */
export function hoyISO(): string {
  return aISO(new Date())
}

export function aISO(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const dia = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${dia}`
}

export function sumarDias(iso: string, dias: number): string {
  const [a, m, d] = iso.split('-').map(Number)
  return aISO(new Date(a, m - 1, d + dias))
}

/** "2026-12" → { desde: "2026-12-01", hasta: "2026-12-31" } */
export function rangoMes(mes: string): { desde: string; hasta: string } {
  const [a, m] = mes.split('-').map(Number)
  return { desde: aISO(new Date(a, m - 1, 1)), hasta: aISO(new Date(a, m, 0)) }
}

export function mesActual(): string {
  return hoyISO().slice(0, 7)
}

/** "diciembre de 2026" → "Diciembre de 2026" */
export function capitalizar(texto: string): string {
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}

/** "2026-12" → "Diciembre de 2026" */
export function nombreMes(mes: string): string {
  const [a, m] = mes.split('-').map(Number)
  return capitalizar(new Date(a, m - 1, 1).toLocaleDateString('es-ES', { month: 'long', year: 'numeric' }))
}

export function moverMes(mes: string, delta: number): string {
  const [a, m] = mes.split('-').map(Number)
  return aISO(new Date(a, m - 1 + delta, 1)).slice(0, 7)
}

/** Acepta "12,50", "12.50", "1.234,50". Devuelve null si no es un número. */
export function parsearNumero(texto: string): number | null {
  const limpio = texto.trim().replace(/\s/g, '')
  if (limpio === '') return null
  // Si hay coma, la coma es el decimal y los puntos son miles.
  const normal = limpio.includes(',') ? limpio.replace(/\./g, '').replace(',', '.') : limpio
  if (!/^-?\d+(\.\d+)?$/.test(normal)) return null
  return Number(normal)
}

/** Número → texto para un input ("12.5" → "12,5"). */
export function numeroATexto(n: number | null | undefined): string {
  if (n === null || n === undefined) return ''
  return String(Number(n)).replace('.', ',')
}

export function redondear2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100
}
