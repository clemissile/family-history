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
  /** Paragraphes de la page « À propos » */
  about?: string[]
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

export type DocumentType = 'photo' | 'birth' | 'marriage' | 'death' | 'letter' | 'military' | 'other'

export interface FamilyDocument {
  id: string
  title: string
  type: DocumentType
  /** "AAAA", "AAAA-MM" ou "AAAA-MM-JJ" */
  date?: string
  place?: string
  /** Fichier placé dans /public/documents (image ou PDF), ex: "/documents/acte-mariage.jpg" */
  file: string
  /** Vignette facultative (sinon le fichier lui-même pour les images) */
  thumbnail?: string
  /** Personnes concernées */
  personIds: string[]
  /** Union concernée (actes de mariage, photos de mariage…) */
  familyId?: string
  description?: string
  /** Transcription du texte (lettres manuscrites, actes anciens…) */
  transcription?: string
  /** Provenance de l'original (archives départementales, album…) */
  source?: string
}
