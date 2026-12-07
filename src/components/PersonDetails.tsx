import type { ReactNode } from 'react'
import { age, formatDate, fullName, parentsOf, siblingsOf, unionsOf } from '../lib/family'
import type { LifeEvent, Person } from '../types'

interface Props {
  person: Person
  isRoot: boolean
  onClose: () => void
  onSelect: (id: string) => void
  onRecenter: (id: string) => void
}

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

export function PersonDetails({ person, isRoot, onClose, onSelect, onRecenter }: Props) {
  const parents = parentsOf(person.id)
  const siblings = siblingsOf(person.id)
  const unions = unionsOf(person.id)
  const a = age(person)
  const female = person.gender === 'female'

  return (
    <aside className="flex h-full w-full flex-col overflow-y-auto border-l border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-start justify-between gap-2 border-b border-slate-100 p-5 dark:border-slate-800">
        <div>
          <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100">{fullName(person)}</h2>
          {person.birthName && <p className="text-sm text-slate-500 dark:text-slate-400">née {person.birthName}</p>}
          {person.occupation && <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{person.occupation}</p>}
        </div>
        <button type="button" onClick={onClose} className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer" title="Fermer">
          ✕
        </button>
      </div>

      <div className="flex flex-col gap-6 p-5 text-sm text-slate-700 dark:text-slate-300">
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

        {person.notes && (
          <Section title="Notes">
            <p className="whitespace-pre-line">{person.notes}</p>
          </Section>
        )}

        {!isRoot && (
          <button
            type="button"
            onClick={() => onRecenter(person.id)}
            className="rounded-lg bg-amber-400 px-4 py-2 font-medium text-white hover:bg-amber-500 dark:bg-amber-600 dark:hover:bg-amber-500 cursor-pointer"
          >
            Centrer l'arbre sur {person.firstName}
          </button>
        )}
      </div>
    </aside>
  )
}
