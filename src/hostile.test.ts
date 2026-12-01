import { describe, expect, it } from 'vitest'
import {
  ALL_SYMBOLS, FLUID_IDS, addComponent, branchFromLine, canConnect, checkIntegrity, componentPorts, connectPorts, createEmptyDocument, deleteItems,
  filterDrawing, freePorts, layerMap, layerSets, mediumAccepts, parseDocument, planSections, portAccepts, portMedium, readDocument, reconnectLine,
  renderSections, replaceComponents, runChecks, viewSets, LAYERS_OPEN, type FluidDocument, type FluidId, type PortRef,
} from './core'

function rng(seed: number) {
  let s = seed >>> 0
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32 }
}
const pick = <T,>(r: () => number, xs: readonly T[]): T => xs[Math.floor(r() * xs.length)]

/** A hostile plant: every symbol, random place and orientation, random connections with random toolbar fluids. */
function hostileDoc(seed: number, n: number, spread = 300): FluidDocument {
  const r = rng(seed)
  const doc = createEmptyDocument()
  // always include the actuation parts, plus random everything else
  const ids = ['valve.ball.pneu', 'valve.ball.pneu2', 'valve.pilot52', 'valve.pilot52.double', 'valve.regulator', 'valve.regulator.spring', 'vessel.copv', 'vessel.tank']
  for (let i = 0; i < n; i++) {
    const id = i < ids.length ? ids[i] : pick(r, ALL_SYMBOLS).id
    const c = addComponent(doc, id, Math.round((r() - 0.5) * spread / 5) * 5, Math.round((r() - 0.5) * spread / 5) * 5)
    c.rotation = pick(r, [0, 90, 180, 270] as const)
    c.mirror = r() < 0.4
  }
  const comps = doc.drawing.components
  for (let k = 0; k < n * 3; k++) {
    const a = pick(r, comps), b = pick(r, comps)
    const pa = freePorts(doc.drawing, a), pb = freePorts(doc.drawing, b)
    if (!pa.length || !pb.length) continue
    connectPorts(doc.drawing, { componentId: a.id, portId: pick(r, pa).id }, { componentId: b.id, portId: pick(r, pb).id }, pick(r, FLUID_IDS), r() < 0.5 ? '1/4" OD' : undefined,
      { processFluid: pick(r, ['oxidizer', 'fuel', 'pressurant', 'vent'] as const), airSize: 'Ø6 mm' })
  }
  return doc
}

const symOf = (doc: FluidDocument, id: string) => doc.drawing.components.find((c) => c.id === id)!.symbol

/** Every line must be of a kind that suits both its ends, and no air connection may touch a process one. */
function expectKindsConsistent(doc: FluidDocument, label: string) {
  for (const l of doc.drawing.lines) {
    for (const r of [l.from, l.to]) {
      expect(mediumAccepts(portMedium(symOf(doc, r.componentId), r.portId), l.fluid), `${label}: ${l.fluid} on ${symOf(doc, r.componentId)}.${r.portId}`).toBe(true)
    }
    expect(canConnect(doc.drawing, l.from, l.to), `${label}: air joined to process`).toBe(true)
  }
}

