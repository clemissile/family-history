import type { ReactNode } from 'react'
import { documentsOf } from '../lib/documents'
import { age, formatDate, fullName, marriedNameLabel, parentsOf, siblingsOf, unionsOf } from '../lib/family'
import type { LifeEvent, Person } from '../types'
import type { ViewMode } from './ViewSwitch'
import { DocumentThumb } from './DocumentThumb'

interface Props {
  person: Person
  isRoot: boolean
  onClose: () => void
  onSelect: (id: string) => void
  onRecenter: (id: string) => void
  view: ViewMode
  onShowInTree: (id: string) => void
  onShowOnMap: (id: string) => void
  onShowDocuments: (id: string) => void
  onOpenDocument: (docId: string, list: string[]) => void
}

const PRIMARY_BUTTON =
  'rounded-lg bg-amber-400 px-4 py-2 font-medium text-white hover:bg-amber-500 dark:bg-amber-600 dark:hover:bg-amber-500 cursor-pointer'
const SECONDARY_BUTTON =
  'rounded-lg border border-slate-200 px-4 py-2 font-medium hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800 cursor-pointer'

const STATUS_LABEL = { married: 'Marié(e)s', divorced: 'Divorcé(e)s', partners: 'En couple' }

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="mb-2 text-xs font-semibold tracking-wide text-slate-400 uppercase dark:text-slate-500 dark:text-slate-400">{title}</h3>
      {children}
    </section>
  )
}

function PersonLink({ person, onSelect }: { person: Person; onSelect: (id: string) => void }) {
  return (
    <button
      type="button"
      onClick={() => onSelect(person.id)}
      className={[
        'rounded-full px-2.5 py-1 text-sm transition cursor-pointer',
        person.gender === 'male' ? 'bg-sky-50 text-sky-800 hover:bg-sky-100 dark:bg-sky-950 dark:text-sky-200 dark:hover:bg-sky-900' : 'bg-rose-50 text-rose-800 hover:bg-rose-100 dark:bg-rose-950 dark:text-rose-200 dark:hover:bg-rose-900',
      ].join(' ')}
    >
      {fullName(person)}
    </button>
  )
}

function EventLine({ label, event }: { label: string; event?: LifeEvent | null }) {
  if (!event || (!event.date && !event.place)) return null
  return (
    <p>
      <span className="text-slate-500 dark:text-slate-400">{label} </span>
      {formatDate(event.date)}
      {event.place && <span className="text-slate-500 dark:text-slate-400"> à {event.place}</span>}
    </p>
  )
}

