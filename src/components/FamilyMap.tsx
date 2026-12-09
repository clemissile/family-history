import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { useEffect, useMemo, useRef, useState } from 'react'
import { MapContainer, Marker, Polyline, Popup, TileLayer, useMap } from 'react-leaflet'
import { formatDate, fullName, bloodRelativeIds, personsById } from '../lib/family'
import { EVENT_ICONS, EVENT_LABELS, collectEvents, places } from '../lib/places'
import type { PlaceEvent, PlaceEventType } from '../types'

// Tuiles OpenStreetMap (sans clé d'API). En thème sombre, elles sont inversées en CSS (.map-tiles dans index.css).
const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
const ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'

const ALL_TYPES: PlaceEventType[] = ['birth', 'marriage', 'death']
const MOBILE_QUERY = '(max-width: 767px)'
/** Hauteur de la fiche mobile (cf. h-[min(75dvh,40rem)] dans App.tsx) */
const mobileSheetHeight = () => Math.min(window.innerHeight * 0.75, 640)

const yearOf = (e: PlaceEvent) => (e.date ? Number(e.date.slice(0, 4)) : null)

interface PlaceGroup {
  name: string
  lat: number
  lng: number
  country?: string
  events: PlaceEvent[]
}

const iconCache = new Map<string, L.DivIcon>()

/** Pastille ronde affichant le nombre d'événements du lieu (mise en cache pour ne pas recréer le DOM à chaque rendu). */
function markerIcon(count: number, state: 'normal' | 'highlight' | 'dim') {
  const key = `${count}:${state}`
  const cached = iconCache.get(key)
  if (cached) return cached
  const size = Math.min(44, 26 + Math.sqrt(count) * 6)
  const color = {
    normal: 'bg-amber-500 text-white ring-white dark:ring-slate-900',
    highlight: 'bg-rose-500 text-white ring-rose-200 dark:ring-rose-900 scale-110',
    dim: 'bg-slate-400 text-white ring-white opacity-60 dark:bg-slate-600 dark:ring-slate-900',
  }[state]
  const icon = L.divIcon({
    className: '',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
    html: `<div class="flex h-full w-full items-center justify-center rounded-full text-xs font-bold shadow-lg ring-2 transition ${color}">${count}</div>`,
  })
  iconCache.set(key, icon)
  return icon
}

/** Recadre la carte : sur les lieux de la personne sélectionnée, sinon sur tous les lieux visibles. */
function FitBounds({ points, focusKey }: { points: [number, number][]; focusKey: string }) {
  const map = useMap()
  // Les points sont lus via une ref : on ne recadre que quand le sujet change, pas à chaque filtre
  const pointsRef = useRef(points)
  useEffect(() => {
    pointsRef.current = points
  })
  useEffect(() => {
    const points = pointsRef.current
    if (points.length === 0) return
    const mobile = window.matchMedia(MOBILE_QUERY).matches
    // Sur mobile, la fiche ouverte masque le bas de la carte : on en tient compte
    const bottom = mobile && focusKey.startsWith('person:') ? mobileSheetHeight() : 0
    map.flyToBounds(L.latLngBounds(points), {
      paddingTopLeft: [40, 40],
      paddingBottomRight: [40, 40 + bottom],
      maxZoom: 9,
      duration: 0.8,
    })
  }, [focusKey, map])
  return null
}

/** Leaflet doit être prévenu quand son conteneur change de taille (ouverture du panneau latéral). */
function ResizeHandler() {
  const map = useMap()
  useEffect(() => {
    const observer = new ResizeObserver(() => map.invalidateSize())
    observer.observe(map.getContainer())
    return () => observer.disconnect()
  }, [map])
  return null
}

interface Props {
  /** Personne centrée : seuls les lieux de ses parents par le sang sont affichés */
  rootId: string
  selectedId: string | null
  onSelect: (id: string) => void
}

