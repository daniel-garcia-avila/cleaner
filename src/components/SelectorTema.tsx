import { Monitor, Moon, Sun } from 'lucide-react'
import { useTema, type Tema } from '../lib/tema'

const opciones: { valor: Tema; texto: string; Icono: typeof Sun }[] = [
  { valor: 'claro', texto: 'Claro', Icono: Sun },
  { valor: 'oscuro', texto: 'Oscuro', Icono: Moon },
  { valor: 'sistema', texto: 'Auto', Icono: Monitor },
]

/** Selector Claro / Oscuro / Auto (sigue al sistema). */
export function SelectorTema() {
  const { tema, setTema } = useTema()
  return (
    <div className="grid grid-cols-3 gap-1 rounded-lg bg-stone-100 p-1" role="radiogroup" aria-label="Tema de color">
      {opciones.map(({ valor, texto, Icono }) => (
        <button
          key={valor}
          type="button"
          role="radio"
          aria-checked={tema === valor}
          title={valor === 'sistema' ? 'Igual que el sistema' : texto}
          onClick={() => setTema(valor)}
          className={`flex items-center justify-center gap-1.5 rounded-md py-1.5 text-sm font-medium transition ${
            tema === valor ? 'bg-superficie text-marca-700 shadow-sm' : 'text-stone-500 hover:text-stone-800'
          }`}
        >
          <Icono className="size-4" aria-hidden />
          {texto}
        </button>
      ))}
    </div>
  )
}
