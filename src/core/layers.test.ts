import { describe, expect, it } from 'vitest'
import { addComponent, connectPorts } from './edit'
import { createEmptyDocument } from './documents'
import { filterDrawing, layerMap, layerSets } from './layers'
import { bomRows } from './render/bom'
import { planSections, renderSections } from './render/sections'

function plant() {
  const doc = createEmptyDocument()
  const tank = addComponent(doc, 'vessel.tank', 40, 60)
  const valve = addComponent(doc, 'valve.ball.pneu', 100, 60)
  const vent = addComponent(doc, 'fitting.vent', 140, 60)
  const bottle = addComponent(doc, 'vessel.copv', 60, 170)
  const pilot = addComponent(doc, 'valve.pilot52', 110, 130)
  const c = (a: string, pa: string, b: string, pb: string, f: 'oxidizer' | 'pneumatic') =>
    connectPorts(doc.drawing, { componentId: a, portId: pa }, { componentId: b, portId: pb }, f)!
  const l1 = c(tank.id, 'right', valve.id, 'a', 'oxidizer')
  const l2 = c(valve.id, 'b', vent.id, 'a', 'oxidizer')
  const l3 = c(bottle.id, 'right', pilot.id, 'p', 'pneumatic')
  const l4 = c(pilot.id, 'a', valve.id, 'air', 'pneumatic')
  return { doc, tank, valve, vent, bottle, pilot, l1, l2, l3, l4 }
}

describe('levels', () => {
  it('splits the drawing into fluid system and actuation', () => {
    const p = plant()
    const m = layerMap(p.doc.drawing)
    expect([...m.airComponents].sort()).toEqual([p.bottle.id, p.pilot.id].sort())
    expect([...m.airLines].sort()).toEqual([p.l3, p.l4].sort())
  })

  it('the air view keeps the pneumatic valve the lines end on; the process view drops pilot valves and air lines', () => {
    const { doc, valve, pilot, tank, l4 } = plant()
    const air = layerSets(doc.drawing, 'air')
    expect(air.components.has(valve.id)).toBe(true)
    expect(air.components.has(tank.id)).toBe(false)
    expect(air.lines.has(l4)).toBe(true)
    const proc = layerSets(doc.drawing, 'process')
    expect(proc.components.has(pilot.id)).toBe(false)
    expect(proc.components.has(valve.id)).toBe(true)
    expect(proc.lines.has(l4)).toBe(false)
  })

  it('electrical wiring follows the pilot valves, sensor wiring stays with the process', () => {
    const { doc, pilot, tank } = plant()
    const s1 = addComponent(doc, 'instr.pt', 40, 20)
    const w1 = connectPorts(doc.drawing, { componentId: s1.id, portId: 'process' }, { componentId: tank.id, portId: 'top' }, 'signal')!
    const m1 = connectPorts(doc.drawing, { componentId: pilot.id, portId: 'b' }, { componentId: s1.id, portId: 'left' }, 'signal')!
    const m = layerMap(doc.drawing)
    expect(m.airLines.has(w1)).toBe(false)
    expect(m.airLines.has(m1)).toBe(true)
  })

  it('the export has an overview, then the fluid system and the actuation, each with its own bill of materials', () => {
    const { doc } = plant()
    const items = planSections(doc)
    expect(items.map((i) => i.spec.view)).toEqual(['all', 'process', 'air'])
    const rows = items.map((i) => i.plan.bomPages)
    expect(rows.every((r) => r > 0)).toBe(true)
    const pages = renderSections(doc, items)
    expect(pages.length).toBe(items.reduce((s, i) => s + i.plan.totalPages, 0))
    // the level a section is not about is faded, the numbering runs through the whole document
    const processFirst = pages[items[0].plan.totalPages]
    expect(processFirst).toContain('opacity="0.2"')
    expect(pages[0]).not.toContain('opacity="0.2"')
    expect(pages[pages.length - 1]).toContain(`${pages.length}/${pages.length}`)
    // the BOM of the fluid section has no pilot valve; the air section has no tank
    const p = withBom(doc, 'process'), a = withBom(doc, 'air')
    expect(p).not.toContain('pilot'); expect(a).not.toContain('Tank')
  })

  it('a drawing without actuation exports only the overview', () => {
    const doc = createEmptyDocument()
    addComponent(doc, 'vessel.tank', 40, 60)
    expect(planSections(doc).map((i) => i.spec.view)).toEqual(['all'])
    doc.export.sections = { all: false, process: false, air: false }
    expect(planSections(doc).map((i) => i.spec.view)).toEqual(['all'])
  })
})

function withBom(doc: ReturnType<typeof plant>['doc'], view: 'process' | 'air'): string {
  return bomRows(filterDrawing(doc.drawing, view), 'en').map((r) => r.type).join('|').toLowerCase()
}
