import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import calcTree from 'relatives-tree'
import type { Node } from 'relatives-tree/lib/types'
import { focusTreeNodes, personsById, type TreeScope } from '../lib/family'
import { PersonCard } from './PersonCard'

// relatives-tree raisonne en « demi-cases » : une personne occupe 2×2 unités.
const NODE_WIDTH = 200
const NODE_HEIGHT = 140
const HALF_W = NODE_WIDTH / 2
const HALF_H = NODE_HEIGHT / 2
const GAP = 16 // marge intérieure autour de chaque carte
const PADDING = 60

const MIN_ZOOM = 0.2
const MAX_ZOOM = 2
/** En dessous de ce zoom, l'arbre entier n'est plus lisible : on centre plutôt sur la racine. */
const MIN_READABLE_ZOOM = 0.45
const FALLBACK_ZOOM = 0.7
/** Distance (px) à partir de laquelle un appui devient un glissement (et n'est plus un clic). */
const DRAG_THRESHOLD = 6
/** Hauteur de la fiche mobile (doit correspondre à h-[min(75dvh,40rem)] dans App.tsx). */
const MOBILE_SHEET_RATIO = 0.75
const MOBILE_SHEET_MAX = 640

type View = { x: number; y: number; zoom: number }
type Point = { x: number; y: number }

const clampZoom = (z: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, z))

/** Zoome en gardant fixe le point (mx, my) de l'écran. */
function zoomAround(v: View, zoom: number, mx: number, my: number): View {
  const z = clampZoom(zoom)
  const k = z / v.zoom
  return { zoom: z, x: mx - (mx - v.x) * k, y: my - (my - v.y) * k }
}

interface Props {
  nodes: Node[]
  rootId: string
  selectedId: string | null
  onSelect: (id: string) => void
  onRecenter: (id: string) => void
}