export function PersonDetails({
  person,
  isRoot,
  onClose,
  onSelect,
  onRecenter,
  view,
  onShowInTree,
  onShowOnMap,
  onShowDocuments,
  onOpenDocument,
}: Props) {
  const docs = documentsOf(person.id)
  const parents = parentsOf(person.id)
  const siblings = siblingsOf(person.id)
  const unions = unionsOf(person.id)
  const a = age(person)
  const female = person.gender === 'female'

  return (
    <aside className="flex h-full w-full flex-col overflow-y-auto overscroll-contain bg-white md:border-l md:border-slate-200 dark:bg-slate-900 dark:md:border-slate-800">
      {/* Poignée visuelle de la feuille sur mobile */}
      <div className="flex justify-center pt-2 md:hidden">
        <div className="h-1.5 w-10 rounded-full bg-slate-300 dark:bg-slate-700" />
      </div>
      <div className="flex items-start justify-between gap-2 sticky top-0 z-10 border-b border-slate-100 bg-white p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="min-w-0">
          <h2 className="text-lg sm:text-xl font-bold text-slate-800 dark:text-slate-100">{fullName(person)}</h2>
          {person.birthName && <p className="text-sm text-slate-500 dark:text-slate-400">{marriedNameLabel(person)}</p>}
          {person.occupation && <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{person.occupation}</p>}
        </div>
        <button type="button" onClick={onClose} className="-m-1 flex h-9 w-9 shrink-0 items-center justify-center rounded text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer" title="Fermer" aria-label="Fermer">
          ✕
        </button>
      </div>

      <div className="flex flex-col gap-6 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] text-sm sm:p-5 text-slate-700 dark:text-slate-300">
        {person.photo && <img src={person.photo} alt={fullName(person)} className="w-full rounded-lg object-cover" />}

        <Section title="Vie">
          <div className="space-y-1">
            <EventLine label={female ? 'Née le' : 'Né le'} event={person.birth} />
            <EventLine label={female ? 'Décédée le' : 'Décédé le'} event={person.death} />
            {a !== null && (
              <p className="text-slate-500 dark:text-slate-400">
                {person.death ? `Décès à ${a} ans` : `${a} ans`}
              </p>
            )}
          </div>
        </Section>

        {parents.length > 0 && (
          <Section title="Parents">
            <div className="flex flex-wrap gap-2">
              {parents.map((p) => (
                <PersonLink key={p.id} person={p} onSelect={onSelect} />
              ))}
            </div>
          </Section>
        )}

        {siblings.length > 0 && (
          <Section title="Frères et sœurs">
            <div className="flex flex-wrap gap-2">
              {siblings.map((p) => (
                <PersonLink key={p.id} person={p} onSelect={onSelect} />
              ))}
            </div>
          </Section>
        )}

        {unions.map(({ family, partner, children }) => (
          <Section key={family.id} title={partner ? `Union avec ${fullName(partner)}` : 'Enfants'}>
            <div className="space-y-2">
              {partner && (
                <div className="flex flex-wrap items-center gap-2">
                  <PersonLink person={partner} onSelect={onSelect} />
                  {family.status && <span className="text-xs text-slate-500 dark:text-slate-400">{STATUS_LABEL[family.status]}</span>}
                </div>
              )}
              <EventLine label="Mariage le" event={family.marriage} />
              {children.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {children.map((c) => (
                    <PersonLink key={c.id} person={c} onSelect={onSelect} />
                  ))}
                </div>
              )}
            </div>
          </Section>
        ))}

        {docs.length > 0 && (
          <Section title={`Documents (${docs.length})`}>
            <div className="grid grid-cols-3 gap-2">
              {docs.slice(0, 6).map((d) => (
                <button
                  key={d.id}
                  type="button"
                  title={d.title}
                  onClick={() => onOpenDocument(d.id, docs.map((x) => x.id))}
                  className="aspect-square cursor-pointer overflow-hidden rounded-lg border border-slate-200 transition hover:opacity-80 dark:border-slate-700"
                >
                  <DocumentThumb doc={d} className="h-full w-full" />
                </button>
              ))}
            </div>
            {docs.length > 6 && (
              <button type="button" onClick={() => onShowDocuments(person.id)} className="mt-2 cursor-pointer text-xs text-amber-600 hover:underline dark:text-amber-400">
                Voir les {docs.length} documents →
              </button>
            )}
          </Section>
        )}

        {person.notes && (
          <Section title="Notes">
            <p className="whitespace-pre-line">{person.notes}</p>
          </Section>
        )}

        <div className="flex flex-col gap-2">
          {view === 'tree' && !isRoot && (
            <button type="button" onClick={() => onRecenter(person.id)} className={PRIMARY_BUTTON}>
              Centrer l'arbre sur {person.firstName}
            </button>
          )}
          {view !== 'tree' && (
            <button type="button" onClick={() => onShowInTree(person.id)} className={PRIMARY_BUTTON}>
              🌳 Voir {person.firstName} dans l'arbre
            </button>
          )}
          {view !== 'map' && (
            <button type="button" onClick={() => onShowOnMap(person.id)} className={SECONDARY_BUTTON}>
              🗺️ Voir ses lieux sur la carte
            </button>
          )}
          {view !== 'documents' && docs.length > 0 && (
            <button type="button" onClick={() => onShowDocuments(person.id)} className={SECONDARY_BUTTON}>
              📚 Voir ses documents
            </button>
          )}
        </div>
      </div>
    </aside>
  )
}
