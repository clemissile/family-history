import { useMemo, useState } from 'react'
import { AboutPage } from './components/AboutPage'
import { DocumentLibrary } from './components/DocumentLibrary'
import { DocumentViewer } from './components/DocumentViewer'
import { FamilyMap } from './components/FamilyMap'
import { FamilyTree } from './components/FamilyTree'
import { PersonDetails } from './components/PersonDetails'
import { PersonSearch } from './components/PersonSearch'
import { ThemeToggle } from './components/ThemeToggle'
import { ViewSwitch, type ViewMode } from './components/ViewSwitch'
import { buildTreeNodes, fullName, persons, personsById, settings, validateData } from './lib/family'
import { documents, validateDocuments } from './lib/documents'
import { validatePlaces } from './lib/places'
import { useTheme } from './lib/theme'

export default function App() {
  const errors = useMemo(() => [...validateData(), ...validatePlaces(), ...validateDocuments()], [])
  const { theme, toggle: toggleTheme } = useTheme()
  const [view, setView] = useState<ViewMode>('tree')
  const nodes = useMemo(() => buildTreeNodes(), [])
  const [rootId, setRootId] = useState(personsById.has(settings.rootId) ? settings.rootId : persons[0]?.id)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [viewer, setViewer] = useState<{ docId: string; list: string[] } | null>(null)

  const selected = selectedId ? personsById.get(selectedId) : undefined
  const root = rootId ? personsById.get(rootId) : undefined

  const recenter = (id: string) => {
    setRootId(id)
    setSelectedId(id)
  }

  const showInTree = (id: string) => {
    recenter(id)
    setView('tree')
  }

  const showOnMap = (id: string) => {
    recenter(id)
    setView('map')
  }

  const showDocuments = (id: string) => {
    setSelectedId(id)
    setView('documents')
  }

  const openDocument = (docId: string, list: string[]) => setViewer({ docId, list })

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-slate-50 text-slate-800 dark:bg-slate-950 dark:text-slate-100">
      <header className="z-10 flex items-center justify-between gap-3 border-b border-slate-200 bg-white px-3 py-2 pt-[max(0.5rem,env(safe-area-inset-top))] sm:gap-4 sm:px-6 sm:py-3 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="hidden min-w-0 shrink sm:block">
          <h1 className="truncate text-base font-bold sm:text-lg">{settings.title}</h1>
          <p className="hidden truncate text-xs text-slate-500 sm:block dark:text-slate-400">
            {persons.length} personnes · {documents.length} document{documents.length > 1 ? 's' : ''}
            {(view === 'tree' || view === 'map') && root && <> · centré sur {fullName(root)}</>}
          </p>
        </div>
        <div className="flex min-w-0 flex-1 items-center justify-end gap-2 sm:flex-none sm:gap-3">
          <ViewSwitch value={view} onChange={setView} />
          <PersonSearch onPick={view === 'tree' || view === 'map' ? recenter : view === 'about' ? showInTree : setSelectedId} />
          <button
            type="button"
            onClick={() => setView('about')}
            title="À propos"
            aria-label="À propos"
            aria-pressed={view === 'about'}
            className={[
              'flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border text-base font-semibold',
              view === 'about'
                ? 'border-amber-400 bg-amber-50 text-amber-700 dark:border-amber-600 dark:bg-amber-950 dark:text-amber-300'
                : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700',
            ].join(' ')}
          >
            i
          </button>
          <ThemeToggle theme={theme} onToggle={toggleTheme} />
        </div>
      </header>

      {errors.length > 0 && (
        <div className="max-h-40 overflow-y-auto border-b border-red-200 bg-red-50 px-3 py-2 sm:px-6 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300">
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
          {view === 'about' ? (
            <AboutPage />
          ) : view === 'documents' ? (
            <DocumentLibrary selectedId={selectedId} onOpen={openDocument} onClearPerson={() => setSelectedId(null)} />
          ) : view === 'map' && rootId ? (
            <FamilyMap rootId={rootId} selectedId={selectedId} onSelect={setSelectedId} />
          ) : rootId ? (
            <FamilyTree nodes={nodes} rootId={rootId} selectedId={selectedId} onSelect={setSelectedId} onRecenter={recenter} />
          ) : (
            <p className="p-6">Aucune personne dans src/data/persons.json</p>
          )}
        </div>
        {selected && (
          <>
            {/* Mobile : feuille en bas de l'écran avec fond assombri ; desktop : panneau latéral */}
            <div className="fixed inset-0 z-30 bg-black/40 md:hidden" onClick={() => setSelectedId(null)} aria-hidden />
            {/* isolate : l'en-tête collant de la fiche (z-10) ne doit pas passer devant les suggestions de recherche */}
            <div className="fixed inset-x-0 bottom-0 z-40 isolate h-[min(75dvh,40rem)] overflow-hidden rounded-t-2xl shadow-2xl md:static md:z-auto md:h-auto md:w-80 md:shrink-0 md:rounded-none md:shadow-none lg:w-96">
              <PersonDetails
                person={selected}
                isRoot={selected.id === rootId}
                onClose={() => setSelectedId(null)}
                onSelect={setSelectedId}
                onRecenter={recenter}
                view={view}
                onShowInTree={showInTree}
                onShowOnMap={showOnMap}
                onShowDocuments={showDocuments}
                onOpenDocument={openDocument}
              />
            </div>
          </>
        )}
      </main>

      {viewer && (
        <DocumentViewer
          docId={viewer.docId}
          list={viewer.list}
          onNavigate={(docId) => setViewer((v) => v && { ...v, docId })}
          onClose={() => setViewer(null)}
          onSelectPerson={(id) => {
            setViewer(null)
            setSelectedId(id)
          }}
        />
      )}
    </div>
  )
}
