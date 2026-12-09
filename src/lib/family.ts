import type { Node } from 'relatives-tree/lib/types'
import familiesJson from '../data/families.json'
import personsJson from '../data/persons.json'
import settingsJson from '../data/settings.json'
import type { Family, LifeEvent, Person, Settings } from '../types'

export const persons = personsJson as Person[]
export const families = familiesJson as Family[]
export const settings = settingsJson as Settings

export const personsById = new Map(persons.map((p) => [p.id, p]))

type RelType = Node['spouses'][number]['type']
type Relation = { id: string; type: RelType }

/** Vérifie la cohérence des fichiers JSON et renvoie la liste des problèmes détectés. */
export function validateData(): string[] {
  const errors: string[] = []
  const seen = new Set<string>()
  for (const p of persons) {
    if (seen.has(p.id)) errors.push(`Identifiant de personne en double : ${p.id}`)
    seen.add(p.id)
    if (p.gender !== 'male' && p.gender !== 'female') {
      errors.push(`${p.id} : "gender" doit valoir "male" ou "female"`)
    }
  }
  const DATE_RE = /^\d{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\d|3[01]))?)?$/
  const checkDate = (where: string, date?: string) => {
    if (date && !DATE_RE.test(date)) errors.push(`${where} : date invalide "${date}" (format AAAA, AAAA-MM ou AAAA-MM-JJ)`)
  }
  for (const p of persons) {
    checkDate(`${p.id} (naissance)`, p.birth?.date)
    checkDate(`${p.id} (décès)`, p.death?.date)
  }
  const familySeen = new Set<string>()
  const childOf = new Map<string, string>()
  for (const f of families) {
    if (familySeen.has(f.id)) errors.push(`Identifiant de famille en double : ${f.id}`)
    familySeen.add(f.id)
    checkDate(`Famille ${f.id} (mariage)`, f.marriage?.date)
    if (f.partners.length < 1 || f.partners.length > 2) {
      errors.push(`Famille ${f.id} : 1 ou 2 partenaires attendus`)
    }
    for (const id of [...f.partners, ...f.children]) {
      if (!personsById.has(id)) errors.push(`Famille ${f.id} : personne inconnue "${id}"`)
    }
    for (const c of f.children) {
      const other = childOf.get(c)
      if (other) errors.push(`${c} est enfant de deux familles (${other} et ${f.id})`)
      childOf.set(c, f.id)
    }
  }
  if (!personsById.has(settings.rootId)) {
    errors.push(`settings.json : rootId "${settings.rootId}" introuvable`)
  }
  return errors
}

function pushUnique(list: Relation[], rel: Relation) {
  if (!list.some((r) => r.id === rel.id)) list.push(rel)
}

/** Préfixe des conjoints « inconnus » générés pour la mise en page (ils n'existent pas dans persons.json). */
export const UNKNOWN_PARTNER_PREFIX = 'unknown:'

export const isUnknownPartner = (id: string) => id.startsWith(UNKNOWN_PARTNER_PREFIX)

const emptyRels = () => ({ parents: [] as Relation[], children: [] as Relation[], siblings: [] as Relation[], spouses: [] as Relation[] })

