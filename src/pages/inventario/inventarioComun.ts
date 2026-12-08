import type { CategoriaProducto } from '../../lib/types'

export const textoCategoria: Record<CategoriaProducto, string> = {
  limpieza: 'Productos de limpieza',
  material: 'Material y utensilios',
  consumible: 'Consumibles para las casas',
  otro: 'Otros',
}

export const ordenCategorias: CategoriaProducto[] = ['limpieza', 'material', 'consumible', 'otro']

/** 2.5 → "2,5" */
export function cantidadTexto(n: number): string {
  return n.toLocaleString('es-ES', { maximumFractionDigits: 2 })
}

/** Color del control deslizante según lo que queda. */
export function colorNivel(pct: number): string {
  if (pct <= 20) return 'accent-red-500'
  if (pct <= 50) return 'accent-amber-500'
  return 'accent-marca-500'
}
