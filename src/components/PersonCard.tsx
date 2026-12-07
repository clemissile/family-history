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
          'flex h-full w-full flex-col items-center justify-center gap-1 rounded-xl border-2 bg-white px-2 text-center shadow-sm transition',
          'hover:-translate-y-0.5 hover:shadow-md cursor-pointer',
          male ? 'border-sky-300' : 'border-rose-300',
          isSelected ? 'ring-4 ring-amber-300' : '',
          isRoot ? 'bg-amber-50' : '',
          deceased ? 'opacity-90' : '',
        ].join(' ')}
      >
        {person.photo ? (
          <img src={person.photo} alt="" className="h-10 w-10 rounded-full object-cover" />
        ) : (
          <div
            className={[
              'flex h-10 w-10 items-center justify-center rounded-full text-sm font-semibold',
              male ? 'bg-sky-100 text-sky-700' : 'bg-rose-100 text-rose-700',
            ].join(' ')}
          >
            {person.firstName[0]}
            {person.lastName[0]}
          </div>
        )}
        <div className="w-full truncate text-sm font-semibold text-slate-800">
          {person.firstName} {person.lastName}
          {deceased && <span className="ml-1 text-slate-400">†</span>}
        </div>
        {person.birthName && <div className="-mt-1 truncate text-xs text-slate-500">née {person.birthName}</div>}
        <div className="text-xs text-slate-500">{lifespan(person)}</div>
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