export function FamilyMap({ rootId, selectedId, onSelect }: Props) {
  const allEvents = useMemo(() => {
    const lineage = bloodRelativeIds(rootId)
    // Un mariage est conservé dès qu'un des partenaires appartient à la lignée
    return collectEvents().filter((e) => places[e.place] && e.personIds.some((id) => lineage.has(id)))
  }, [rootId])
  const years = allEvents.map(yearOf).filter((y): y is number => y !== null)
  const minYear = Math.min(...years)
  const maxYear = Math.max(...years)

  const [types, setTypes] = useState<Set<PlaceEventType>>(new Set(ALL_TYPES))
  const [range, setRange] = useState<[number, number]>([minYear, maxYear])
  // La période est réinitialisée quand la personne centrée change
  const [rangeRoot, setRangeRoot] = useState(rootId)
  if (rangeRoot !== rootId) {
    setRangeRoot(rootId)
    setRange([minYear, maxYear])
  }
  const [filtersOpen, setFiltersOpen] = useState(() => !window.matchMedia(MOBILE_QUERY).matches)

  const events = allEvents.filter((e) => {
    if (!types.has(e.type)) return false
    const y = yearOf(e)
    return y === null || (y >= range[0] && y <= range[1])
  })

  const byPlace = new Map<string, PlaceGroup>()
  for (const e of events) {
    const group = byPlace.get(e.place) ?? { name: e.place, ...places[e.place], events: [] }
    group.events.push(e)
    byPlace.set(e.place, group)
  }
  const groups = [...byPlace.values()]

  // Parcours de vie de la personne sélectionnée (tous ses événements, quels que soient les filtres)
  const personEvents = selectedId ? allEvents.filter((e) => e.personIds.includes(selectedId)) : []
  const personPlaces = new Set(personEvents.map((e) => e.place))
  const path = personEvents.map((e) => [places[e.place].lat, places[e.place].lng] as [number, number])

  const focusKey = selectedId && personEvents.length ? `person:${selectedId}` : `lineage:${rootId}`
  const fitPoints = focusKey.startsWith('lineage:') ? allEvents.map((e) => [places[e.place].lat, places[e.place].lng] as [number, number]) : path

  const toggleType = (t: PlaceEventType) =>
    setTypes((prev) => {
      const next = new Set(prev)
      if (next.has(t)) next.delete(t)
      else next.add(t)
      return next
    })

  const selected = selectedId ? personsById.get(selectedId) : undefined
  const root = personsById.get(rootId)
  const panelClass =
    'rounded-xl border border-slate-200 bg-white/95 shadow-lg backdrop-blur dark:border-slate-700 dark:bg-slate-900/95'

  return (
    // isolate : les z-index internes de Leaflet restent sous l'en-tête et la fiche mobile
    <div className="relative isolate h-full w-full">
      <MapContainer center={[46.6, 2.5]} zoom={6} className="h-full w-full bg-slate-100 dark:bg-slate-950" zoomControl={false} worldCopyJump>
        <TileLayer url={TILE_URL} attribution={ATTRIBUTION} maxZoom={19} className="map-tiles" />
        <FitBounds points={fitPoints} focusKey={focusKey} />
        <ResizeHandler />

        {path.length > 1 && (
          <Polyline positions={path} pathOptions={{ color: '#f43f5e', weight: 3, dashArray: '6 8', opacity: 0.9 }} />
        )}

        {groups.map((g) => {
          const state = !selectedId || personEvents.length === 0 ? 'normal' : personPlaces.has(g.name) ? 'highlight' : 'dim'
          return (
            <Marker key={g.name} position={[g.lat, g.lng]} icon={markerIcon(g.events.length, state)} zIndexOffset={(state === 'highlight' ? 10000 : 0) + g.events.length * 10}>
              <Popup>
                <div className="min-w-56">
                  <div className="mb-2">
                    <div className="text-base font-bold">{g.name}</div>
                    {g.country && <div className="text-xs text-slate-500 dark:text-slate-400">{g.country}</div>}
                  </div>
                  <ul className="max-h-64 space-y-1.5 overflow-y-auto">
                    {g.events.map((e, i) => (
                      <li key={i} className="flex gap-2">
                        <span className="w-4 shrink-0 text-center text-slate-400" title={EVENT_LABELS[e.type]}>
                          {EVENT_ICONS[e.type]}
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs text-slate-500 dark:text-slate-400">
                            {EVENT_LABELS[e.type]}
                            {e.date && ` · ${formatDate(e.date)}`}
                          </div>
                          <div className="flex flex-wrap gap-x-1">
                            {e.personIds.map((id, j) => {
                              const p = personsById.get(id)
                              if (!p) return null
                              return (
                                <span key={id}>
                                  {j > 0 && <span className="text-slate-400">&amp; </span>}
                                  <button
                                    type="button"
                                    onClick={() => onSelect(id)}
                                    className={[
                                      'cursor-pointer font-medium hover:underline',
                                      p.gender === 'male' ? 'text-sky-700 dark:text-sky-300' : 'text-rose-700 dark:text-rose-300',
                                      id === selectedId ? 'underline' : '',
                                    ].join(' ')}
                                  >
                                    {fullName(p)}
                                  </button>
                                </span>
                              )
                            })}
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              </Popup>
            </Marker>
          )
        })}
      </MapContainer>

      {/* Filtres */}
      <div className={`absolute top-3 left-3 z-[1000] w-64 max-w-[calc(100%-1.5rem)] text-sm ${panelClass}`}>
        <button
          type="button"
          onClick={() => setFiltersOpen((o) => !o)}
          className="flex w-full cursor-pointer items-center justify-between px-3 py-2.5 font-semibold"
          aria-expanded={filtersOpen}
        >
          <span>
            Filtres
            <span className="ml-2 font-normal text-slate-500 dark:text-slate-400">
              {groups.length} lieux · {events.length} év.
            </span>
          </span>
          <span className={`text-slate-400 transition ${filtersOpen ? 'rotate-180' : ''}`}>▾</span>
        </button>
        {filtersOpen && (
          <div className="space-y-4 border-t border-slate-200 px-3 py-3 dark:border-slate-700">
            <div className="flex flex-wrap gap-2">
              {ALL_TYPES.map((t) => {
                const on = types.has(t)
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => toggleType(t)}
                    aria-pressed={on}
                    className={[
                      'cursor-pointer rounded-full border px-3 py-1.5 text-xs font-medium transition',
                      on
                        ? 'border-amber-400 bg-amber-50 text-amber-800 dark:border-amber-600 dark:bg-amber-950 dark:text-amber-200'
                        : 'border-slate-200 text-slate-500 dark:border-slate-700 dark:text-slate-400',
                    ].join(' ')}
                  >
                    {EVENT_ICONS[t]} {EVENT_LABELS[t]}
                  </button>
                )
              })}
            </div>
            {years.length > 0 && minYear < maxYear && (
              <div className="space-y-2">
                <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span>Période</span>
                  <span className="font-medium text-slate-700 dark:text-slate-200">
                    {range[0]} – {range[1]}
                  </span>
                </div>
                <input
                  type="range"
                  min={minYear}
                  max={maxYear}
                  value={range[0]}
                  onChange={(e) => setRange(([, to]) => [Math.min(Number(e.target.value), to), to])}
                  className="w-full accent-amber-500"
                  aria-label="Année de début"
                />
                <input
                  type="range"
                  min={minYear}
                  max={maxYear}
                  value={range[1]}
                  onChange={(e) => setRange(([from]) => [from, Math.max(Number(e.target.value), from)])}
                  className="w-full accent-amber-500"
                  aria-label="Année de fin"
                />
              </div>
            )}
          </div>
        )}
      </div>

      {/* Lignée affichée et parcours de la personne sélectionnée */}
      <div className={`absolute top-3 right-3 z-[1000] hidden max-w-xs space-y-1 px-3 py-2 text-xs md:block ${panelClass}`}>
        {root && (
          <div>
            Famille de sang de <strong>{fullName(root)}</strong>
          </div>
        )}
        {selected &&
          (personEvents.length > 0 ? (
            <div>
              <span className="mr-1 inline-block h-0.5 w-4 border-t-2 border-dashed border-rose-500 align-middle" />
              Parcours de <strong>{fullName(selected)}</strong>
            </div>
          ) : (
            <div className="text-slate-500 dark:text-slate-400">Aucun lieu connu pour {fullName(selected)}</div>
          ))}
      </div>
    </div>
  )
}
