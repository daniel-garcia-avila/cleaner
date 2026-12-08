import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { BedDouble, Copy, SprayCan, Trash2 } from 'lucide-react'
import { casasApi, limpiadorasApi, serviciosApi, tiposApi, type ServicioEditable } from '../../lib/api'
import { mensajeError } from '../../lib/errores'
import { euros, hoyISO, numeroATexto, parsearNumero, redondear2 } from '../../lib/format'
import type { Categoria, Estado, Servicio } from '../../lib/types'
import { useData } from '../../lib/useData'
import { longitudMaxima, numeroEnRango, sinErrores, textoONulo, type Errores } from '../../lib/validacion'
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
  Select,
  Tarjeta,
} from '../../components/ui'

type CampoForm =
  | 'casa'
  | 'fechaInicio'
  | 'fechaFin'
  | 'limpiadora'
  | 'precio'
  | 'pctEmpresa'
  | 'pctTercero'
  | 'notas'

interface FormServicio {
  categoria: Categoria
  casaId: string
  tipoId: string
  fechaInicio: string
  fechaFin: string
  limpiadoraId: string
  precio: string
  pctEmpresa: string
  pctTercero: string
  estado: Estado
  cobrado: boolean
  fechaCobro: string
  pagadoTercero: boolean
  fechaPagoTercero: string
  notas: string
}

function formInicial(casaId = '', fecha = hoyISO()): FormServicio {
  return {
    categoria: 'limpieza',
    casaId,
    tipoId: '',
    fechaInicio: fecha,
    fechaFin: '',
    limpiadoraId: '',
    precio: '',
    pctEmpresa: '',
    pctTercero: '',
    estado: 'programado',
    cobrado: false,
    fechaCobro: '',
    pagadoTercero: false,
    fechaPagoTercero: '',
    notas: '',
  }
}

/** Rellena el formulario a partir de un servicio guardado. */
function desdeServicio(s: Servicio, comoCopia: boolean): FormServicio {
  const pct = Number(s.porcentaje_empresa)
  return {
    categoria: s.categoria,
    casaId: s.casa_id,
    tipoId: s.tipo_servicio_id ?? '',
    fechaInicio: comoCopia ? hoyISO() : s.fecha_inicio,
    fechaFin: comoCopia ? '' : (s.fecha_fin ?? ''),
    limpiadoraId: s.limpiadora_id ?? '',
    precio: numeroATexto(Number(s.precio)),
    pctEmpresa: numeroATexto(pct),
    pctTercero: numeroATexto(redondear2(100 - pct)),
    estado: comoCopia ? 'programado' : s.estado,
    cobrado: comoCopia ? false : s.cobrado,
    fechaCobro: comoCopia ? '' : (s.fecha_cobro ?? ''),
    pagadoTercero: comoCopia ? false : s.pagado_tercero,
    fechaPagoTercero: comoCopia ? '' : (s.fecha_pago_tercero ?? ''),
    notas: s.notas ?? '',
  }
}