describe('hostile: line kinds', () => {
  for (const seed of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) {
    it(`seed ${seed}: whatever the toolbar says, kinds stay consistent`, () => {
      const doc = hostileDoc(seed, 40)
      expect(checkIntegrity(doc)).toEqual([])
      expectKindsConsistent(doc, `seed ${seed}`)
      // no port is used by two lines
      const used = new Set<string>()
      for (const l of doc.drawing.lines) for (const r of [l.from, l.to]) { const k = `${r.componentId}:${r.portId}`; expect(used.has(k)).toBe(false); used.add(k) }
    })
  }

  it('random reconnect, branch, replace and delete never break the kinds or the integrity', () => {
    for (const seed of [21, 22, 23, 24, 25, 26]) {
      const doc = hostileDoc(seed, 30)
      const r = rng(seed * 7)
      const symbols = ALL_SYMBOLS.map((s) => s.id)
      for (let i = 0; i < 80; i++) {
        const d = doc.drawing
        const op = Math.floor(r() * 4)
        if (op === 0 && d.lines.length) {
          const l = pick(r, d.lines)
          const c = pick(r, d.components)
          const free = freePorts(d, c)
          if (free.length) reconnectLine(d, l.id, r() < 0.5 ? 'from' : 'to', { componentId: c.id, portId: pick(r, free).id })
        } else if (op === 1 && d.lines.length) {
          const l = pick(r, d.lines)
          const c = pick(r, d.components)
          const free = freePorts(d, c)
          if (free.length) branchFromLine(doc, l.id, { x: c.x, y: c.y }, { componentId: c.id, portId: pick(r, free).id })
        } else if (op === 2 && d.components.length) {
          replaceComponents(doc, new Set([pick(r, d.components).id]), pick(r, symbols))
        } else if (op === 3 && d.components.length > 5) {
          deleteItems(d, new Set([pick(r, d.components).id]))
        }
        expect(checkIntegrity(doc), `seed ${seed} step ${i} op ${op}`).toEqual([])
      }
      expectKindsConsistent(doc, `seed ${seed}`)
      expect(() => parseDocument(JSON.parse(JSON.stringify(doc)))).not.toThrow()
    }
  })

  it('an air port refuses every process fluid, a process port refuses control air, a neutral port takes anything', () => {
    for (const f of FLUID_IDS) {
      expect(mediumAccepts('air', f)).toBe(f === 'pneumatic' || f === 'pressurant' || f === 'signal')
      expect(mediumAccepts('process', f)).toBe(f !== 'pneumatic')
      expect(mediumAccepts(undefined, f)).toBe(true)
    }
  })

  it('every air port in the library belongs to an air-capable symbol and every symbol with air ports connects both ways', () => {
    for (const def of ALL_SYMBOLS) {
      const doc = createEmptyDocument()
      const a = addComponent(doc, def.id, 0, 0)
      const b = addComponent(doc, 'fitting.junction', 40, 0)
      for (const p of def.ports) {
        const id = connectPorts(doc.drawing, { componentId: a.id, portId: p.id }, { componentId: b.id, portId: 'w' }, 'oxidizer', undefined, { processFluid: 'oxidizer' })
        expect(id, `${def.id}.${p.id}`).toBeDefined()
        const l = doc.drawing.lines.find((x) => x.id === id)!
        expect(portAccepts(doc.drawing, { componentId: a.id, portId: p.id }, l.fluid)).toBe(true)
        expect(l.fluid === 'pneumatic').toBe(p.medium === 'air')
        deleteItems(doc.drawing, new Set([l.id]))
      }
    }
  })

  it('port refs to missing components or ports do not throw', () => {
    const doc = createEmptyDocument()
    const a = addComponent(doc, 'valve.ball.pneu', 0, 0)
    const ghost: PortRef = { componentId: 'nope', portId: 'x' }
    expect(() => canConnect(doc.drawing, ghost, { componentId: a.id, portId: 'air' })).not.toThrow()
    expect(() => portAccepts(doc.drawing, ghost, 'pneumatic')).not.toThrow()
    expect(connectPorts(doc.drawing, ghost, { componentId: a.id, portId: 'air' }, 'oxidizer')).toBeUndefined()
  })
})

