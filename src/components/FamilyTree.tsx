import { useEffect, useMemo, useRef, useState } from 'react'
import calcTree from 'relatives-tree'
import type { Node } from 'relatives-tree/lib/types'
import { personsById } from '../lib/family'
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

interface Props {
  nodes: Node[]
  rootId: string
  selectedId: string | null
  onSelect: (id: string) => void
  onRecenter: (id: string) => void
}

export function FamilyTree({ nodes, rootId, selectedId, onSelect, onRecenter }: Props) {
  const tree = useMemo(() => calcTree(nodes, { rootId }), [nodes, rootId])
  const width = tree.canvas.width * HALF_W + PADDING * 2
  const height = tree.canvas.height * HALF_H + PADDING * 2

  const viewportRef = useRef<HTMLDivElement>(null)
  const [view, setView] = useState({ x: 0, y: 0, zoom: 1 })
  const drag = useRef<{ x: number; y: number; vx: number; vy: number } | null>(null)

  const fit = () => {
    const el = viewportRef.current
    if (!el) return
    const zoom = Math.min(1, el.clientWidth / width, el.clientHeight / height)
    setView({ zoom, x: (el.clientWidth - width * zoom) / 2, y: (el.clientHeight - height * zoom) / 2 })
  }

  // Recadre l'arbre à chaque changement de racine
  useEffect(fit, [rootId, width, height])

  // Zoom à la molette, centré sur le curseur (listener non passif pour pouvoir bloquer le scroll)
  useEffect(() => {
    const el = viewportRef.current
    if (!el) return
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      const rect = el.getBoundingClientRect()
      const mx = e.clientX - rect.left
      const my = e.clientY - rect.top
      setView((v) => {
        const zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, v.zoom * Math.exp(-e.deltaY * 0.0015)))
        const k = zoom / v.zoom
        return { zoom, x: mx - (mx - v.x) * k, y: my - (my - v.y) * k }
      })
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [])

  const zoomBy = (factor: number) => {
    const el = viewportRef.current
    if (!el) return
    const mx = el.clientWidth / 2
    const my = el.clientHeight / 2
    setView((v) => {
      const zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, v.zoom * factor))
      const k = zoom / v.zoom
      return { zoom, x: mx - (mx - v.x) * k, y: my - (my - v.y) * k }
    })
  }

  return (
    <div
      ref={viewportRef}
      className="relative h-full w-full cursor-grab overflow-hidden bg-slate-50 bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] dark:bg-slate-950 dark:bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:20px_20px] active:cursor-grabbing"
      onPointerDown={(e) => {
        drag.current = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y }
        e.currentTarget.setPointerCapture(e.pointerId)
      }}
      onPointerMove={(e) => {
        const d = drag.current
        if (!d) return
        setView((v) => ({ ...v, x: d.vx + e.clientX - d.x, y: d.vy + e.clientY - d.y }))
      }}
      onPointerUp={() => (drag.current = null)}
      onPointerCancel={() => (drag.current = null)}
    >
      <div
        className="absolute top-0 left-0 origin-top-left"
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
          if (!person) return null
          return (
            <div
              key={node.id}
              className="absolute"
              style={{
                left: PADDING + node.left * HALF_W + GAP / 2,
                top: PADDING + node.top * HALF_H + GAP / 2,
                width: NODE_WIDTH - GAP,
                height: NODE_HEIGHT - GAP,
              }}
            >
              <PersonCard
                person={person}
                isRoot={node.id === rootId}
                isSelected={node.id === selectedId}
                hasSubTree={node.hasSubTree}
                onSelect={() => onSelect(node.id)}
                onRecenter={() => onRecenter(node.id)}
              />
            </div>
          )
        })}
      </div>

      <div
        className="absolute right-4 bottom-4 flex flex-col overflow-hidden rounded-lg border border-slate-200 bg-white text-slate-700 shadow dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        onPointerDown={(e) => e.stopPropagation()}
      >
        <button type="button" className="px-3 py-2 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer" onClick={() => zoomBy(1.2)} title="Zoom avant">
          +
        </button>
        <button type="button" className="border-y border-slate-200 dark:border-slate-700 px-3 py-2 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer" onClick={() => zoomBy(1 / 1.2)} title="Zoom arrière">
          −
        </button>
        <button type="button" className="px-3 py-2 text-xs hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer" onClick={fit} title="Ajuster à l'écran">
          ⤢
        </button>
      </div>
    </div>
  )
}