export function ServicioFormPage() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const esNuevo = !id || id === 'nuevo'
  const copiaDe = params.get('copia')
  const navegar = useNavigate()

  const carga = useData(async () => {
    if (!esNuevo) return serviciosApi.obtener(id!)
    if (copiaDe) return serviciosApi.obtener(copiaDe)
    return null
  }, [id, copiaDe])
  const casas = useData(casasApi.listar)
  const limpiadoras = useData(limpiadorasApi.listar)
  const tipos = useData(tiposApi.listar)

  const [form, setForm] = useState<FormServicio>(() =>
    formInicial(params.get('casa') ?? '', params.get('fecha') ?? hoyISO()),
  )
  const [errores, setErrores] = useState<Errores<CampoForm>>({})
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null)
  const [guardando, setGuardando] = useState(false)
  const [borrando, setBorrando] = useState(false)

  useEffect(() => {
    if (carga.data) setForm(desdeServicio(carga.data, esNuevo))
  }, [carga.data, esNuevo])

  const poner = <K extends keyof FormServicio>(campo: K, valor: FormServicio[K]) => {
    setForm((f) => ({ ...f, [campo]: valor }))
    setErrores((e) => ({ ...e, [campo as CampoForm]: undefined }))
  }

  // --- Reparto: los dos % están enlazados y siempre suman 100 ---
  const ponerPctEmpresa = (texto: string) => {
    const n = parsearNumero(texto)
    setForm((f) => ({
      ...f,
      pctEmpresa: texto,
      pctTercero: n !== null && n >= 0 && n <= 100 ? numeroATexto(redondear2(100 - n)) : f.pctTercero,
    }))
    setErrores((e) => ({ ...e, pctEmpresa: undefined, pctTercero: undefined }))
  }
  const ponerPctTercero = (texto: string) => {
    const n = parsearNumero(texto)
    setForm((f) => ({
      ...f,
      pctTercero: texto,
      pctEmpresa: n !== null && n >= 0 && n <= 100 ? numeroATexto(redondear2(100 - n)) : f.pctEmpresa,
    }))
    setErrores((e) => ({ ...e, pctEmpresa: undefined, pctTercero: undefined }))
  }

  const cambiarCategoria = (categoria: Categoria) => {
    setForm((f) => ({
      ...f,
      categoria,
      tipoId: '',
      limpiadoraId: categoria === 'alquiler' ? '' : f.limpiadoraId,
    }))
    setErrores({})
  }

  const elegirTipo = (tipoId: string) => {
    const tipo = tipos.data?.find((t) => t.id === tipoId)
    setForm((f) => {
      const nuevo = { ...f, tipoId }
      if (tipo?.precio_defecto !== null && tipo?.precio_defecto !== undefined) {
        nuevo.precio = numeroATexto(Number(tipo.precio_defecto))
      }
      if (tipo?.porcentaje_empresa_defecto !== null && tipo?.porcentaje_empresa_defecto !== undefined) {
        const p = Number(tipo.porcentaje_empresa_defecto)
        nuevo.pctEmpresa = numeroATexto(p)
        nuevo.pctTercero = numeroATexto(redondear2(100 - p))
      }
      return nuevo
    })
    setErrores((e) => ({ ...e, precio: undefined, pctEmpresa: undefined, pctTercero: undefined }))
  }

  const elegirLimpiadora = (limpiadoraId: string) => {
    const l = limpiadoras.data?.find((x) => x.id === limpiadoraId)
    setForm((f) => {
      const nuevo = { ...f, limpiadoraId }
      if (l) {
        const pL = Number(l.porcentaje_defecto)
        nuevo.pctTercero = numeroATexto(pL)
        nuevo.pctEmpresa = numeroATexto(redondear2(100 - pL))
      }
      return nuevo
    })
    setErrores((e) => ({ ...e, limpiadora: undefined, pctEmpresa: undefined, pctTercero: undefined }))
  }

  // --- Cálculo en vivo (el definitivo lo hace la base de datos) ---
  const calculo = useMemo(() => {
    const precio = parsearNumero(form.precio)
    const pct = parsearNumero(form.pctEmpresa)
    if (precio === null || pct === null || pct < 0 || pct > 100 || precio < 0) return null
    const empresa = redondear2((precio * pct) / 100)
    return { empresa, tercero: redondear2(precio - empresa) }
  }, [form.precio, form.pctEmpresa])

  const esLimpieza = form.categoria === 'limpieza'
  const nombreTercero = esLimpieza ? 'Limpiadora' : 'Propietario'

  // Listas de opciones: solo activas, más la que ya estuviera elegida
  const opcionesCasas = (casas.data ?? []).filter((c) => c.activa || c.id === form.casaId)
  const opcionesLimpiadoras = (limpiadoras.data ?? []).filter((l) => l.activa || l.id === form.limpiadoraId)
  const opcionesTipos = (tipos.data ?? []).filter(
    (t) => t.categoria === form.categoria && (t.activo || t.id === form.tipoId),
  )
  const casaElegida = casas.data?.find((c) => c.id === form.casaId)

  const validar = (): Errores<CampoForm> => {
    const e: Errores<CampoForm> = {
      casa: form.casaId ? undefined : 'Elige una casa.',
      fechaInicio: form.fechaInicio ? undefined : 'Elige una fecha.',
      precio: numeroEnRango(form.precio, { min: 0, max: 99999999, obligatorio: true }),
      pctEmpresa: numeroEnRango(form.pctEmpresa, { min: 0, max: 100, obligatorio: true }),
      notas: longitudMaxima(form.notas, 2000),
    }
    if (esLimpieza) {
      if (!form.limpiadoraId) e.limpiadora = 'Elige quién hará la limpieza.'
      const sumaOk =
        parsearNumero(form.pctEmpresa) !== null &&
        parsearNumero(form.pctTercero) !== null &&
        Math.abs(parsearNumero(form.pctEmpresa)! + parsearNumero(form.pctTercero)! - 100) < 0.001
      if (!e.pctEmpresa && !sumaOk) e.pctTercero = 'Los dos porcentajes deben sumar 100 %.'
    } else {
      if (!form.fechaFin) e.fechaFin = 'Indica la fecha de salida.'
      else if (form.fechaInicio && form.fechaFin < form.fechaInicio)
        e.fechaFin = 'La salida no puede ser anterior a la entrada.'
    }
    return e
  }

  const guardar = async (ev: FormEvent) => {
    ev.preventDefault()
    const nuevos = validar()
    setErrores(nuevos)
    if (!sinErrores(nuevos)) {
      setErrorGeneral('Revisa los campos marcados en rojo.')
      return
    }

    const valores: ServicioEditable = {
      categoria: form.categoria,
      casa_id: form.casaId,
      tipo_servicio_id: form.tipoId || null,
      fecha_inicio: form.fechaInicio,
      fecha_fin: esLimpieza ? null : form.fechaFin,
      limpiadora_id: esLimpieza ? form.limpiadoraId : null,
      precio: parsearNumero(form.precio)!,
      porcentaje_empresa: parsearNumero(form.pctEmpresa)!,
      estado: form.estado,
      cobrado: form.cobrado,
      fecha_cobro: form.cobrado ? form.fechaCobro || hoyISO() : null,
      pagado_tercero: form.pagadoTercero,
      fecha_pago_tercero: form.pagadoTercero ? form.fechaPagoTercero || hoyISO() : null,
      notas: textoONulo(form.notas),
    }

    setGuardando(true)
    setErrorGeneral(null)
    try {
      await serviciosApi.guardar(valores, esNuevo ? undefined : id)
      navegar(`/servicios?mes=${form.fechaInicio.slice(0, 7)}`)
    } catch (err) {
      setErrorGeneral(mensajeError(err))
      setGuardando(false)
    }
  }

  const borrar = async () => {
    if (!window.confirm('¿Borrar este servicio? Esta acción no se puede deshacer. Si no se hizo, quizá prefieras marcarlo como «Cancelado».')) return
    setBorrando(true)
    try {
      await serviciosApi.borrar(id!)
      navegar('/servicios')
    } catch (err) {
      setErrorGeneral(mensajeError(err))
      setBorrando(false)
    }
  }

  if (carga.loading) return <Cargando />
  if (carga.error) return <MensajeError mensaje={carga.error} onReintentar={carga.recargar} />
  const errorListas = casas.error || limpiadoras.error || tipos.error
  if (errorListas)
    return (
      <MensajeError
        mensaje={errorListas}
        onReintentar={() => {
          casas.recargar()
          limpiadoras.recargar()
          tipos.recargar()
        }}
      />
    )
  if (casas.loading || limpiadoras.loading || tipos.loading) return <Cargando />

  if ((casas.data ?? []).length === 0) {
    return (
      <>
        <Cabecera titulo="Nuevo servicio" volver="/servicios" />
        <MensajeError mensaje="Primero necesitas añadir al menos una casa." />
        <Link to="/casas/nueva" className="mt-4 inline-block font-medium text-marca-700 underline">Añadir una casa</Link>
      </>
    )
  }

  const titulo = esNuevo ? (copiaDe ? 'Duplicar servicio' : 'Nuevo servicio') : 'Editar servicio'

  return (
    <>
      <Cabecera
        titulo={titulo}
        volver="/servicios"
        accion={
          !esNuevo && (
            <Boton variante="secundario" icono={<Copy className="size-4" />} onClick={() => navegar(`/servicios/nuevo?copia=${id}`)}>
              Duplicar
            </Boton>
          )
        }
      />

      <form onSubmit={guardar} noValidate className="grid gap-6 lg:grid-cols-5">
        <div className="space-y-6 lg:col-span-3">
          <Tarjeta className="space-y-4 p-5">
            {/* Categoría */}
            <div className="grid grid-cols-2 gap-2 rounded-xl bg-stone-100 p-1" role="radiogroup" aria-label="Tipo de servicio">
              {(
                [
                  ['limpieza', 'Limpieza', SprayCan],
                  ['alquiler', 'Alquiler', BedDouble],
                ] as const
              ).map(([valor, texto, Icono]) => (
                <button
                  key={valor}
                  type="button"
                  role="radio"
                  aria-checked={form.categoria === valor}
                  onClick={() => cambiarCategoria(valor)}
                  className={`flex min-h-11 items-center justify-center gap-2 rounded-lg font-medium transition ${
                    form.categoria === valor ? 'bg-superficie text-marca-800 shadow-sm' : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  <Icono className="size-5" /> {texto}
                </button>
              ))}
            </div>

            <Campo etiqueta="Casa" obligatorio error={errores.casa} htmlFor="casa">
              <Select id="casa" value={form.casaId} error={errores.casa} onChange={(e) => poner('casaId', e.target.value)}>
                <option value="">Elige una casa…</option>
                {opcionesCasas.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre}{c.ciudad ? ` (${c.ciudad})` : ''}
                  </option>
                ))}
              </Select>
            </Campo>
            {casaElegida?.notas && (
              <p className="-mt-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
                <strong>Notas de la casa:</strong> {casaElegida.notas}
              </p>
            )}

            <Campo etiqueta="Tipo de servicio (cuota)" htmlFor="tipo" ayuda={<Link to="/tipos" className="text-marca-700 underline">Gestionar tipos</Link>}>
              <Select id="tipo" value={form.tipoId} onChange={(e) => elegirTipo(e.target.value)}>
                <option value="">Sin tipo</option>
                {opcionesTipos.map((t) => (
                  <option key={t.id} value={t.id}>{t.nombre}</option>
                ))}
              </Select>
            </Campo>

            {esLimpieza ? (
              <Campo etiqueta="Fecha de la limpieza" obligatorio error={errores.fechaInicio} htmlFor="fechaInicio">
                <Input id="fechaInicio" type="date" value={form.fechaInicio} error={errores.fechaInicio} onChange={(e) => poner('fechaInicio', e.target.value)} />
              </Campo>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                <Campo etiqueta="Entrada" obligatorio error={errores.fechaInicio} htmlFor="fechaInicio">
                  <Input id="fechaInicio" type="date" value={form.fechaInicio} error={errores.fechaInicio} onChange={(e) => poner('fechaInicio', e.target.value)} />
                </Campo>
                <Campo etiqueta="Salida" obligatorio error={errores.fechaFin} htmlFor="fechaFin">
                  <Input id="fechaFin" type="date" min={form.fechaInicio} value={form.fechaFin} error={errores.fechaFin} onChange={(e) => poner('fechaFin', e.target.value)} />
                </Campo>
              </div>
            )}

            {esLimpieza && (
              <Campo etiqueta="Limpiadora" obligatorio error={errores.limpiadora} htmlFor="limpiadora" ayuda={opcionesLimpiadoras.length === 0 ? <Link to="/limpiadoras/nueva" className="text-marca-700 underline">Añade una limpiadora primero</Link> : undefined}>
                <Select id="limpiadora" value={form.limpiadoraId} error={errores.limpiadora} onChange={(e) => elegirLimpiadora(e.target.value)}>
                  <option value="">Elige limpiadora…</option>
                  {opcionesLimpiadoras.map((l) => (
                    <option key={l.id} value={l.id}>{l.nombre}</option>
                  ))}
                </Select>
              </Campo>
            )}
          </Tarjeta>

          {/* Seguimiento */}
          <Tarjeta className="space-y-4 p-5">
            <Campo etiqueta="Estado" htmlFor="estado">
              <Select id="estado" value={form.estado} onChange={(e) => poner('estado', e.target.value as Estado)}>
                <option value="programado">Programado</option>
                <option value="realizado">Realizado</option>
                <option value="cancelado">Cancelado</option>
              </Select>
            </Campo>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Casilla
                  id="cobrado"
                  etiqueta="Cobrado"
                  descripcion={esLimpieza ? 'El cliente ya ha pagado.' : 'La empresa ya ha recibido el alquiler.'}
                  checked={form.cobrado}
                  onChange={(v) => setForm((f) => ({ ...f, cobrado: v, fechaCobro: v ? f.fechaCobro || hoyISO() : '' }))}
                />
                {form.cobrado && (
                  <Input type="date" aria-label="Fecha de cobro" value={form.fechaCobro} onChange={(e) => poner('fechaCobro', e.target.value)} />
                )}
              </div>
              <div className="space-y-2">
                <Casilla
                  id="pagado"
                  etiqueta={`Pagado a ${esLimpieza ? 'la limpiadora' : 'el propietario'}`}
                  descripcion="Ya le has dado su parte."
                  checked={form.pagadoTercero}
                  onChange={(v) => setForm((f) => ({ ...f, pagadoTercero: v, fechaPagoTercero: v ? f.fechaPagoTercero || hoyISO() : '' }))}
                />
                {form.pagadoTercero && (
                  <Input type="date" aria-label="Fecha de pago" value={form.fechaPagoTercero} onChange={(e) => poner('fechaPagoTercero', e.target.value)} />
                )}
              </div>
            </div>
            <Campo etiqueta="Notas" error={errores.notas} htmlFor="notas">
              <AreaTexto id="notas" value={form.notas} error={errores.notas} onChange={(e) => poner('notas', e.target.value)} />
            </Campo>
          </Tarjeta>
        </div>

        {/* Dinero */}
        <div className="lg:col-span-2">
          <Tarjeta className="space-y-4 p-5 lg:sticky lg:top-8">
            <h2 className="font-semibold">Dinero</h2>
            <Campo etiqueta={esLimpieza ? 'Precio del servicio' : 'Importe total del alquiler'} obligatorio error={errores.precio} htmlFor="precio">
              <div className="relative">
                <Input id="precio" inputMode="decimal" placeholder="0,00" value={form.precio} error={errores.precio} onChange={(e) => poner('precio', e.target.value)} className="pr-8 text-lg font-semibold" />
                <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-stone-500">€</span>
              </div>
            </Campo>

            {esLimpieza ? (
              <div className="grid grid-cols-2 gap-3">
                <Campo etiqueta="% empresa" obligatorio error={errores.pctEmpresa} htmlFor="pctEmpresa">
                  <div className="relative">
                    <Input id="pctEmpresa" inputMode="decimal" value={form.pctEmpresa} error={errores.pctEmpresa} onChange={(e) => ponerPctEmpresa(e.target.value)} className="pr-8" />
                    <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-stone-500">%</span>
                  </div>
                </Campo>
                <Campo etiqueta="% limpiadora" obligatorio error={errores.pctTercero} htmlFor="pctTercero">
                  <div className="relative">
                    <Input id="pctTercero" inputMode="decimal" value={form.pctTercero} error={errores.pctTercero} onChange={(e) => ponerPctTercero(e.target.value)} className="pr-8" />
                    <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-stone-500">%</span>
                  </div>
                </Campo>
              </div>
            ) : (
              <Campo etiqueta="Comisión de la empresa" obligatorio error={errores.pctEmpresa} htmlFor="pctEmpresa" ayuda="El resto es para el propietario.">
                <div className="relative">
                  <Input id="pctEmpresa" inputMode="decimal" value={form.pctEmpresa} error={errores.pctEmpresa} onChange={(e) => ponerPctEmpresa(e.target.value)} className="pr-8" />
                  <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-stone-500">%</span>
                </div>
              </Campo>
            )}

            <dl className="space-y-2 rounded-xl bg-stone-50 p-4" aria-live="polite">
              <div className="flex items-baseline justify-between">
                <dt className="text-stone-600">Beneficio empresa</dt>
                <dd className="text-xl font-semibold text-marca-700 tabular-nums">{calculo ? euros(calculo.empresa) : '—'}</dd>
              </div>
              <div className="flex items-baseline justify-between">
                <dt className="text-stone-600">{nombreTercero}</dt>
                <dd className="font-medium tabular-nums">{calculo ? euros(calculo.tercero) : '—'}</dd>
              </div>
            </dl>

            <AvisoFormulario mensaje={errorGeneral} />

            <AccionesFormulario>
              {!esNuevo && (
                <Boton variante="peligro" onClick={borrar} cargando={borrando} icono={<Trash2 className="size-4" />} className="sm:mr-auto">
                  Borrar
                </Boton>
              )}
              <Boton variante="secundario" onClick={() => navegar(-1)}>Cancelar</Boton>
              <Boton type="submit" cargando={guardando}>Guardar</Boton>
            </AccionesFormulario>
          </Tarjeta>
        </div>
      </form>
    </>
  )
}