describe('hostile: levels', () => {
  for (const seed of [31, 32, 33, 34, 35, 36, 37, 38]) {
    it(`seed ${seed}: the two levels split the lines, nothing dangles`, () => {
      const doc = hostileDoc(seed, 35)
      const d = doc.drawing
      const m = layerMap(d)
      const proc = layerSets(d, 'process'), air = layerSets(d, 'air'), all = layerSets(d, 'all')
      // every line is in exactly one level
      for (const l of d.lines) expect(proc.lines.has(l.id) !== air.lines.has(l.id)).toBe(true)
      expect(proc.lines.size + air.lines.size).toBe(d.lines.length)
      expect(all.components.size).toBe(d.components.length)
      // the ends of a level's lines are in its view
      for (const [s, name] of [[proc, 'process'], [air, 'air']] as const) {
        for (const l of d.lines.filter((x) => s.lines.has(x.id))) { expect(s.components.has(l.from.componentId), name).toBe(true); expect(s.components.has(l.to.componentId), name).toBe(true) }
      }
      // pilot valves are never in the process view; everything is somewhere
      for (const c of d.components) {
        if (c.symbol.startsWith('valve.pilot')) expect(proc.components.has(c.id)).toBe(false)
        expect(proc.components.has(c.id) || air.components.has(c.id)).toBe(true)
      }
      for (const v of ['process', 'air'] as const) {
        const f = filterDrawing(d, v)
        const ids = new Set(f.components.map((c) => c.id))
        for (const l of f.lines) { expect(ids.has(l.from.componentId)).toBe(true); expect(ids.has(l.to.componentId)).toBe(true) }
        expect(f.annotations).toBe(d.annotations)
      }
      expect(m.airLines.size).toBe(air.lines.size)
    })
  }

  it('hiding or locking levels leaves the right things editable', () => {
    const doc = hostileDoc(40, 30)
    const d = doc.drawing
    const both = viewSets(d, LAYERS_OPEN)
    expect(both.editable.components.size).toBe(d.components.length)
    const none = viewSets(d, { process: { visible: false, locked: false }, air: { visible: false, locked: false } })
    expect(none.visible.components.size + none.visible.lines.size).toBe(0)
    const locked = viewSets(d, { process: { visible: true, locked: true }, air: { visible: true, locked: true } })
    expect(locked.visible.components.size).toBe(d.components.length)
    expect(locked.editable.components.size + locked.editable.lines.size).toBe(0)
    const onlyAir = viewSets(d, { process: { visible: false, locked: false }, air: { visible: true, locked: false } })
    for (const l of d.lines) expect(onlyAir.editable.lines.has(l.id)).toBe(layerMap(d).airLines.has(l.id))
  })

  it('an empty drawing and a drawing of one lonely pilot valve survive every operation', () => {
    const empty = createEmptyDocument()
    expect(layerMap(empty.drawing).airLines.size).toBe(0)
    expect(planSections(empty).map((i) => i.spec.view)).toEqual(['all'])
    expect(renderSections(empty).length).toBeGreaterThan(0)
    const one = createEmptyDocument()
    addComponent(one, 'valve.pilot52', 0, 0)
    expect(planSections(one).map((i) => i.spec.view)).toEqual(['all', 'process', 'air'])
    for (const svg of renderSections(one)) expect(svg.startsWith('<svg')).toBe(true)
  })
})

