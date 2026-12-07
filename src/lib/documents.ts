import documentsJson from '../data/documents.json'
import type { DocumentType, FamilyDocument } from '../types'
import { families, personsById } from './family'

/** Documents triés par date (les non datés à la fin). */
export const documents = (documentsJson as FamilyDocument[])
  .slice()
  .sort((a, b) => (a.date ?? '9999').localeCompare(b.date ?? '9999'))

export const documentsById = new Map(documents.map((d) => [d.id, d]))

export const DOCUMENT_TYPES: Record<DocumentType, { label: string; plural: string; icon: string }> = {
  photo: { label: 'Photo', plural: 'Photos', icon: '📷' },
  birth: { label: 'Acte de naissance', plural: 'Actes de naissance', icon: '👶' },
  marriage: { label: 'Acte de mariage', plural: 'Actes de mariage', icon: '💍' },
  death: { label: 'Acte de décès', plural: 'Actes de décès', icon: '🕯️' },
  letter: { label: 'Lettre', plural: 'Lettres', icon: '✉️' },
  military: { label: 'Document militaire', plural: 'Documents militaires', icon: '🎖️' },
  other: { label: 'Autre', plural: 'Autres', icon: '📄' },
}

export const isPdf = (file: string) => /\.pdf$/i.test(file)

/** Documents concernant une personne, directement ou via une de ses unions. */
export function documentsOf(personId: string): FamilyDocument[] {
  const familyIds = new Set(families.filter((f) => f.partners.includes(personId)).map((f) => f.id))
  return documents.filter((d) => d.personIds.includes(personId) || (d.familyId && familyIds.has(d.familyId)))
}

export function validateDocuments(): string[] {
  const errors: string[] = []
  const seen = new Set<string>()
  const familyIds = new Set(families.map((f) => f.id))
  for (const d of documents) {
    if (seen.has(d.id)) errors.push(`Identifiant de document en double : ${d.id}`)
    seen.add(d.id)
    if (!DOCUMENT_TYPES[d.type]) errors.push(`Document ${d.id} : type inconnu "${d.type}"`)
    if (!d.file) errors.push(`Document ${d.id} : champ "file" manquant`)
    for (const pid of d.personIds ?? []) {
      if (!personsById.has(pid)) errors.push(`Document ${d.id} : personne inconnue "${pid}"`)
    }
    if (d.familyId && !familyIds.has(d.familyId)) errors.push(`Document ${d.id} : famille inconnue "${d.familyId}"`)
  }
  return errors
}
