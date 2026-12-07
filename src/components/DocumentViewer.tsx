import { useEffect, useState } from 'react'
import { formatDate, fullName, personsById } from '../lib/family'
import { DOCUMENT_TYPES, documentsById, isPdf } from '../lib/documents'

interface Props {
  docId: string
  /** Liste dans laquelle naviguer avec ← / → */
  list: string[]
  onNavigate: (docId: string) => void
  onClose: () => void
  onSelectPerson: (id: string) => void
}

export function DocumentViewer({ docId, list, onNavigate, onClose, onSelectPerson }: Props) {
  const doc = documentsById.get(docId)
  const [zoomed, setZoomed] = useState(false)
  const [failed, setFailed] = useState(false)
  const pos = list.indexOf(docId)
  const prev = pos > 0 ? list[pos - 1] : undefined
  const next = pos >= 0 && pos < list.length - 1 ? list[pos + 1] : undefined

  // Réinitialise l'état d'affichage quand on change de document
  const [shownId, setShownId] = useState(docId)
  if (shownId !== docId) {
    setShownId(docId)
    setZoomed(false)
    setFailed(false)
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      else if (e.key === 'ArrowLeft' && prev) onNavigate(prev)
      else if (e.key === 'ArrowRight' && next) onNavigate(next)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [prev, next, onClose, onNavigate])

  if (!doc) return null
  const type = DOCUMENT_TYPES[doc.type]
  const people = doc.personIds.map((id) => personsById.get(id)).filter((p) => !!p)
  const navButton =
    'absolute top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/50 text-xl text-white backdrop-blur hover:bg-black/70'

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black/90 md:flex-row" role="dialog" aria-modal="true" aria-label={doc.title}>
      {/* Zone d'affichage du document */}
      <div className="relative min-h-0 flex-1">
        <div
          className={`h-full w-full ${zoomed ? 'overflow-auto' : 'flex items-center justify-center overflow-hidden p-4 pt-14 md:p-10'}`}
          onClick={(e) => e.target === e.currentTarget && onClose()}
        >
          {failed ? (
            <div className="text-center text-slate-300">
              <div className="text-4xl">⚠️</div>
              <p className="mt-2">Fichier introuvable :</p>
              <code className="text-sm text-slate-400">public{doc.file}</code>
            </div>
          ) : isPdf(doc.file) ? (
            <iframe src={doc.file} title={doc.title} className="h-full w-full rounded bg-white" />
          ) : (
            <img
              src={doc.file}
              alt={doc.title}
              onError={() => setFailed(true)}
              onClick={() => setZoomed((z) => !z)}
              className={zoomed ? 'max-w-none cursor-zoom-out' : 'max-h-full max-w-full cursor-zoom-in object-contain shadow-2xl'}
              style={zoomed ? { width: '200%', maxWidth: 'none' } : undefined}
            />
          )}
        </div>

        <div className="absolute top-3 left-3 flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-black/50 text-white backdrop-blur hover:bg-black/70"
            title="Fermer (Échap)"
            aria-label="Fermer"
          >
            ✕
          </button>
          <a
            href={doc.file}
            target="_blank"
            rel="noreferrer"
            className="flex h-10 items-center rounded-full bg-black/50 px-4 text-sm text-white backdrop-blur hover:bg-black/70"
          >
            Ouvrir l'original ↗
          </a>
        </div>
        {list.length > 1 && <div className="absolute top-5 right-4 text-sm text-white/70">{pos + 1} / {list.length}</div>}

        {prev && (
          <button type="button" onClick={() => onNavigate(prev)} className={`${navButton} left-3`} aria-label="Document précédent">
            ‹
          </button>
        )}
        {next && (
          <button type="button" onClick={() => onNavigate(next)} className={`${navButton} right-3`} aria-label="Document suivant">
            ›
          </button>
        )}
      </div>

      {/* Informations */}
      <aside className="max-h-[45dvh] shrink-0 overflow-y-auto bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-sm text-slate-700 md:max-h-none md:w-96 dark:bg-slate-900 dark:text-slate-300">
        <div className="text-xs font-medium text-amber-600 dark:text-amber-400">
          {type?.icon} {type?.label}
        </div>
        <h2 className="mt-1 text-lg font-bold text-slate-900 dark:text-slate-100">{doc.title}</h2>
        {(doc.date || doc.place) && (
          <p className="mt-1 text-slate-500 dark:text-slate-400">{[formatDate(doc.date), doc.place].filter(Boolean).join(' · ')}</p>
        )}

        {people.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {people.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onSelectPerson(p.id)}
                className={[
                  'cursor-pointer rounded-full px-2.5 py-1 text-sm transition',
                  p.gender === 'male'
                    ? 'bg-sky-50 text-sky-800 hover:bg-sky-100 dark:bg-sky-950 dark:text-sky-200 dark:hover:bg-sky-900'
                    : 'bg-rose-50 text-rose-800 hover:bg-rose-100 dark:bg-rose-950 dark:text-rose-200 dark:hover:bg-rose-900',
                ].join(' ')}
              >
                {fullName(p)}
              </button>
            ))}
          </div>
        )}

        {doc.description && <p className="mt-4 whitespace-pre-line">{doc.description}</p>}

        {doc.transcription && (
          <div className="mt-5">
            <h3 className="mb-2 text-xs font-semibold tracking-wide text-slate-400 uppercase dark:text-slate-500">Transcription</h3>
            <blockquote className="border-l-4 border-amber-300 bg-amber-50/60 py-2 pr-2 pl-3 font-serif whitespace-pre-line italic dark:border-amber-700 dark:bg-amber-950/30">
              {doc.transcription}
            </blockquote>
          </div>
        )}

        {doc.source && (
          <p className="mt-5 text-xs text-slate-400 dark:text-slate-500">
            <span className="font-semibold">Source :</span> {doc.source}
          </p>
        )}
      </aside>
    </div>
  )
}