/** Convertit nos fichiers JSON au format attendu par la librairie de mise en page relatives-tree. */
export function buildTreeNodes(): Node[] {
  const rels = new Map(persons.map((p) => [p.id, emptyRels()]))
  const genders = new Map(persons.map((p) => [p.id, p.gender as Node['gender']]))

  const unionCount = new Map<string, number>()
  for (const f of families) for (const p of f.partners) unionCount.set(p, (unionCount.get(p) ?? 0) + 1)

  families.forEach((f, index) => {
    const partners = f.partners.filter((id) => rels.has(id))
    const children = f.children.filter((id) => rels.has(id))
    const spouseType: RelType = (f.status === 'divorced' ? 'divorced' : 'married') as RelType

    // relatives-tree n'affiche sous un couple que les enfants communs aux deux conjoints, et place les
    // enfants des autres unions sous les ex-conjoints. Si l'autre parent n'est pas renseigné alors que le
    // parent connu a d'autres unions, ces enfants disparaîtraient : on crée un conjoint « inconnu » virtuel,
    // qui réserve la place dans la mise en page mais n'est pas dessiné (seul le trait vers les enfants reste).
    if (partners.length === 1 && children.length > 0 && (unionCount.get(partners[0]) ?? 0) > 1) {
      const unknownId = `${UNKNOWN_PARTNER_PREFIX}${f.id}:${index}`
      rels.set(unknownId, emptyRels())
      genders.set(unknownId, (genders.get(partners[0]) === 'male' ? 'female' : 'male') as Node['gender'])
      partners.push(unknownId)
    }

    if (partners.length === 2) {
      const [a, b] = partners
      pushUnique(rels.get(a)!.spouses, { id: b, type: spouseType })
      pushUnique(rels.get(b)!.spouses, { id: a, type: spouseType })
    }
    for (const c of children) {
      for (const p of partners) {
        pushUnique(rels.get(c)!.parents, { id: p, type: 'blood' as RelType })
        pushUnique(rels.get(p)!.children, { id: c, type: 'blood' as RelType })
      }
    }
  })

  // Frères et sœurs : partagent au moins un parent (demi-frère/sœur si un seul en commun)
  for (const p of persons) {
    const mine = rels.get(p.id)!
    const myParents = new Set(mine.parents.map((r) => r.id))
    if (myParents.size === 0) continue
    for (const other of persons) {
      if (other.id === p.id) continue
      const theirParents = rels.get(other.id)!.parents.map((r) => r.id)
      const common = theirParents.filter((id) => myParents.has(id)).length
      if (common === 0) continue
      const full = common === myParents.size && common === theirParents.length
      pushUnique(mine.siblings, { id: other.id, type: (full ? 'blood' : 'half') as RelType })
    }
  }

  return [...rels].map(([id, r]) => ({ id, gender: genders.get(id)!, ...r }))
}

/** Nom affiché : prénom + nom de naissance (les femmes mariées apparaissent sous leur nom de jeune fille). */
export function fullName(p: Person): string {
  return `${p.firstName} ${p.birthName ?? p.lastName}`
}

/** « épouse Dupont » quand un nom de naissance est renseigné (nom d'usage issu du mariage), sinon null. */
export function marriedNameLabel(p: Person): string | null {
  if (!p.birthName) return null
  return `${p.gender === 'female' ? 'épouse' : 'époux'} ${p.lastName}`
}

const MONTHS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.']

/** Formate "AAAA", "AAAA-MM" ou "AAAA-MM-JJ" en français. */
export function formatDate(date?: string): string {
  if (!date) return ''
  const [y, m, d] = date.split('-')
  if (!m) return y
  const month = MONTHS[Number(m) - 1] ?? m
  return d ? `${Number(d)} ${month} ${y}` : `${month} ${y}`
}

export function year(event?: LifeEvent | null): string {
  return event?.date?.slice(0, 4) ?? '?'
}

export function lifespan(p: Person): string {
  const b = year(p.birth)
  // Sans date de naissance : « ? » (ou « ? – 1978 » si le décès est daté)
  if (!p.death) return b === '?' ? '?' : `né${p.gender === 'female' ? 'e' : ''} en ${b}`
  return `${b} – ${year(p.death)}`
}

export function age(p: Person): number | null {
  const b = p.birth?.date
  if (!b) return null
  const end = p.death ? p.death.date : new Date().toISOString().slice(0, 10)
  if (!end) return null
  const [by, bm = '01', bd = '01'] = b.split('-')
  const [ey, em = '12', ed = '31'] = end.split('-')
  let a = Number(ey) - Number(by)
  if (Number(em) < Number(bm) || (em === bm && Number(ed) < Number(bd))) a--
  return a
}

export function parentsOf(id: string): Person[] {
  const f = families.find((f) => f.children.includes(id))
  return f ? f.partners.map((pid) => personsById.get(pid)).filter((p): p is Person => !!p) : []
}

