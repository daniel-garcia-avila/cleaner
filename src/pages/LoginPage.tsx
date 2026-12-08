import { useEffect, useState, type FormEvent } from 'react'
import { Sparkles } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { hayAdministrador } from '../lib/api'
import { mensajeError } from '../lib/errores'
import { AvisoFormulario, Boton, Campo, Cargando, Input, Tarjeta } from '../components/ui'
import { emailOpcional } from '../lib/validacion'

type Modo = 'cargando' | 'entrar' | 'crear' | 'confirmar'

export function LoginPage() {
  const [modo, setModo] = useState<Modo>('cargando')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [password2, setPassword2] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  useEffect(() => {
    hayAdministrador()
      .then((hay) => setModo(hay ? 'entrar' : 'crear'))
      .catch(() => setModo('entrar'))
  }, [])

  const validar = (): string | null => {
    if (!email.trim()) return 'Escribe tu email.'
    if (emailOpcional(email)) return 'El email no es válido.'
    if (!password) return 'Escribe tu contraseña.'
    if (modo === 'crear') {
      if (password.length < 8) return 'La contraseña debe tener al menos 8 caracteres.'
      if (password !== password2) return 'Las contraseñas no coinciden.'
    }
    return null
  }

  const enviar = async (e: FormEvent) => {
    e.preventDefault()
    const fallo = validar()
    if (fallo) return setError(fallo)
    setError(null)
    setEnviando(true)
    try {
      if (modo === 'crear') {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: window.location.origin },
        })
        if (error) throw error
        // Si Supabase exige confirmar el email, no hay sesión todavía.
        if (!data.session) setModo('confirmar')
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
        if (error) throw error
      }
    } catch (err) {
      setError(mensajeError(err))
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="flex min-h-dvh items-center justify-center bg-gradient-to-b from-marca-50 to-stone-50 px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-3 rounded-2xl bg-marca-700 p-3 text-white shadow-sm">
            <Sparkles className="size-7" aria-hidden />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">CLEANER</h1>
          <p className="text-stone-500">Casas, limpiezas y alquileres</p>
        </div>

        <Tarjeta className="p-6">
          {modo === 'cargando' && <Cargando texto="Conectando…" />}

          {modo === 'confirmar' && (
            <div className="space-y-3 text-center">
              <p className="font-medium">Revisa tu email</p>
              <p className="text-sm text-stone-600">
                Te hemos enviado un enlace de confirmación a <strong>{email}</strong>. Ábrelo y
                después vuelve aquí para iniciar sesión.
              </p>
              <Boton variante="secundario" className="w-full" onClick={() => setModo('entrar')}>
                Ir a iniciar sesión
              </Boton>
            </div>
          )}

          {(modo === 'entrar' || modo === 'crear') && (
            <form onSubmit={enviar} className="space-y-4" noValidate>
              {modo === 'crear' && (
                <p className="rounded-lg bg-marca-50 p-3 text-sm text-marca-900">
                  Primera vez: crea tu cuenta de administrador. Solo se puede crear una; después el
                  registro queda cerrado.
                </p>
              )}
              <Campo etiqueta="Email" htmlFor="email">
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </Campo>
              <Campo etiqueta="Contraseña" htmlFor="password">
                <Input
                  id="password"
                  type="password"
                  autoComplete={modo === 'crear' ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </Campo>
              {modo === 'crear' && (
                <Campo etiqueta="Repite la contraseña" htmlFor="password2">
                  <Input
                    id="password2"
                    type="password"
                    autoComplete="new-password"
                    value={password2}
                    onChange={(e) => setPassword2(e.target.value)}
                  />
                </Campo>
              )}
              <AvisoFormulario mensaje={error} />
              <Boton type="submit" className="w-full" cargando={enviando}>
                {modo === 'crear' ? 'Crear cuenta' : 'Entrar'}
              </Boton>
            </form>
          )}
        </Tarjeta>
      </div>
    </div>
  )
}
