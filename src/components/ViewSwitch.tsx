/** 'about' n'a pas d'onglet : on y accède par le bouton ⓘ de l'en-tête */
export type ViewMode = 'tree' | 'map' | 'documents' | 'about'

const OPTIONS: { value: Exclude<ViewMode, 'about'>; icon: string; label: string }[] = [
  { value: 'tree', icon: '🌳', label: 'Arbre' },
  { value: 'map', icon: '🗺️', label: 'Carte' },
  { value: 'documents', icon: '📚', label: 'Documents' },
]

export function ViewSwitch({ value, onChange }: { value: ViewMode; onChange: (v: ViewMode) => void }) {
  return (
    <div role="tablist" aria-label="Mode d'affichage" className="flex shrink-0 rounded-lg border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-700 dark:bg-slate-800">
      {OPTIONS.map((o) => {
        const active = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            role="tab"
            aria-selected={active}
            title={o.label}
            onClick={() => onChange(o.value)}
            className={[
              'flex h-8 cursor-pointer items-center gap-1.5 rounded-md px-2.5 text-sm font-medium transition',
              active
                ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-600 dark:text-white'
                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200',
            ].join(' ')}
          >
            <span>{o.icon}</span>
            <span className="hidden lg:inline">{o.label}</span>
          </button>
        )
      })}
    </div>
  )
}
