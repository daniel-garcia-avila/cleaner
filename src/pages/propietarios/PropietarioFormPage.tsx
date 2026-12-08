import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { Building2, Phone, Trash2 } from 'lucide-react'
import { casasApi, propietariosApi } from '../../lib/api'
import { mensajeError } from '../../lib/errores'
import { useData } from '../../lib/useData'
import {
  emailOpcional,
  longitudMaxima,
  requerido,
  sinErrores,
  telefonoOpcional,
  textoONulo,
  type Errores,
} from '../../lib/validacion'
import {
  AccionesFormulario,
  AreaTexto,
  AvisoFormulario,
  Boton,
  Cabecera,
  Campo,
  Cargando,
  Input,
  MensajeError,
  Tarjeta,
} from '../../components/ui'

type CampoForm = 'nombre' | 'telefono' | 'email' | 'notas'
const vacio: Record<CampoForm, string> = { nombre: '', telefono: '', email: '', notas: '' }

export function PropietarioFormPage() {
  const { id } = useParams()
  const esNuevo = !id || id === 'nuevo'
  const navegar = useNavigate()

  const carga = useData(
    async () => (esNuevo ? null : propietariosApi.obtener(id!)),
    [id],
  )
  const casas = useData(async () => (esNuevo ? [] : (await casasApi.listar()).filter((c) => c.propietario_id === id)), [id])

  const [form, setForm] = useState(vacio)
  const [errores, setErrores] = useState<Errores<CampoForm>>({})
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null)
  const [guardando, setGuardando] = useState(false)
  const [borrando, setBorrando] = useState(false)

  useEffect(() => {
    if (carga.data) {
      const p = carga.data
      setForm({ nombre: p.nombre, telefono: p.telefono ?? '', email: p.email ?? '', notas: p.notas ?? '' })
    }
  }, [carga.data])

  const cambiar = (campo: CampoForm, valor: string) => {
    setForm((f) => ({ ...f, [campo]: valor }))
    setErrores((e) => ({ ...e, [campo]: undefined }))
  }

  const guardar = async (e: FormEvent) => {
    e.preventDefault()
    const nuevos: Errores<CampoForm> = {
      nombre: requerido(form.nombre),
      telefono: telefonoOpcional(form.telefono),
      email: emailOpcional(form.email),
      notas: longitudMaxima(form.notas, 2000),
    }
    setErrores(nuevos)
    if (!sinErrores(nuevos)) return

    setGuardando(true)
    setErrorGeneral(null)
    try {
      await propietariosApi.guardar(
        {
          nombre: form.nombre.trim(),
          telefono: textoONulo(form.telefono),
          email: textoONulo(form.email),
          notas: textoONulo(form.notas),
        },
        esNuevo ? undefined : id,
      )
      navegar('/propietarios')
    } catch (err) {
      setErrorGeneral(mensajeError(err))
      setGuardando(false)
    }
  }

  const borrar = async () => {
    if (!window.confirm(`¿Borrar a "${form.nombre}"? Esta acción no se puede deshacer.`)) return
    setBorrando(true)
    setErrorGeneral(null)
    try {
      await propietariosApi.borrar(id!)
      navegar('/propietarios')
    } catch (err) {
      setErrorGeneral(mensajeError(err))
      setBorrando(false)
    }
  }

  if (carga.loading) return <Cargando />
  if (carga.error) return <MensajeError mensaje={carga.error} onReintentar={carga.recargar} />

  return (
    <>
      <Cabecera
        titulo={esNuevo ? 'Nuevo propietario' : form.nombre || 'Propietario'}
        volver="/propietarios"
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Tarjeta className="p-5 lg:col-span-2">
          <form onSubmit={guardar} className="space-y-4" noValidate>
            <Campo etiqueta="Nombre" obligatorio error={errores.nombre} htmlFor="nombre">
              <Input id="nombre" value={form.nombre} error={errores.nombre} onChange={(e) => cambiar('nombre', e.target.value)} autoFocus={esNuevo} />
            </Campo>
            <div className="grid gap-4 sm:grid-cols-2">
              <Campo etiqueta="Teléfono" error={errores.telefono} htmlFor="telefono">
                <Input id="telefono" type="tel" inputMode="tel" value={form.telefono} error={errores.telefono} onChange={(e) => cambiar('telefono', e.target.value)} />
              </Campo>
              <Campo etiqueta="Email" error={errores.email} htmlFor="email">
                <Input id="email" type="email" value={form.email} error={errores.email} onChange={(e) => cambiar('email', e.target.value)} />
              </Campo>
            </div>
            <Campo etiqueta="Notas" error={errores.notas} htmlFor="notas">
              <AreaTexto id="notas" value={form.notas} error={errores.notas} onChange={(e) => cambiar('notas', e.target.value)} />
            </Campo>

            <AvisoFormulario mensaje={errorGeneral} />

            <AccionesFormulario>
              {!esNuevo && (
                <Boton variante="peligro" onClick={borrar} cargando={borrando} icono={<Trash2 className="size-4" />} className="sm:mr-auto">
                  Borrar
                </Boton>
              )}
              <Boton variante="secundario" onClick={() => navegar('/propietarios')}>Cancelar</Boton>
              <Boton type="submit" cargando={guardando}>Guardar</Boton>
            </AccionesFormulario>
          </form>
        </Tarjeta>

        {!esNuevo && (
          <div className="space-y-4">
            {form.telefono && (
              <a href={`tel:${form.telefono.replace(/\s/g, '')}`} className="flex items-center gap-2 rounded-xl border border-stone-200 bg-superficie p-4 font-medium text-marca-700 hover:bg-marca-50">
                <Phone className="size-5" /> Llamar
              </a>
            )}
            <Tarjeta className="p-4">
              <h2 className="mb-3 font-semibold">Sus casas</h2>
              {casas.loading && <p className="text-sm text-stone-500">Cargando…</p>}
              {casas.error && <p className="text-sm text-red-700">{casas.error}</p>}
              {casas.data && casas.data.length === 0 && (
                <p className="text-sm text-stone-500">No tiene casas asignadas.</p>
              )}
              <ul className="space-y-1">
                {casas.data?.map((c) => (
                  <li key={c.id}>
                    <Link to={`/casas/${c.id}`} className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-stone-50">
                      <Building2 className="size-4 text-stone-400" />
                      <span className="truncate">{c.nombre}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Tarjeta>
          </div>
        )}
      </div>
    </>
  )
}
