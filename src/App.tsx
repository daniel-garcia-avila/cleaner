import { BrowserRouter, Link, Route, Routes } from 'react-router'
import { AuthProvider, useAuth } from './lib/auth'
import { faltaConfiguracion } from './lib/supabase'
import { Layout } from './components/Layout'
import { Cargando } from './components/ui'
import { LoginPage } from './pages/LoginPage'
import { InicioPage } from './pages/InicioPage'
import { MasPage } from './pages/MasPage'
import { CasasPage } from './pages/casas/CasasPage'
import { CasaFormPage } from './pages/casas/CasaFormPage'
import { PropietariosPage } from './pages/propietarios/PropietariosPage'
import { PropietarioFormPage } from './pages/propietarios/PropietarioFormPage'
import { LimpiadorasPage } from './pages/limpiadoras/LimpiadorasPage'
import { LimpiadoraFormPage } from './pages/limpiadoras/LimpiadoraFormPage'
import { TiposPage } from './pages/tipos/TiposPage'
import { TipoFormPage } from './pages/tipos/TipoFormPage'
import { ServiciosPage } from './pages/servicios/ServiciosPage'
import { ServicioFormPage } from './pages/servicios/ServicioFormPage'
import { PagosPage } from './pages/pagos/PagosPage'
import { ResumenPage } from './pages/resumen/ResumenPage'
import { InventarioPage } from './pages/inventario/InventarioPage'
import { ProductoFormPage } from './pages/inventario/ProductoFormPage'

function FaltaConfiguracion() {
  return (
    <div className="mx-auto max-w-lg p-8">
      <h1 className="mb-2 text-xl font-semibold">Falta la configuración</h1>
      <p className="text-stone-600">
        Crea un archivo <code className="rounded bg-stone-200 px-1">.env.local</code> con{' '}
        <code className="rounded bg-stone-200 px-1">VITE_SUPABASE_URL</code> y{' '}
        <code className="rounded bg-stone-200 px-1">VITE_SUPABASE_PUBLISHABLE_KEY</code> (mira{' '}
        <code>.env.example</code>) y reinicia la app.
      </p>
    </div>
  )
}

function NoEncontrado() {
  return (
    <div className="py-16 text-center">
      <p className="text-lg font-semibold">Esta página no existe</p>
      <Link to="/" className="mt-2 inline-block font-medium text-marca-700 underline">Volver al inicio</Link>
    </div>
  )
}

function Rutas() {
  const { session, cargando } = useAuth()

  if (cargando) return <Cargando texto="Cargando CLEANER…" />
  if (!session) return <LoginPage />

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<InicioPage />} />
        <Route path="servicios" element={<ServiciosPage />} />
        <Route path="servicios/:id" element={<ServicioFormPage />} />
        <Route path="casas" element={<CasasPage />} />
        <Route path="casas/:id" element={<CasaFormPage />} />
        <Route path="propietarios" element={<PropietariosPage />} />
        <Route path="propietarios/:id" element={<PropietarioFormPage />} />
        <Route path="limpiadoras" element={<LimpiadorasPage />} />
        <Route path="limpiadoras/:id" element={<LimpiadoraFormPage />} />
        <Route path="tipos" element={<TiposPage />} />
        <Route path="tipos/:id" element={<TipoFormPage />} />
        <Route path="inventario" element={<InventarioPage />} />
        <Route path="inventario/:id" element={<ProductoFormPage />} />
        <Route path="pagos" element={<PagosPage />} />
        <Route path="resumen" element={<ResumenPage />} />
        <Route path="mas" element={<MasPage />} />
        <Route path="*" element={<NoEncontrado />} />
      </Route>
    </Routes>
  )
}

export function App() {
  if (faltaConfiguracion) return <FaltaConfiguracion />
  return (
    <BrowserRouter>
      <AuthProvider>
        <Rutas />
      </AuthProvider>
    </BrowserRouter>
  )
}
