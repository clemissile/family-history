import { lastModified } from 'virtual:data-info'
import { useMemo } from 'react'
import { documents } from '../lib/documents'
import { families, persons, settings } from '../lib/family'
import { collectEvents } from '../lib/places'

/** Nombre de générations : plus longue chaîne parent → enfant dans les données. */
function countGenerations(): number {
  const childrenOf = new Map<string, string[]>()
  for (const f of families) for (const p of f.partners) childrenOf.set(p, [...(childrenOf.get(p) ?? []), ...f.children])
  const memo = new Map<string, number>()
  const depth = (id: string, seen: Set<string>): number => {
    if (memo.has(id)) return memo.get(id)!
    if (seen.has(id)) return 0 // protège d'une éventuelle boucle dans les données
    seen.add(id)
    const d = 1 + Math.max(0, ...(childrenOf.get(id) ?? []).map((c) => depth(c, seen)))
    seen.delete(id)
    memo.set(id, d)
    return d
  }
  return Math.max(0, ...persons.map((p) => depth(p.id, new Set())))
}

function computeStats() {
  const years = persons
    .flatMap((p) => [p.birth?.date, p.death?.date])
    .map((d) => (d && /^\d{4}/.test(d) ? Number(d.slice(0, 4)) : null))
    .filter((y): y is number => y !== null)
  return [
    { label: 'Personnes', value: persons.length },
    { label: 'Unions', value: families.length },
    { label: 'Générations', value: countGenerations() },
    { label: 'Période couverte', value: years.length ? `${Math.min(...years)} – ${Math.max(...years)}` : '—' },
    { label: 'Lieux', value: new Set(collectEvents().map((e) => e.place)).size },
    { label: 'Documents', value: documents.length },
  ]
}

export function AboutPage() {
  const stats = useMemo(() => computeStats(), [])
  const updated = new Date(lastModified)

  return (
    <div className="h-full overflow-y-auto">
      <article className="mx-auto max-w-3xl space-y-8 p-4 pb-[max(2rem,env(safe-area-inset-bottom))] sm:p-8">
        <header>
          <p className="text-sm font-medium text-amber-600 dark:text-amber-400">À propos</p>
          <h2 className="mt-1 text-2xl font-bold sm:text-3xl">{settings.title}</h2>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            Dernière mise à jour des données :{' '}
            <time dateTime={lastModified} className="font-medium text-slate-700 dark:text-slate-200">
              {updated.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })} à{' '}
              {updated.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
            </time>
          </p>
        </header>

        {settings.about && settings.about.length > 0 && (
          <section className="space-y-4 text-base leading-relaxed text-slate-700 dark:text-slate-300">
            {settings.about.map((paragraph, i) => (
              <p key={i}>{paragraph}</p>
            ))}
          </section>
        )}

        <section>
          <h3 className="mb-3 text-xs font-semibold tracking-wide text-slate-400 uppercase dark:text-slate-500">En chiffres</h3>
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {stats.map((s) => (
              <div key={s.label} className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                <dt className="text-xs text-slate-500 dark:text-slate-400">{s.label}</dt>
                <dd className="mt-1 text-xl font-bold tabular-nums">{s.value}</dd>
              </div>
            ))}
          </dl>
        </section>

        <footer className="border-t border-slate-200 pt-4 text-xs text-slate-400 dark:border-slate-800 dark:text-slate-500">
          Fonds de carte © contributeurs OpenStreetMap.
        </footer>
      </article>
    </div>
  )
}
