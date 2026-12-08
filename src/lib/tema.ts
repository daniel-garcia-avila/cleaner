import { useEffect, useState } from 'react'

export type Tema = 'claro' | 'oscuro' | 'sistema'

const CLAVE = 'cleaner-tema'
const EVENTO = 'cleaner-tema-cambiado'
const consultaOscuro = '(prefers-color-scheme: dark)'

/** Lee la preferencia guardada (o "sistema" si no hay o no se puede leer). */
export function leerTema(): Tema {
  try {
    const t = localStorage.getItem(CLAVE)
    if (t === 'claro' || t === 'oscuro' || t === 'sistema') return t
  } catch {
    /* almacenamiento no disponible: se usa el del sistema */
  }
  return 'sistema'
}

function esOscuro(tema: Tema): boolean {
  if (tema === 'sistema') return window.matchMedia(consultaOscuro).matches
  return tema === 'oscuro'
}

/** Pone o quita la clase .dark en <html> y ajusta el color de la barra del móvil. */
export function aplicarTema(tema: Tema) {
  const oscuro = esOscuro(tema)
  document.documentElement.classList.toggle('dark', oscuro)
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', oscuro ? '#1c1917' : '#0f766e')
}

/** Hook: tema actual + función para cambiarlo. Sigue al sistema si está en "sistema". */
export function useTema() {
  const [tema, setTemaLocal] = useState<Tema>(leerTema)

  // Mantiene sincronizados todos los selectores de la página (p. ej. menú lateral y "Más").
  useEffect(() => {
    const alAvisar = (e: Event) => setTemaLocal((e as CustomEvent<Tema>).detail)
    window.addEventListener(EVENTO, alAvisar)
    return () => window.removeEventListener(EVENTO, alAvisar)
  }, [])

  const setTema = (nuevo: Tema) => {
    setTemaLocal(nuevo)
    window.dispatchEvent(new CustomEvent<Tema>(EVENTO, { detail: nuevo }))
  }

  useEffect(() => {
    aplicarTema(tema)
    try {
      localStorage.setItem(CLAVE, tema)
    } catch {
      /* sin almacenamiento: el cambio dura hasta cerrar la app */
    }
    if (tema !== 'sistema') return
    const media = window.matchMedia(consultaOscuro)
    const alCambiar = () => aplicarTema('sistema')
    media.addEventListener('change', alCambiar)
    return () => media.removeEventListener('change', alCambiar)
  }, [tema])

  return { tema, setTema }
}
