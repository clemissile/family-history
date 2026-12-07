export type Gender = 'male' | 'female'

/** Événement daté et localisé. Les dates acceptent "AAAA", "AAAA-MM" ou "AAAA-MM-JJ". */
export interface LifeEvent {
  date?: string
  place?: string
}

export interface Person {
  id: string
  firstName: string
  lastName: string
  /** Nom de naissance (nom de jeune fille), si différent de lastName */
  birthName?: string
  gender: Gender
  birth?: LifeEvent | null
  /** null ou absent = personne vivante */
  death?: LifeEvent | null
  occupation?: string
  notes?: string
  /** Chemin vers une photo placée dans /public (ex: "/photos/p01.jpg") */
  photo?: string
}

export type FamilyStatus = 'married' | 'divorced' | 'partners'

export interface Family {
  id: string
  /** 1 ou 2 identifiants de personnes */
  partners: string[]
  status?: FamilyStatus
  marriage?: LifeEvent | null
  /** Identifiants des enfants issus de ce couple */
  children: string[]
}

export interface Settings {
  title: string
  /** Personne affichée au centre de l'arbre au démarrage */
  rootId: string
}

/** Coordonnées d'un lieu, référencé par son nom exact dans persons.json / families.json */
export interface Place {
  lat: number
  lng: number
  country?: string
}

export type PlaceEventType = 'birth' | 'death' | 'marriage'

export interface PlaceEvent {
  type: PlaceEventType
  place: string
  date?: string
  /** 1 personne (naissance, décès) ou les partenaires (mariage) */
  personIds: string[]
}
