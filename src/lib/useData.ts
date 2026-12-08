import { useCallback, useEffect, useState } from 'react'
import { mensajeError } from './errores'

interface Estado<T> {
  data: T | undefined
  error: string | null
  loading: boolean
}

/**
 * Carga datos de forma asíncrona con estados de carga y error.
 * `deps` funciona como en useEffect: si cambian, se vuelve a cargar.
 */
export function useData<T>(cargar: () => Promise<T>, deps: unknown[] = []) {
  const [estado, setEstado] = useState<Estado<T>>({ data: undefined, error: null, loading: true })
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let activo = true
    setEstado((s) => ({ ...s, loading: true, error: null }))
    cargar()
      .then((data) => activo && setEstado({ data, error: null, loading: false }))
      .catch((e) => activo && setEstado({ data: undefined, error: mensajeError(e), loading: false }))
    return () => {
      activo = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, version])

  const recargar = useCallback(() => setVersion((v) => v + 1), [])
  return { ...estado, recargar }
}
