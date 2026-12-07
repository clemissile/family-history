import placesJson from '../data/places.json'
import type { Place, PlaceEvent, PlaceEventType } from '../types'
import { families, persons } from './family'

export const places = placesJson as Record<string, Place>

export const EVENT_LABELS: Record<PlaceEventType, string> = {
  birth: 'Naissance',
  death: 'Décès',
  marriage: 'Mariage',
}

export const EVENT_ICONS: Record<PlaceEventType, string> = {
  birth: '★',
  death: '†',
  marriage: '⚭',
}

/** Tous les événements localisés (naissances, décès, mariages), triés par date. */
export function collectEvents(): PlaceEvent[] {
  const events: PlaceEvent[] = []
  for (const p of persons) {
    if (p.birth?.place) events.push({ type: 'birth', place: p.birth.place, date: p.birth.date, personIds: [p.id] })
    if (p.death?.place) events.push({ type: 'death', place: p.death.place, date: p.death.date, personIds: [p.id] })
  }
  for (const f of families) {
    if (f.marriage?.place) events.push({ type: 'marriage', place: f.marriage.place, date: f.marriage.date, personIds: f.partners })
  }
  return events.sort((a, b) => (a.date ?? '9999').localeCompare(b.date ?? '9999'))
}

/** Lieux cités dans les données mais absents de places.json. */
export function validatePlaces(): string[] {
  const missing = new Set(collectEvents().map((e) => e.place).filter((name) => !places[name]))
  return [...missing].map((name) => `places.json : coordonnées manquantes pour "${name}" (le lieu n'apparaît pas sur la carte)`)
}
