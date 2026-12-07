import { useMemo, useState } from 'react'
import { fullName, lifespan, persons } from '../lib/family'

const normalize = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

export function PersonSearch({ onPick }: { onPick: (id: string) => void }) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)

  const results = useMemo(() => {
    const q = normalize(query.trim())
    if (!q) return []
    return persons
      .filter((p) => normalize(`${p.firstName} ${p.lastName} ${p.birthName ?? ''}`).includes(q))
      .slice(0, 8)
  }, [query])

  return (
    <div className="relative w-full sm:w-56 lg:w-72">
      <input
        type="search"
        value={query}
        placeholder="Rechercher une personne…"
        onChange={(e) => {
          setQuery(e.target.value)
          setOpen(true)
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-base outline-none sm:text-sm focus:border-amber-400 focus:ring-2 focus:ring-amber-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:ring-amber-900"
      />
      {open && results.length > 0 && (
        <ul className="absolute z-20 mt-1 w-full overflow-hidden rounded-lg border border-slate-200 bg-white shadow-lg dark:border-slate-700 dark:bg-slate-800">
          {results.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => {
                  onPick(p.id)
                  setQuery('')
                  setOpen(false)
                }}
                className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left text-sm hover:bg-slate-50 dark:text-slate-100 dark:hover:bg-slate-700 cursor-pointer"
              >
                <span className="truncate">{fullName(p)}</span>
                <span className="shrink-0 text-xs text-slate-400 dark:text-slate-500">{lifespan(p)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
