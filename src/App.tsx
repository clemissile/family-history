import { useMemo, useState } from 'react'
import { FamilyTree } from './components/FamilyTree'
import { PersonDetails } from './components/PersonDetails'
import { PersonSearch } from './components/PersonSearch'
import { ThemeToggle } from './components/ThemeToggle'
import { buildTreeNodes, fullName, persons, personsById, settings, validateData } from './lib/family'

export default function App() {
  const errors = useMemo(() => validateData(), [])
  const nodes = useMemo(() => buildTreeNodes(), [])
  const [rootId, setRootId] = useState(personsById.has(settings.rootId) ? settings.rootId : persons[0]?.id)
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const selected = selectedId ? personsById.get(selectedId) : undefined
  const root = rootId ? personsById.get(rootId) : undefined

  const recenter = (id: string) => {
    setRootId(id)
    setSelectedId(id)
  }

  return (
    <div className="flex h-screen flex-col bg-slate-50 text-slate-800 dark:bg-slate-950 dark:text-slate-100">
      <header className="z-10 flex items-center justify-between gap-4 border-b border-slate-200 bg-white px-6 py-3 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div>
          <h1 className="text-lg font-bold">{settings.title}</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {persons.length} personnes{root && <> · centré sur {fullName(root)}</>}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <PersonSearch onPick={recenter} />
          <ThemeToggle />
        </div>
      </header>

      {errors.length > 0 && (
        <div className="border-b border-red-200 bg-red-50 px-6 py-2 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300">
          <strong>Problèmes dans les fichiers JSON :</strong>
          <ul className="list-disc pl-5">
            {errors.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        </div>
      )}

      <main className="flex min-h-0 flex-1">
        <div className="min-w-0 flex-1">
          {rootId ? (
            <FamilyTree nodes={nodes} rootId={rootId} selectedId={selectedId} onSelect={setSelectedId} onRecenter={recenter} />
          ) : (
            <p className="p-6">Aucune personne dans src/data/persons.json</p>
          )}
        </div>
        {selected && (
          <div className="w-96 shrink-0">
            <PersonDetails
              person={selected}
              isRoot={selected.id === rootId}
              onClose={() => setSelectedId(null)}
              onSelect={setSelectedId}
              onRecenter={recenter}
            />
          </div>
        )}
      </main>
    </div>
  )
}