export function FamilyTree({ nodes, rootId, selectedId, onSelect, onRecenter }: Props) {
  const [scope, setScope] = useState<TreeScope>('all')
  const { tree, collapsed } = useMemo(() => {
    const focused = focusTreeNodes(nodes, rootId, scope)
    return { tree: calcTree(focused.nodes, { rootId }), collapsed: focused.collapsed }
  }, [nodes, rootId, scope])
  const width = tree.canvas.width * HALF_W + PADDING * 2
  const height = tree.canvas.height * HALF_H + PADDING * 2

  const viewportRef = useRef<HTMLDivElement>(null)
  const [view, setView] = useState<View>({ x: 0, y: 0, zoom: 1 })
  const viewRef = useRef(view)
  useEffect(() => {
    viewRef.current = view
  }, [view])

  const fit = () => {
    const el = viewportRef.current
    if (!el) return
    const w = el.clientWidth
    const h = el.clientHeight
    const zoom = Math.min(1, w / width, h / height)
    if (zoom >= MIN_READABLE_ZOOM) {
      setView({ zoom, x: (w - width * zoom) / 2, y: (h - height * zoom) / 2 })
      return
    }
    // Petit écran : on garde un zoom lisible et on centre sur la personne racine
    const root = tree.nodes.find((n) => n.id === rootId)
    const cx = PADDING + ((root?.left ?? 0) + 1) * HALF_W
    const cy = PADDING + ((root?.top ?? 0) + 1) * HALF_H
    setView({ zoom: FALLBACK_ZOOM, x: w / 2 - cx * FALLBACK_ZOOM, y: h / 2 - cy * FALLBACK_ZOOM })
  }

  // Recadre l'arbre à chaque changement de racine
  useLayoutEffect(fit, [rootId, width, height, tree.nodes])

  // Animation douce uniquement pour les déplacements automatiques (pas pendant un geste)
  const [smooth, setSmooth] = useState(false)

  // Sur mobile, la fiche s'ouvre en bas de l'écran : on ramène la carte sélectionnée dans la partie visible
  useEffect(() => {
    const el = viewportRef.current
    const node = tree.nodes.find((n) => n.id === selectedId)
    if (!el || !node || !window.matchMedia('(max-width: 767px)').matches) return
    const rect = el.getBoundingClientRect()
    const sheetHeight = Math.min(window.innerHeight * MOBILE_SHEET_RATIO, MOBILE_SHEET_MAX)
    const visibleBottom = window.innerHeight - sheetHeight - rect.top
    const v = viewRef.current
    const cx = PADDING + (node.left + 1) * HALF_W
    const cy = PADDING + (node.top + 1) * HALF_H
    setSmooth(true)
    setView({ ...v, x: el.clientWidth / 2 - cx * v.zoom, y: Math.max(visibleBottom, 0) / 2 - cy * v.zoom })
  }, [selectedId, tree.nodes])

  // Quand la zone change de taille (rotation, ouverture du panneau…), on garde le même point au centre
  useEffect(() => {
    const el = viewportRef.current
    if (!el) return
    let prev = { w: el.clientWidth, h: el.clientHeight }
    const observer = new ResizeObserver(() => {
      const next = { w: el.clientWidth, h: el.clientHeight }
      const dx = (next.w - prev.w) / 2
      const dy = (next.h - prev.h) / 2
      prev = next
      if (dx || dy) setView((v) => ({ ...v, x: v.x + dx, y: v.y + dy }))
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  // Zoom à la molette / pincement trackpad, centré sur le curseur
  useEffect(() => {
    const el = viewportRef.current
    if (!el) return
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      setSmooth(false)
      const rect = el.getBoundingClientRect()
      const speed = e.ctrlKey ? 0.01 : 0.0015 // le pincement trackpad envoie de petits deltas avec ctrlKey
      setView((v) => zoomAround(v, v.zoom * Math.exp(-e.deltaY * speed), e.clientX - rect.left, e.clientY - rect.top))
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [])

  // --- Gestes : glisser (souris / 1 doigt) et pincer (2 doigts) ---
  const pointers = useRef(new Map<number, Point>())
  const gesture = useRef<{ view: View; points: Point[]; moved: boolean } | null>(null)
  const suppressClick = useRef(false)

  const localPoint = (e: ReactPointerEvent): Point => {
    const rect = viewportRef.current!.getBoundingClientRect()
    return { x: e.clientX - rect.left, y: e.clientY - rect.top }
  }

  /** Repart d'une base neutre avec les doigts encore posés (évite les sauts 2 doigts → 1 doigt). */
  const resetGesture = (moved: boolean) => {
    gesture.current = pointers.current.size
      ? { view: viewRef.current, points: [...pointers.current.values()], moved }
      : null
  }

  const onPointerDown = (e: ReactPointerEvent) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    if (pointers.current.size === 0) suppressClick.current = false
    setSmooth(false)
    pointers.current.set(e.pointerId, localPoint(e))
    resetGesture(gesture.current?.moved ?? false)
  }

  const onPointerMove = (e: ReactPointerEvent) => {
    const g = gesture.current
    if (!g || !pointers.current.has(e.pointerId)) return
    pointers.current.set(e.pointerId, localPoint(e))
    const pts = [...pointers.current.values()]

    if (pts.length === 1 && g.points.length === 1) {
      const dx = pts[0].x - g.points[0].x
      const dy = pts[0].y - g.points[0].y
      if (!g.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD) return
      if (!g.moved) {
        g.moved = true
        // Capture prise seulement une fois le glissement confirmé, sinon les clics sur les cartes seraient perdus
        viewportRef.current?.setPointerCapture(e.pointerId)
      }
      const next = { ...g.view, x: g.view.x + dx, y: g.view.y + dy }
      viewRef.current = next
      setView(next)
    } else if (pts.length >= 2 && g.points.length >= 2) {
      g.moved = true
      const [a0, b0] = g.points
      const [a1, b1] = pts
      const c0 = { x: (a0.x + b0.x) / 2, y: (a0.y + b0.y) / 2 }
      const c1 = { x: (a1.x + b1.x) / 2, y: (a1.y + b1.y) / 2 }
      const ratio = Math.hypot(a1.x - b1.x, a1.y - b1.y) / Math.max(1, Math.hypot(a0.x - b0.x, a0.y - b0.y))
      const zoom = clampZoom(g.view.zoom * ratio)
      // Le point de l'arbre situé sous le centre initial des doigts suit le nouveau centre
      const wx = (c0.x - g.view.x) / g.view.zoom
      const wy = (c0.y - g.view.y) / g.view.zoom
      const next = { zoom, x: c1.x - wx * zoom, y: c1.y - wy * zoom }
      viewRef.current = next
      setView(next)
    }
  }

  const onPointerEnd = (e: ReactPointerEvent) => {
    if (!pointers.current.delete(e.pointerId)) return
    if (gesture.current?.moved) suppressClick.current = true
    resetGesture(true)
  }

  const zoomBy = (factor: number) => {
    const el = viewportRef.current
    if (!el) return
    setSmooth(true)
    setView((v) => zoomAround(v, v.zoom * factor, el.clientWidth / 2, el.clientHeight / 2))
  }

  const controlClass =
    'flex h-10 w-10 items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer'

  return (
    <div
      ref={viewportRef}
      className="relative h-full w-full cursor-grab touch-none overflow-hidden bg-slate-50 bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:20px_20px] select-none active:cursor-grabbing dark:bg-slate-950 dark:bg-[radial-gradient(#1e293b_1px,transparent_1px)]"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
      onClickCapture={(e) => {
        // Un glissement qui se termine sur une carte ne doit pas l'ouvrir
        if (suppressClick.current) {
          e.stopPropagation()
          e.preventDefault()
          suppressClick.current = false
        }
      }}
    >
      <div
        className={`absolute top-0 left-0 origin-top-left ${smooth ? 'transition-transform duration-300 ease-out' : ''}`}
        onTransitionEnd={(e) => e.target === e.currentTarget && setSmooth(false)}
        style={{ width, height, transform: `translate(${view.x}px, ${view.y}px) scale(${view.zoom})` }}
      >
        <svg className="absolute inset-0" width={width} height={height}>
          <g transform={`translate(${PADDING}, ${PADDING})`} className="stroke-slate-400 dark:stroke-slate-600" strokeWidth={2}>
            {tree.connectors.map(([x1, y1, x2, y2], i) => (
              <line key={i} x1={x1 * HALF_W} y1={y1 * HALF_H} x2={x2 * HALF_W} y2={y2 * HALF_H} />
            ))}
          </g>
        </svg>

        {tree.nodes.map((node) => {
          const person = personsById.get(node.id)
          const style = {
            left: PADDING + node.left * HALF_W + GAP / 2,
            top: PADDING + node.top * HALF_H + GAP / 2,
            width: NODE_WIDTH - GAP,
            height: NODE_HEIGHT - GAP,
          }
          // Les conjoints non renseignés (cf. buildTreeNodes) ne sont pas affichés : seul le trait
          // reliant le parent connu à ses enfants reste visible
          if (!person) return null
          return (
            <div key={node.id} className="absolute" style={style}>
              <PersonCard
                person={person}
                isRoot={node.id === rootId}
                isSelected={node.id === selectedId}
                hasSubTree={node.hasSubTree || collapsed.has(node.id)}
                onSelect={() => onSelect(node.id)}
                onRecenter={() => onRecenter(node.id)}
              />
            </div>
          )
        })}
      </div>

      <div
        className="absolute right-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] flex flex-col gap-2 sm:right-4 sm:bottom-4"
        onPointerDown={(e) => e.stopPropagation()}
      >
        {/* Partie de l'arbre affichée */}
        <div role="radiogroup" aria-label="Partie de l'arbre affichée" className={controlGroupClass}>
          {SCOPES.map((o, i) => (
            <button
              key={o.value}
              type="button"
              role="radio"
              aria-checked={scope === o.value}
              title={o.label}
              aria-label={o.label}
              onClick={() => setScope(o.value)}
              className={[
                controlClass,
                i > 0 ? 'border-t border-slate-200 dark:border-slate-700' : '',
                scope === o.value ? 'bg-amber-100 text-amber-700 hover:bg-amber-100 dark:bg-amber-900/60 dark:text-amber-200 dark:hover:bg-amber-900/60' : '',
              ].join(' ')}
            >
              <ScopeIcon scope={o.value} />
            </button>
          ))}
        </div>

        <div className={controlGroupClass}>
          <button type="button" className={controlClass} onClick={() => zoomBy(1.2)} title="Zoom avant" aria-label="Zoom avant">
            +
          </button>
          <button
            type="button"
            className={`${controlClass} border-y border-slate-200 dark:border-slate-700`}
            onClick={() => zoomBy(1 / 1.2)}
            title="Zoom arrière"
            aria-label="Zoom arrière"
          >
            −
          </button>
          <button type="button" className={`${controlClass} text-xs`} onClick={() => {
              setSmooth(true)
              fit()
            }}
            title="Recadrer" aria-label="Recadrer">
            ⤢
          </button>
        </div>
      </div>
    </div>
  )
}

const SCOPES: { value: TreeScope; label: string }[] = [
  { value: 'all', label: 'Tout afficher' },
  { value: 'ancestors', label: 'Ascendance uniquement' },
  { value: 'descendants', label: 'Descendance uniquement' },
]

const controlGroupClass =
  'flex flex-col overflow-hidden rounded-lg border border-slate-200 bg-white text-slate-700 shadow dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'

/** Pictogrammes : personne centrée (point plein) et branches vers le haut et/ou le bas. */
function ScopeIcon({ scope }: { scope: TreeScope }) {
  const up = scope !== 'descendants'
  const down = scope !== 'ancestors'
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden>
      {up && (
        <>
          <path d="M10 10V6M5 6h10M5 6V4.5M15 6V4.5" />
          <circle cx="5" cy="3" r="1.6" fill="currentColor" stroke="none" />
          <circle cx="15" cy="3" r="1.6" fill="currentColor" stroke="none" />
        </>
      )}
      {down && (
        <>
          <path d="M10 10v4M5 14h10M5 14v1.5M15 14v1.5" />
          <circle cx="5" cy="17" r="1.6" fill="currentColor" stroke="none" />
          <circle cx="15" cy="17" r="1.6" fill="currentColor" stroke="none" />
        </>
      )}
      <circle cx="10" cy="10" r="2.6" fill="currentColor" stroke="none" />
    </svg>
  )
}