describe('hostile: export sections', () => {
  const combos = [
    { all: true, process: true, air: true }, { all: false, process: true, air: true }, { all: true, process: false, air: true },
    { all: true, process: true, air: false }, { all: false, process: false, air: true }, { all: false, process: false, air: false },
  ]
  for (const seed of [51, 52, 53]) {
    it(`seed ${seed}: every combination, format and size renders well-formed, numbered sheets`, () => {
      const doc = hostileDoc(seed, 25 + seed % 5 * 10)
      doc.phases = [{ id: 'p1', name: { it: 'A & <B>', en: 'A & <B>' } }]
      for (const c of doc.drawing.components) if (c.id.length % 2) c.states = { p1: 'closed' }
      for (const sections of combos) for (const format of ['A4', 'A3', 'A2'] as const) for (const size of ['small', 'medium', 'large'] as const) {
        doc.export = { ...doc.export, sections, format, size, lang: seed % 2 ? 'it' : 'en' }
        const items = planSections(doc)
        expect(items.length).toBeGreaterThan(0)
        const pages = renderSections(doc, items)
        const total = items.reduce((s, i) => s + i.plan.totalPages, 0)
        expect(pages.length).toBe(total)
        expect(items.every((i) => i.plan.numbering?.total === total)).toBe(true)
        for (const p of pages) {
          expect(p.startsWith('<svg') && p.endsWith('</svg>')).toBe(true)
          expect(/&(?!(amp|lt|gt|quot|apos|#\d+|#x[0-9a-f]+);)/i.test(p)).toBe(false)
          expect(p).not.toMatch(/NaN|undefined|Infinity/)
        }
      }
    })
  }

  it('with legend, bill of materials and phases switched off every section still renders', () => {
    const doc = hostileDoc(60, 20)
    doc.export = { ...doc.export, legend: false, bom: false, states: false }
    for (const svg of renderSections(doc)) expect(svg).not.toMatch(/NaN|undefined/)
  })
})

describe('hostile: files', () => {
  it('a file from before the levels (no sections, or the old levels key) opens with every section on', () => {
    const doc = createEmptyDocument()
    const raw = JSON.parse(JSON.stringify(doc))
    delete raw.export.sections
    expect(readDocument(raw).export.sections).toEqual({ all: true, process: true, air: true })
    raw.export.levels = 'air'
    expect(readDocument(raw).export.sections).toEqual({ all: true, process: true, air: true })
    raw.export.sections = { air: false }
    expect(readDocument(raw).export.sections).toEqual({ all: true, process: true, air: false })
  })

  it('a file with a pneumatic line on a process port still opens, and the checks report it', () => {
    const doc = createEmptyDocument()
    const ball = addComponent(doc, 'valve.ball.pneu', 0, 0)
    const tank = addComponent(doc, 'vessel.tank', -40, 0)
    const id = connectPorts(doc.drawing, { componentId: tank.id, portId: 'right' }, { componentId: ball.id, portId: 'a' }, 'oxidizer')!
    doc.drawing.lines.find((l) => l.id === id)!.fluid = 'pneumatic' // edited by hand
    const back = parseDocument(JSON.parse(JSON.stringify(doc)))
    expect(runChecks(back).some((i) => i.code === 'air-fluid')).toBe(true)
  })

  it('checks never throw on hostile plants and keep ids unique', () => {
    for (const seed of [71, 72, 73, 74, 75]) {
      const doc = hostileDoc(seed, 40)
      const ids = runChecks(doc, { hints: true }).map((i) => i.id)
      expect(new Set(ids).size).toBe(ids.length)
    }
  })

  it('no line is ever left on a missing component after deleting the air parts', () => {
    const doc = hostileDoc(80, 40)
    const air = layerMap(doc.drawing).airComponents
    deleteItems(doc.drawing, air)
    expect(checkIntegrity(doc)).toEqual([])
    expect(componentPorts(doc.drawing.components[0] ?? addComponent(doc, 'valve.ball', 0, 0)).length).toBeGreaterThan(0)
  })

  it('a FluidId list is complete', () => {
    const f: FluidId[] = [...FLUID_IDS]
    expect(f).toContain('pneumatic')
  })
})

describe('hostile: copy, paste, phases and the toolbar', () => {
  it('copying and pasting parts with air lines keeps the kinds and the integrity', async () => {
    const { copyItems, pasteItems } = await import('./core')
    for (const seed of [91, 92, 93, 94]) {
      const doc = hostileDoc(seed, 30)
      const d = doc.drawing
      const clip = copyItems(d, new Set(d.components.map((c) => c.id)))
      pasteItems(doc, clip, 20, 20)
      pasteItems(doc, clip, 40, 40)
      expect(checkIntegrity(doc), `seed ${seed}`).toEqual([])
      expectKindsConsistent(doc, `seed ${seed}`)
      expect(new Set(doc.drawing.components.map((c) => c.tag)).size).toBe(doc.drawing.components.length)
    }
  })

  it('the phases document renders with actuation in the drawing', async () => {
    const { renderPhasePages } = await import('./core')
    const doc = hostileDoc(95, 30)
    doc.phases = [{ id: 'a', name: { it: 'Riempimento', en: 'Fill' } }, { id: 'b', name: { it: 'Fuoco', en: 'Burn' } }]
    for (const c of doc.drawing.components) if (c.id.charCodeAt(1) % 2) c.states = { a: 'open', b: 'closed' }
    for (const svg of renderPhasePages(doc)) expect(svg).not.toMatch(/NaN|undefined/)
  })

  it('the pen follows what can be edited and keeps the last process fluid', async () => {
    const { useStore } = await import('./state/store')
    const st = useStore.getState
    st().setDraw({ fluid: 'fuel' })
    expect(st().draw.processFluid).toBe('fuel')
    st().setDraw({ fluid: 'pneumatic' })
    expect(st().draw.processFluid).toBe('fuel') // control air is not a process fluid
    st().setLayer('process', { locked: true }) // only air can be edited
    expect(st().draw.fluid).toBe('pneumatic')
    st().setLayer('process', { locked: false })
    st().setLayer('air', { visible: false }) // only process can be edited: leaves control air for the last process fluid
    expect(st().draw.fluid).toBe('fuel')
    st().setLayer('air', { visible: true })
    st().setLayer('process', { visible: false })
    expect(st().draw.fluid).toBe('pneumatic')
    st().setLayer('process', { visible: true })
    st().setLayer('process', { locked: true }); st().setLayer('air', { locked: true }) // nothing editable: the pen stays
    const f = st().draw.fluid
    st().setLayer('air', { locked: false }); st().setLayer('process', { locked: false })
    expect(st().draw.fluid === f || st().draw.fluid === 'pneumatic' || st().draw.fluid === 'fuel').toBe(true)
  })
})
