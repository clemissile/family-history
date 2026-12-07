import { useState } from 'react'
import { DOCUMENT_TYPES, isPdf } from '../lib/documents'
import type { FamilyDocument } from '../types'

/** Aperçu d'un document : l'image elle-même, ou une icône pour les PDF / fichiers introuvables. */
export function DocumentThumb({ doc, className = '' }: { doc: FamilyDocument; className?: string }) {
  const [failed, setFailed] = useState(false)
  const src = doc.thumbnail ?? (isPdf(doc.file) ? undefined : doc.file)

  if (!src || failed) {
    return (
      <div className={`flex flex-col items-center justify-center gap-1 bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500 ${className}`}>
        <span className="text-3xl">{failed ? '⚠️' : DOCUMENT_TYPES[doc.type]?.icon ?? '📄'}</span>
        <span className="text-xs">{failed ? 'Fichier introuvable' : isPdf(doc.file) ? 'PDF' : ''}</span>
      </div>
    )
  }
  return <img src={src} alt="" loading="lazy" onError={() => setFailed(true)} className={`object-cover ${className}`} />
}
