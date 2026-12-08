import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { Phone, Trash2 } from 'lucide-react'
import { limpiadorasApi, serviciosApi } from '../../lib/api'
import { mensajeError } from '../../lib/errores'
import { euros, numeroATexto } from '../../lib/format'
import { useData } from '../../lib/useData'
import {
  emailOpcional,
  longitudMaxima,
  numeroEnRango,
  numeroONulo,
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
  Casilla,
  Input,
  MensajeError,
  Tarjeta,
} from '../../components/ui'

type CampoForm = 'nombre' | 'telefono' | 'email' | 'porcentaje' | 'notas'
const vacio: Record<CampoForm, string> = { nombre: '', telefono: '', email: '', porcentaje: '50', notas: '' }

export function LimpiadoraFormPage() {
  const { id } = useParams()
  const esNueva = !id || id === 'nueva'
  const navegar = useNavigate()

  const carga = useData(async () => (esNueva ? null : limpiadorasApi.obtener(id!)), [id])
  const servicios = useData(
    async () => (esNueva ? [] : serviciosApi.listar({ limpiadoraId: id })),
    [id],
  )

  const [form, setForm] = useState(vacio)
  const [activa, setActiva] = useState(true)
  const [errores, setErrores] = useState<Errores<CampoForm>>({})
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null)
  const [guardando, setGuardando] = useState(false)
  const [borrando, setBorrando] = useState(false)

  useEffect(() => {
    const l = carga.data
    if (!l) return
    setForm({
      nombre: l.nombre,
      telefono: l.telefono ?? '',
      email: l.email ?? '',
      porcentaje: numeroATexto(Number(l.porcentaje_defecto)),
      notas: l.notas ?? '',
    })
    setActiva(l.activa)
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
      porcentaje: numeroEnRango(form.porcentaje, { min: 0, max: 100, obligatorio: true }),
      notas: longitudMaxima(form.notas, 2000),
    }
    setErrores(nuevos)
    if (!sinErrores(nuevos)) return

    setGuardando(true)
    setErrorGeneral(null)
    try {
      await limpiadorasApi.guardar(
        {
          nombre: form.nombre.trim(),
          telefono: textoONulo(form.telefono),
          email: textoONulo(form.email),
          porcentaje_defecto: numeroONulo(form.porcentaje)!,
          notas: textoONulo(form.notas),
          activa,
        },
        esNueva ? undefined : id,
      )
      navegar('/limpiadoras')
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
      await limpiadorasApi.borrar(id!)
      navegar('/limpiadoras')
    } catch (err) {
      setErrorGeneral(mensajeError(err))
      setBorrando(false)
    }
  }

  if (carga.loading) return <Cargando />
  if (carga.error) return <MensajeError mensaje={carga.error} onReintentar={carga.recargar} />

  const activos = (servicios.data ?? []).filter((s) => s.estado !== 'cancelado')
  const pendiente = activos
    .filter((s) => s.estado === 'realizado' && !s.pagado_tercero)
    .reduce((t, s) => t + s.importe_tercero, 0)
  const realizados = activos.filter((s) => s.estado === 'realizado').length

  return (
    <>
      <Cabecera titulo={esNueva ? 'Nueva limpiadora' : form.nombre || 'Limpiadora'} volver="/limpiadoras" />

      <div className="grid gap-6 lg:grid-cols-3">
        <Tarjeta className="p-5 lg:col-span-2">
          <form onSubmit={guardar} className="space-y-4" noValidate>
            <Campo etiqueta="Nombre" obligatorio error={errores.nombre} htmlFor="nombre">
              <Input id="nombre" value={form.nombre} error={errores.nombre} onChange={(e) => cambiar('nombre', e.target.value)} autoFocus={esNueva} />
            </Campo>
            <div className="grid gap-4 sm:grid-cols-2">
              <Campo etiqueta="Teléfono" error={errores.telefono} htmlFor="telefono">
                <Input id="telefono" type="tel" inputMode="tel" value={form.telefono} error={errores.telefono} onChange={(e) => cambiar('telefono', e.target.value)} />
              </Campo>
              <Campo etiqueta="Email" error={errores.email} htmlFor="email">
                <Input id="email" type="email" value={form.email} error={errores.email} onChange={(e) => cambiar('email', e.target.value)} />
              </Campo>
            </div>
            <Campo
              etiqueta="% que se lleva la limpiadora (por defecto)"
              obligatorio
              error={errores.porcentaje}
              htmlFor="porcentaje"
              ayuda="Se propone al crear una limpieza con ella. Siempre puedes cambiarlo en cada servicio."
            >
              <div className="relative max-w-40">
                <Input id="porcentaje" inputMode="decimal" value={form.porcentaje} error={errores.porcentaje} onChange={(e) => cambiar('porcentaje', e.target.value)} className="pr-8" />
                <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-stone-500">%</span>
              </div>
            </Campo>
            <Campo etiqueta="Notas" error={errores.notas} htmlFor="notas">
              <AreaTexto id="notas" value={form.notas} error={errores.notas} onChange={(e) => cambiar('notas', e.target.value)} />
            </Campo>
            <Casilla id="activa" etiqueta="Activa" descripcion="Si la desmarcas, no aparecerá al crear servicios nuevos." checked={activa} onChange={setActiva} />

            <AvisoFormulario mensaje={errorGeneral} />

            <AccionesFormulario>
              {!esNueva && (
                <Boton variante="peligro" onClick={borrar} cargando={borrando} icono={<Trash2 className="size-4" />} className="sm:mr-auto">
                  Borrar
                </Boton>
              )}
              <Boton variante="secundario" onClick={() => navegar('/limpiadoras')}>Cancelar</Boton>
              <Boton type="submit" cargando={guardando}>Guardar</Boton>
            </AccionesFormulario>
          </form>
        </Tarjeta>

        {!esNueva && (
          <div className="space-y-4">
            {form.telefono && (
              <a href={`tel:${form.telefono.replace(/\s/g, '')}`} className="flex items-center gap-2 rounded-xl border border-stone-200 bg-superficie p-4 font-medium text-marca-700 hover:bg-marca-50">
                <Phone className="size-5" /> Llamar
              </a>
            )}
            <Tarjeta className="p-4">
              {servicios.loading && <p className="text-sm text-stone-500">Cargando…</p>}
              {servicios.error && <p className="text-sm text-red-700">{servicios.error}</p>}
              {servicios.data && (
                <dl className="space-y-3">
                  <div>
                    <dt className="text-sm text-stone-500">Le debes</dt>
                    <dd className={`text-2xl font-semibold tabular-nums ${pendiente > 0 ? 'text-amber-700' : ''}`}>{euros(pendiente)}</dd>
                  </div>
                  <div>
                    <dt className="text-sm text-stone-500">Limpiezas realizadas</dt>
                    <dd className="text-lg font-medium">{realizados}</dd>
                  </div>
                  {pendiente > 0 && (
                    <Link to="/pagos" className="block text-sm font-medium text-marca-700 underline">
                      Ir a pagos pendientes
                    </Link>
                  )}
                </dl>
              )}
            </Tarjeta>
          </div>
        )}
      </div>
    </>
  )
}