export function unionsOf(id: string): { family: Family; partner?: Person; children: Person[] }[] {
  return families
    .filter((f) => f.partners.includes(id))
    .map((family) => ({
      family,
      partner: personsById.get(family.partners.find((pid) => pid !== id) ?? ''),
      children: family.children.map((c) => personsById.get(c)).filter((p): p is Person => !!p),
    }))
}

export function siblingsOf(id: string): Person[] {
  const parentIds = new Set(parentsOf(id).map((p) => p.id))
  if (parentIds.size === 0) return []
  const ids = new Set<string>()
  for (const f of families) {
    if (f.partners.some((p) => parentIds.has(p))) f.children.forEach((c) => c !== id && ids.add(c))
  }
  return [...ids].map((c) => personsById.get(c)!).filter(Boolean)
}

/** Partie de l'arbre affichée autour de la personne centrée. */
export type TreeScope = 'all' | 'ancestors' | 'descendants'

/**
 * Restreint l'arbre centré sur `rootId` :
 * - 'all' : ses frères et sœurs (y compris demi-frères/sœurs) sont affichés seuls, sans leurs conjoints ni
 *   leurs enfants ; ascendance et descendance complètes ;
 * - 'ancestors' : uniquement la personne et ses ascendants (ni conjoint, ni enfants, ni frères et sœurs) ;
 * - 'descendants' : uniquement la personne, son ou ses conjoints et sa descendance.
 * Renvoie aussi les personnes « repliées », pour signaler qu'elles ont une famille non affichée.
 */
export function focusTreeNodes(
  nodes: Node[],
  rootId: string,
  scope: TreeScope = 'all',
): { nodes: Node[]; collapsed: Set<string> } {
  const byId = new Map(nodes.map((n) => [n.id, n]))
  const root = byId.get(rootId)
  const collapsed = new Set<string>()
  if (!root) return { nodes, collapsed }

  if (scope === 'descendants') {
    // Sans parents, relatives-tree n'affiche que la personne, ses conjoints et leurs descendants
    return { nodes: nodes.map((n) => (n.id === rootId ? { ...n, parents: [], siblings: [] } : n)), collapsed }
  }

  if (scope === 'ancestors') {
    const parentIds = new Set(root.parents.map((r) => r.id))
    return {
      nodes: nodes.map((n) => {
        if (n.id === rootId) return { ...n, children: [], spouses: [], siblings: [] }
        // Les parents ne gardent que la personne centrée comme enfant, et l'autre parent comme conjoint
        if (parentIds.has(n.id)) {
          return {
            ...n,
            children: n.children.filter((r) => r.id === rootId),
            spouses: n.spouses.filter((r) => parentIds.has(r.id)),
          }
        }
        return n
      }),
      collapsed,
    }
  }

  const siblings = new Set<string>()
  for (const parent of root.parents) {
    for (const child of byId.get(parent.id)?.children ?? []) {
      if (child.id !== rootId) siblings.add(child.id)
    }
  }

  const result = nodes.map((n) => {
    if (!siblings.has(n.id) || (n.spouses.length === 0 && n.children.length === 0)) return n
    collapsed.add(n.id)
    return { ...n, spouses: [], children: [] }
  })
  return { nodes: result, collapsed }
}

/** Parcours en profondeur depuis `starts` en suivant `next`, en ne gardant que les personnes connues. */
function closure(starts: string[], next: (id: string) => string[]): Set<string> {
  const ids = new Set(starts)
  const stack = [...starts]
  while (stack.length) {
    for (const id of next(stack.pop()!)) {
      if (!ids.has(id) && personsById.has(id)) {
        ids.add(id)
        stack.push(id)
      }
    }
  }
  return ids
}

/**
 * Parents par le sang de la personne : elle-même, tous ses ascendants et tous les descendants de ceux-ci
 * (enfants, frères et sœurs, neveux, oncles et tantes, cousins…). Les conjoints n'en font pas partie.
 */
export function bloodRelativeIds(rootId: string): Set<string> {
  const ancestors = closure([rootId], (id) => families.filter((f) => f.children.includes(id)).flatMap((f) => f.partners))
  return closure([...ancestors], (id) => families.filter((f) => f.partners.includes(id)).flatMap((f) => f.children))
}
