import type { Person } from '../types'
import { lifespan } from '../lib/family'

interface Props {
  person: Person
  isRoot: boolean
  isSelected: boolean
  hasSubTree: boolean
  onSelect: () => void
  onRecenter: () => void
}

export function PersonCard({ person, isRoot, isSelected, hasSubTree, onSelect, onRecenter }: Props) {
  const male = person.gender === 'male'
  const deceased = !!person.death

  return (
    <div className="relative h-full w-full">
      <button
        type="button"
        onClick={onSelect}
        onPointerDown={(e) => e.stopPropagation()}
        className={[
          'flex h-full w-full flex-col items-center justify-center gap-1 rounded-xl border-2 px-2 text-center shadow-sm transition',
          'hover:-translate-y-0.5 hover:shadow-md cursor-pointer',
          male ? 'border-sky-300 dark:border-sky-700' : 'border-rose-300 dark:border-rose-700',
          isSelected ? 'ring-4 ring-amber-300 dark:ring-amber-500/70' : '',
          isRoot ? 'bg-amber-50 dark:bg-amber-950' : 'bg-white dark:bg-slate-800',
          deceased ? 'opacity-90' : '',
        ].join(' ')}
      >
        {person.photo ? (
          <img src={person.photo} alt="" className="h-10 w-10 rounded-full object-cover" />
        ) : (
          <div
            className={[
              'flex h-10 w-10 items-center justify-center rounded-full text-sm font-semibold',
              male ? 'bg-sky-100 text-sky-700 dark:bg-sky-900/60 dark:text-sky-200' : 'bg-rose-100 text-rose-700 dark:bg-rose-900/60 dark:text-rose-200',
            ].join(' ')}
          >
            {person.firstName[0]}
            {person.lastName[0]}
          </div>
        )}
        <div className="w-full truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
          {person.firstName} {person.lastName}
          {deceased && <span className="ml-1 text-slate-400 dark:text-slate-500">†</span>}
        </div>
        {person.birthName && <div className="-mt-1 truncate text-xs text-slate-500 dark:text-slate-400">née {person.birthName}</div>}
        <div className="text-xs text-slate-500 dark:text-slate-400">{lifespan(person)}</div>
      </button>

      {hasSubTree && !isRoot && (
        <button
          type="button"
          title="Afficher l'arbre de cette personne"
          onClick={onRecenter}
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute -top-2 -right-2 flex h-6 w-6 items-center justify-center rounded-full bg-amber-400 text-xs font-bold text-white shadow hover:bg-amber-500 cursor-pointer"
        >
          ↗
        </button>
      )}
    </div>
  )
}
