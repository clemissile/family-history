import { useMemo, useState } from 'react'
import { formatDate, fullName, personsById } from '../lib/family'
import { DOCUMENT_TYPES, documents, documentsOf } from '../lib/documents'
import type { DocumentType, FamilyDocument } from '../types'
import { DocumentThumb } from './DocumentThumb'

const normalize = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

function searchableText(d: FamilyDocument) {
  const names = d.personIds.map((id) => personsById.get(id)).map((p) => (p ? `${fullName(p)} ${p.birthName ?? ''}` : ''))
  return normalize([d.title, d.place, d.description, d.transcription, d.source, d.date, ...names].filter(Boolean).join(' '))
}

interface Props {
  selectedId: string | null
  onOpen: (docId: string, list: string[]) => void
  onClearPerson: () => void
}

export function DocumentLibrary({ selectedId, onOpen, onClearPerson }: Props) {
  const [query, setQuery] = useState('')
  const [type, setType] = useState<DocumentType | 'all'>('all')

  const person = selectedId ? personsById.get(selectedId) : undefined
  const base = person ? documentsOf(person.id) : documents
  const index = useMemo(() => new Map(documents.map((d) => [d.id, searchableText(d)])), [])

  const q = normalize(query.trim())
  const visible = base.filter((d) => (type === 'all' || d.type === type) && (!q || index.get(d.id)!.includes(q)))

  // N'affiche que les types réellement présents
  const counts = new Map<DocumentType, number>()
  for (const d of base) counts.set(d.type, (counts.get(d.type) ?? 0) + 1)

  const chip = (active: boolean) =>
    [
      'shrink-0 cursor-pointer rounded-full border px-3 py-1.5 text-xs font-medium transition',
      active
        ? 'border-amber-400 bg-amber-50 text-amber-800 dark:border-amber-600 dark:bg-amber-950 dark:text-amber-200'
        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800',
    ].join(' ')

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-6xl space-y-4 p-3 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-bold sm:text-xl">Bibliothèque</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {visible.length} document{visible.length > 1 ? 's' : ''}
              {person && <> concernant {fullName(person)}</>}
            </p>
          </div>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Titre, lieu, personne, transcription…"
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-base outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-100 sm:w-80 sm:text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:ring-amber-900"
          />
        </div>

        <div className="-mx-3 flex gap-2 overflow-x-auto px-3 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
          {person && (
            <button type="button" onClick={onClearPerson} className={`${chip(true)} flex items-center gap-1.5`} title="Afficher tous les documents">
              👤 {fullName(person)} <span aria-hidden>✕</span>
            </button>
          )}
          <button type="button" onClick={() => setType('all')} className={chip(type === 'all')}>
            Tous · {base.length}
          </button>
          {(Object.keys(DOCUMENT_TYPES) as DocumentType[])
            .filter((t) => counts.has(t))
            .map((t) => (
              <button key={t} type="button" onClick={() => setType(t)} className={chip(type === t)}>
                {DOCUMENT_TYPES[t].icon} {DOCUMENT_TYPES[t].plural} · {counts.get(t)}
              </button>
            ))}
        </div>

        {visible.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 p-10 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
            {documents.length === 0 ? (
              <>Aucun document pour l'instant. Ajoutez des fichiers dans <code>public/documents/</code> et décrivez-les dans <code>src/data/documents.json</code>.</>
            ) : (
              'Aucun document ne correspond à ces critères.'
            )}
          </div>
        ) : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
            {visible.map((d) => {
              const people = d.personIds.map((id) => personsById.get(id)).filter((p) => !!p)
              return (
                <li key={d.id}>
                  <button
                    type="button"
                    onClick={() => onOpen(d.id, visible.map((v) => v.id))}
                    className="group flex h-full w-full cursor-pointer flex-col overflow-hidden rounded-xl border border-slate-200 bg-white text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div className="relative aspect-[4/5] w-full overflow-hidden bg-slate-100 dark:bg-slate-800">
                      <DocumentThumb doc={d} className="h-full w-full transition group-hover:scale-105" />
                      <span className="absolute top-2 left-2 rounded-full bg-black/60 px-2 py-0.5 text-xs text-white backdrop-blur">
                        {DOCUMENT_TYPES[d.type]?.icon} {DOCUMENT_TYPES[d.type]?.label}
                      </span>
                    </div>
                    <div className="flex flex-1 flex-col gap-0.5 p-3">
                      <div className="line-clamp-2 text-sm font-semibold">{d.title}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {[formatDate(d.date), d.place].filter(Boolean).join(' · ')}
                      </div>
                      {people.length > 0 && (
                        <div className="mt-1 truncate text-xs text-slate-400 dark:text-slate-500">{people.map((p) => p.firstName).join(', ')}</div>
                      )}
                    </div>
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}
