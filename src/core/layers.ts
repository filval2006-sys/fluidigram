import { getSymbol } from './symbols/library'
import type { Component, Drawing, Line } from './types'

/** The two levels of a drawing: the pure fluid system (process) and the actuation subsystems (control air, wiring to the pilot valves). */
export type Layer = 'process' | 'air'
/** What is shown or exported: both levels or only one. */
export type LayerView = 'all' | Layer

const isPilot = (c: Component): boolean => c.symbol.startsWith('valve.pilot')
const hasAirPort = (c: Component): boolean => getSymbol(c.symbol).ports.some((p) => p.medium === 'air')

export interface LayerMap {
  /** components that belong to the air level only (pilot valves, the air supply, ...) */
  airComponents: Set<string>
  /** lines of the air level: control air, and the wiring of the pilot valves */
  airLines: Set<string>
}

/**
 * Splits a drawing into its levels. Control-air lines are air; an electrical line is air only if it ends on a
 * pilot valve (sensor wiring stays with the process). A component is air if it is a pilot valve or if every line
 * on it is air (e.g. the air bottle). Pneumatic ball valves and anything on a process line stay in the process.
 */
export function layerMap(d: Drawing): LayerMap {
  const pilots = new Set(d.components.filter(isPilot).map((c) => c.id))
  const airLines = new Set<string>()
  for (const l of d.lines) {
    if (l.fluid === 'pneumatic' || (l.fluid === 'signal' && (pilots.has(l.from.componentId) || pilots.has(l.to.componentId)))) airLines.add(l.id)
  }
  const airComponents = new Set(pilots)
  for (const c of d.components) {
    if (airComponents.has(c.id)) continue
    const ls = d.lines.filter((l) => l.from.componentId === c.id || l.to.componentId === c.id)
    if (ls.length && ls.every((l) => airLines.has(l.id))) airComponents.add(c.id)
  }
  return { airComponents, airLines }
}

export interface LayerSets { components: Set<string>; lines: Set<string> }

/**
 * Ids of what belongs to a view. A component that touches a line of the view is included even if it belongs to the
 * other level (the pneumatic ball valve in the air view, the bottle feeding both in the process view), so no line dangles;
 * in the air view the components with air ports are included too, so their connections can be drawn
 * (not when `strict`, used by the export: a dome regulator with a free dome is not part of the actuation).
 */
export function layerSets(d: Drawing, view: LayerView, strict = false): LayerSets {
  if (view === 'all') return { components: new Set(d.components.map((c) => c.id)), lines: new Set(d.lines.map((l) => l.id)) }
  const { airComponents, airLines } = layerMap(d)
  const lines = d.lines.filter((l) => (view === 'air') === airLines.has(l.id))
  const components = new Set(d.components.filter((c) => (view === 'air') === airComponents.has(c.id) || (view === 'air' && !strict && hasAirPort(c))).map((c) => c.id))
  for (const l of lines) { components.add(l.from.componentId); components.add(l.to.componentId) }
  return { components, lines: new Set(lines.map((l) => l.id)) }
}

/** Drawing reduced to a view (used by the export). Annotations stay. */
export function filterDrawing(d: Drawing, view: LayerView): Drawing {
  if (view === 'all') return d
  const s = layerSets(d, view, true)
  return { ...d, components: d.components.filter((c) => s.components.has(c.id)), lines: d.lines.filter((l: Line) => s.lines.has(l.id)) }
}

/** Per level: shown (the eye) and locked (shown but not editable). */
export type LayerState = Record<Layer, { visible: boolean; locked: boolean }>
export const LAYERS_OPEN: LayerState = { process: { visible: true, locked: false }, air: { visible: true, locked: false } }

const union = (a: LayerSets, b: LayerSets): LayerSets => ({ components: new Set([...a.components, ...b.components]), lines: new Set([...a.lines, ...b.lines]) })
const EMPTY: LayerSets = { components: new Set(), lines: new Set() }

/**
 * What the canvas shows and what can be edited, from the state of the levels. An item belongs to every level whose
 * view contains it (see `layerSets`), so the pneumatic valve stays editable while only the air level is open.
 */
export function viewSets(d: Drawing, st: LayerState): { visible: LayerSets; editable: LayerSets } {
  const sets = (pick: (l: Layer) => boolean): LayerSets => (['process', 'air'] as const).reduce((acc, l) => (pick(l) ? union(acc, layerSets(d, l)) : acc), EMPTY)
  return { visible: sets((l) => st[l].visible), editable: sets((l) => st[l].visible && !st[l].locked) }
}
