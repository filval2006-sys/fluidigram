import type { L10n } from '../types'
import type { ActuatorId, OptionDef, PortDef, Prim, SymbolCategory, SymbolDef } from './types'

export const CATEGORY_NAMES: Record<SymbolCategory, { it: string; en: string }> = {
  valves: { it: 'Valvole', en: 'Valves' },
  vessels: { it: 'Serbatoi', en: 'Vessels' },
  instruments: { it: 'Strumenti', en: 'Instruments' },
  fittings: { it: 'Raccordi e protezioni', en: 'Fittings & protection' },
  engine: { it: 'Motore', en: 'Engine' },
}

const bowtie: Prim = { k: 'path', d: 'M1,2 L1,8 L5,5 Z M9,2 L9,8 L5,5 Z', fill: 'paper' }
const through: Prim = { k: 'path', d: 'M0,5 H10' }
const W = { id: 'a', x: 0, y: 5, dir: 'W' as const }
const E = { id: 'b', x: 10, y: 5, dir: 'E' as const }

/** Two-port symbol (W/E) on a 10×10 box. */
function inline(
  id: string, it: string, en: string, tagPrefix: string, prims: Prim[],
  extra: Partial<SymbolDef> = {}, category: SymbolCategory = 'valves',
): SymbolDef {
  return { id, name: { it, en }, category, w: 10, h: 10, tagPrefix, legend: true, ports: [W, E], prims, ...extra }
}

/** Inner pictogram of the instruments (10×10 box, circle of radius 5 at the center). */
const dial = (letter: string): Prim[] => [
  { k: 'path', d: 'M2,7.4 A3.8,3.8 0 1 1 8,7.4' },
  { k: 'path', d: 'M5,5.4 L6.9,3.1' },
  { k: 'circle', cx: 5, cy: 5.4, r: 0.55, fill: 'ink' },
  { k: 'text', x: 5, y: 7.9, s: letter, size: 1.9 },
]
/** Instrument code written in the symbol (the same in library, legend and drawing). */
const code = (letters: string, size = 3.4): Prim[] => [{ k: 'text', x: 5, y: 5, s: letters, size }]

const GLYPHS: Record<string, Prim[]> = {
  // only analog instruments have the drawing: dial with needle
  'instr.pi': dial('P'),
  'instr.ti': dial('T'),
  // the others carry the code
  'instr.pt': code('PT'),
  'instr.pdt': [...code('PDT', 2.8), { k: 'text', x: 2.2, y: 8, s: '+', size: 2 }, { k: 'text', x: 7.8, y: 8, s: '–', size: 2 }],
  'instr.tt': code('TC'),
  'instr.ft': code('FT'),
  'instr.ps': code('PS'),
  'instr.wt': code('LC'),
  'instr.lt': code('LT'),
}

const PORTS_ALL: PortDef[] = [
  { id: 'process', x: 5, y: 10, dir: 'S' }, { id: 'top', x: 5, y: 0, dir: 'N' },
  { id: 'left', x: 0, y: 5, dir: 'W' }, { id: 'right', x: 10, y: 5, dir: 'E' },
]

const choice = (id: string, it: string, en = it) => ({ id, label: { it, en } })
/** Output signal and full scale: needed in the bill of materials to order the right sensor. */
const SIGNAL_OPTIONS: OptionDef[] = [
  { key: 'signal', label: { it: 'Segnale di uscita', en: 'Output signal' }, default: 'na', choices: [
    choice('na', 'Non specificato', 'Not specified'), choice('0-5V', '0–5 V'), choice('0.5-4.5V', '0,5–4,5 V (ratiometrico)', '0.5–4.5 V (ratiometric)'),
    choice('0-10V', '0–10 V'), choice('4-20mA', '4–20 mA'), choice('digital', 'Digitale', 'Digital'),
  ] },
  { key: 'range', label: { it: 'Fondo scala', en: 'Full scale' }, default: 'na', choices: [
    choice('na', 'Non specificato', 'Not specified'),
    ...[10, 25, 50, 70, 100, 150, 200, 250, 350, 500, 700].map((b) => choice(`${b}bar`, `${b} bar`)),
  ] },
]

/** Instrument: circle with a pictogram that makes it recognizable; the tag sits outside. Connectable from every side. */
function bubble(id: string, it: string, en: string, tagPrefix: string, keywords: string[] = [], extra: Partial<SymbolDef> = {}): SymbolDef {
  return {
    id, name: { it, en }, category: 'instruments', w: 10, h: 10, tagPrefix, legend: true, keywords,
    // 'process' (below) keeps the name of existing files
    ports: PORTS_ALL,
    prims: [{ k: 'circle', cx: 5, cy: 5, r: 5, fill: 'paper' }, ...(GLYPHS[id] ?? [])],
    // the drawing is symmetric: when rotated the pictogram must not turn, and the text stays upright
    fixedBody: true,
    ...extra,
  }
}

/** Servo actuator: circle above the valve body (a pure solenoid valve has the box instead). */
const actuatorCircle = (label: string): Prim[] => [
  { k: 'path', d: 'M5,5 V-0.6' },
  { k: 'circle', cx: 5, cy: -3.2, r: 2.6, fill: 'paper' },
  { k: 'text', x: 5, y: -3.2, s: label, size: 2.2 },
]

const actuatorBox = (label: string): Prim[] => [
  { k: 'path', d: 'M5,5 V-1' },
  { k: 'rect', x: 2, y: -5, w: 6, h: 4, fill: 'paper' },
  { k: 'text', x: 5, y: -3, s: label, size: label.length > 1 ? 2.4 : 2.8 },
]

export interface ActuatorDef { id: ActuatorId; name: L10n; prims: Prim[]; top: number }

/** Actuators drawn above the valve body (the valve is 10×10, the body reaches y=2). */
export const ACTUATORS: readonly ActuatorDef[] = [
  { id: 'none', name: { it: 'Nessuno', en: 'None' }, prims: [], top: 0 },
  { id: 'manual', name: { it: 'Manuale (maniglia)', en: 'Manual (handle)' }, prims: [{ k: 'path', d: 'M5,5 V0.5 M2.5,0.5 H7.5' }], top: 0 },
  { id: 'solenoid', name: { it: 'Elettrico (solenoide)', en: 'Solenoid' }, prims: actuatorBox('EV'), top: -5 },
  { id: 'servo', name: { it: 'Servo (cerchio)', en: 'Servo (circle)' }, prims: actuatorCircle('SV'), top: -6 },
  { id: 'pneumatic', name: { it: 'Pneumatico (membrana)', en: 'Pneumatic (diaphragm)' }, prims: [{ k: 'path', d: 'M5,5 V0' }, { k: 'path', d: 'M1.5,0 A3.5,3.5 0 0 1 8.5,0 Z', fill: 'paper' }], top: -4 },
  { id: 'motor', name: { it: 'Motorizzato', en: 'Motorized' }, prims: [{ k: 'path', d: 'M5,5 V-1' }, { k: 'circle', cx: 5, cy: -4, r: 3, fill: 'paper' }, { k: 'text', x: 5, y: -4, s: 'M', size: 2.8 }], top: -7 },
]
const ACT = new Map(ACTUATORS.map((a) => [a.id, a]))

export interface ResolvedSymbol {
  prims: Prim[]
  extent: { x: number; y: number; w: number; h: number }
  avoidSides: SymbolDef['avoidSides']
  actuator: ActuatorId | null
}

const isActuatorId = (v: string | undefined): v is ActuatorId => !!v && ACT.has(v as ActuatorId)

/** Symbol + component options (actuator, rest state) → actual drawing. */
export function resolveSymbol(def: SymbolDef, props: Record<string, string> = {}): ResolvedSymbol {
  const base = def.extent ?? { x: 0, y: 0, w: def.w, h: def.h }
  if (def.variantPrims) return { prims: [...def.prims, ...def.variantPrims(props)], extent: base, avoidSides: def.avoidSides, actuator: null }
  if (!def.actuatable) return { prims: def.prims, extent: base, avoidSides: def.avoidSides, actuator: null }
  const chosen = props.actuator
  const actuator: ActuatorId = isActuatorId(chosen) ? chosen : def.actuatable.defaultActuator
  const a = ACT.get(actuator)!
  const prims = [...def.prims, ...a.prims]
  if (props.normal && actuator !== 'none') prims.push({ k: 'text', x: 9, y: a.top + 1.4, s: props.normal, size: 2, anchor: 'start' })
  const top = Math.min(base.y, a.top)
  return {
    prims,
    extent: { x: base.x, y: top, w: base.w + (props.normal ? 3 : 0), h: base.y + base.h - top },
    avoidSides: actuator === 'none' ? def.avoidSides : [...(def.avoidSides ?? []), 'N'],
    actuator,
  }
}

/** Pneumatic piston actuator above a 10×10 ball valve body: chambers split by a piston, ports on the air side. */
const pistonActuator = (spring: boolean): Prim[] => [
  { k: 'circle', cx: 5, cy: 5, r: 1.2, fill: 'ink' },
  { k: 'rect', x: 1, y: -11, w: 8, h: 10, fill: 'paper' },
  { k: 'path', d: 'M5,5 V-6 M2,-6 H8' },
  ...(spring ? [{ k: 'path', d: 'M5,-6 V-7 L3.2,-7.7 L6.8,-8.7 L3.2,-9.7 L5,-10.4 V-11' } as Prim] : []),
]

const PW: PortDef = { ...W, medium: 'process' }
const PE: PortDef = { ...E, medium: 'process' }
const PNEU_BALL_SINGLE: PortDef[] = [PW, PE, { id: 'air', x: 0, y: -5, dir: 'W', medium: 'air' }]
const PNEU_BALL_DOUBLE: PortDef[] = [PW, PE, { id: 'air-a', x: 0, y: -5, dir: 'W', medium: 'air' }, { id: 'air-b', x: 10, y: -10, dir: 'E', medium: 'air' }]

/** Electro-pneumatic pilot valve 5/2: two squares (energized: straight arrows; rest: crossed), solenoid on the left, spring or 2nd solenoid on the right. */
function pilot52Prims(double: boolean): Prim[] {
  const out: Prim[] = [
    // solenoid actuator (left)
    { k: 'path', d: 'M-1.5,5 H0' },
    { k: 'rect', x: -6, y: 2.5, w: 4.5, h: 5, fill: 'paper' },
    { k: 'path', d: 'M-6,7.5 L-1.5,2.5' },
  ]
  if (double) {
    out.push({ k: 'path', d: 'M20,5 H21.5' }, { k: 'rect', x: 21.5, y: 2.5, w: 4.5, h: 5, fill: 'paper' }, { k: 'path', d: 'M21.5,7.5 L26,2.5' })
  } else {
    out.push({ k: 'path', d: 'M20,5 H21 L22,2.8 L24,7.2 L26,2.8 L27,5 H28' })
  }
  return out
}

/** 5/2 pilot valve: ports A, B (to the actuator), P (supply), R, S (exhausts); single solenoid + spring or double solenoid. */
function pilot52(id: string, name: L10n, double: boolean): SymbolDef {
  return {
    id, name, category: 'valves', w: 20, h: 10, tagPrefix: 'EV', legend: true,
    extent: { x: -6, y: 0, w: double ? 32 : 34, h: 10 }, avoidSides: ['W', 'E'],
    keywords: ['5/2', 'pilota', 'pilot', 'distributore', 'aria', 'pneumatica', 'solenoide', 'elettrovalvola', double ? 'bistabile' : 'monostabile', 'ev', 'directional'],
    ports: [
      { id: 'a', x: 5, y: 0, dir: 'N', medium: 'air' }, { id: 'b', x: 15, y: 0, dir: 'N', medium: 'air', optional: true }, // B stays free on a single-acting actuator
      { id: 'r', x: 5, y: 10, dir: 'S', medium: 'air', optional: true }, { id: 'p', x: 10, y: 10, dir: 'S', medium: 'air' }, { id: 's', x: 15, y: 10, dir: 'S', medium: 'air', optional: true },
    ],
    prims: [
      { k: 'rect', x: 0, y: 0, w: 10, h: 10, fill: 'paper' }, { k: 'rect', x: 10, y: 0, w: 10, h: 10, fill: 'paper' },
      { k: 'path', d: 'M3,9 V1.6 M1.9,3.1 L3,1.6 L4.1,3.1 M7,1 V8.4 M5.9,6.9 L7,8.4 L8.1,6.9' },
      { k: 'path', d: 'M12.5,9 L17.5,1.6 M16.1,2.4 L17.5,1.6 L17.6,3.3 M12.5,1 L17.5,8.4 M16.1,7.6 L17.5,8.4 L17.6,6.7' },
      ...pilot52Prims(double),
    ],
  }
}

/** Quick disconnect: female half on the left, male on the right; with optional self-sealing check valves. */
function qdPrims(p: Record<string, string>): Prim[] {
  const g = p.state === 'disconnected' ? 1.5 : 0
  const seal = p.seal ?? 'both'
  const f = (x: number) => x - g
  const m = (x: number) => x + g
  const out: Prim[] = [
    { k: 'path', d: `M0,5 H${f(2)} M${f(4.6)},2 H${f(2)} V8 H${f(4.6)}` },
    { k: 'path', d: `M${m(8)},5 H10 M${m(5.4)},3.2 H${m(8)} V6.8 H${m(5.4)}` },
  ]
  if (seal !== 'none') out.push({ k: 'path', d: `M${f(2.7)},3.7 V6.3 L${f(4.1)},5 Z`, fill: 'paper' })
  if (seal === 'both') out.push({ k: 'path', d: `M${m(7.3)},3.9 V6.1 L${m(5.9)},5 Z`, fill: 'paper' })
  return out
}

/** Labels of options other than the default value, e.g. "disconnected, no valves". */
export function optionSuffix(def: SymbolDef, props: Record<string, string>, lang: 'it' | 'en'): string {
  const parts: string[] = []
  for (const o of def.options ?? []) {
    const v = props[o.key]
    if (!v || v === o.default) continue
    const c = o.choices.find((x) => x.id === v)
    if (c) parts.push(c.label[lang].replace(/\s*\(.*\)$/, '').toLowerCase())
  }
  return parts.join(', ')
}

/** Vessel outlines: r=5 corners with flat segments, so connections (5 mm grid) fall exactly on the edge. */
const ROUND_V = 'M0,5 A5,5 0 0 1 5,0 H15 A5,5 0 0 1 20,5 V35 A5,5 0 0 1 15,40 H5 A5,5 0 0 1 0,35 Z'
const ROUND_H = 'M0,5 A5,5 0 0 1 5,0 H35 A5,5 0 0 1 40,5 V15 A5,5 0 0 1 35,20 H5 A5,5 0 0 1 0,15 Z'

const SYMBOLS: SymbolDef[] = [
  inline('valve.ball', 'Valvola a sfera', 'Ball valve', 'BV',
    [through, bowtie, { k: 'circle', cx: 5, cy: 5, r: 1.2, fill: 'ink' }], { actuatable: { defaultActuator: 'none' }, keywords: ['intercettazione', 'shutoff', 'manuale'] }),
  inline('valve.ball3', 'Valvola a sfera 3 vie', '3-way ball valve', 'BV',
    [through, { k: 'path', d: 'M5,5 V10' }, { k: 'path', d: 'M1,2 L1,8 L5,5 Z M9,2 L9,8 L5,5 Z M3.5,9.5 L6.5,9.5 L5,5 Z', fill: 'paper' }, { k: 'circle', cx: 5, cy: 5, r: 1.2, fill: 'ink' }],
    { ports: [W, E, { id: 'c', x: 5, y: 10, dir: 'S' }], actuatable: { defaultActuator: 'none' }, keywords: ['tre vie', 'deviatrice', 'three-way', 'diverter'] }),
  inline('valve.globe', 'Valvola a globo', 'Globe valve', 'GV',
    [through, bowtie, { k: 'circle', cx: 5, cy: 5, r: 2.4, fill: 'paper' }], { actuatable: { defaultActuator: 'manual' }, keywords: ['otturatore', 'regolazione'] }),
  inline('valve.gate', 'Valvola a saracinesca', 'Gate valve', 'GT',
    [through, bowtie], { actuatable: { defaultActuator: 'manual' }, keywords: ['saracinesca', 'gate'] }),
  inline('valve.butterfly', 'Valvola a farfalla', 'Butterfly valve', 'BF',
    [through, { k: 'circle', cx: 5, cy: 5, r: 3.5, fill: 'paper' }, { k: 'path', d: 'M5,1.5 V8.5' }], { actuatable: { defaultActuator: 'manual' }, keywords: ['farfalla', 'butterfly'] }),
  inline('valve.proportional', 'Valvola proporzionale', 'Proportional valve', 'PV',
    [through, bowtie, { k: 'path', d: 'M1.5,9.5 L8.5,0.8 M6.6,1 L8.5,0.8 L8.7,2.9' }], { actuatable: { defaultActuator: 'solenoid' }, keywords: ['regolabile', 'modulante', 'servo'] }),
  inline('valve.pyro', 'Valvola pirotecnica', 'Pyro valve', 'PYV',
    [through, bowtie, { k: 'path', d: 'M5,5 V-0.5' }, { k: 'circle', cx: 5, cy: -3, r: 2.6, fill: 'ink' }, { k: 'path', d: 'M5,-6.2 V-7.2 M1.6,-3 H0.6 M8.4,-3 H9.4 M2.6,-5.4 L1.9,-6.1 M7.4,-5.4 L8.1,-6.1' }],
    { extent: { x: 0, y: -8, w: 10, h: 18 }, avoidSides: ['N'], keywords: ['esplosiva', 'squib', 'one-shot', 'monouso'] }),
  inline('valve.needle', 'Valvola a spillo', 'Needle valve', 'NV',
    [through, bowtie], { actuatable: { defaultActuator: 'manual' }, keywords: ['regolazione', 'throttle'] }),
  inline('valve.check', 'Valvola di non ritorno', 'Check valve', 'CV',
    [through, { k: 'path', d: 'M2.5,1.5 V8.5 L7.5,5 Z', fill: 'paper' }, { k: 'path', d: 'M7.5,1.5 V8.5' }],
    { ports: [{ id: 'in', x: 0, y: 5, dir: 'W' }, { id: 'out', x: 10, y: 5, dir: 'E' }], keywords: ['unidirezionale', 'one-way'] }),
  inline('valve.check.spring', 'Valvola di non ritorno a molla', 'Spring check valve', 'CV',
    [through, { k: 'path', d: 'M2.5,1.5 V8.5 L6.5,5 Z', fill: 'paper' }, { k: 'path', d: 'M6.5,5 L7.2,3.4 L8.2,6.6 L9.2,3.4 L10,5' }],
    { ports: [{ id: 'in', x: 0, y: 5, dir: 'W' }, { id: 'out', x: 10, y: 5, dir: 'E' }], keywords: ['molla', 'cracking pressure', 'unidirezionale'] }),
  inline('valve.solenoid2', 'Elettrovalvola 2/2 (EV)', '2/2 solenoid valve (EV)', 'EV',
    [through, bowtie, ...actuatorBox('EV')], { extent: { x: 0, y: -5, w: 10, h: 15 }, avoidSides: ['N'], keywords: ['solenoide', 'on/off', 'elettrovalvola', 'ev'] }),
  {
    id: 'valve.solenoid3', name: { it: 'Elettrovalvola 3/2 (EV)', en: '3/2 solenoid valve (EV)' }, category: 'valves', w: 10, h: 10, tagPrefix: 'EV', legend: true,
    extent: { x: 0, y: -5, w: 10, h: 15 }, avoidSides: ['N'], keywords: ['solenoide', 'tre vie', 'three-way', 'elettrovalvola', 'ev'],
    ports: [W, E, { id: 'c', x: 5, y: 10, dir: 'S' }],
    prims: [through, { k: 'path', d: 'M5,5 V10' }, { k: 'path', d: 'M1,2 L1,8 L5,5 Z M9,2 L9,8 L5,5 Z M3.5,9.5 L6.5,9.5 L5,5 Z', fill: 'paper' }, ...actuatorBox('EV')],
  },
  inline('valve.servo2', 'Servovalvola 2/2 (SV)', '2/2 servo valve (SV)', 'SV',
    [through, bowtie, ...actuatorCircle('SV')], { extent: { x: 0, y: -6, w: 10, h: 16 }, avoidSides: ['N'], keywords: ['servo', 'servovalvola', 'sv', 'modulante', 'proporzionale'] }),
  {
    id: 'valve.servo3', name: { it: 'Servovalvola 3/2 (SV)', en: '3/2 servo valve (SV)' }, category: 'valves', w: 10, h: 10, tagPrefix: 'SV', legend: true,
    extent: { x: 0, y: -6, w: 10, h: 16 }, avoidSides: ['N'], keywords: ['servo', 'servovalvola', 'sv', 'tre vie', 'three-way'],
    ports: [W, E, { id: 'c', x: 5, y: 10, dir: 'S' }],
    prims: [through, { k: 'path', d: 'M5,5 V10' }, { k: 'path', d: 'M1,2 L1,8 L5,5 Z M9,2 L9,8 L5,5 Z M3.5,9.5 L6.5,9.5 L5,5 Z', fill: 'paper' }, ...actuatorCircle('SV')],
  },
  {
    id: 'valve.ball.pneu', name: { it: 'Valvola a sfera pneumatica (ritorno a molla)', en: 'Pneumatic ball valve (spring return)' }, category: 'valves', w: 10, h: 10, tagPrefix: 'PBV', legend: true,
    extent: { x: 0, y: -11, w: 14, h: 21 }, avoidSides: ['N'], ports: PNEU_BALL_SINGLE,
    keywords: ['servovalvola', 'attuata', 'pneumatica', 'aria', 'pistone', 'molla', 'singolo effetto', 'actuated', 'air', 'piston', 'single acting', 'spring', 'ball'],
    prims: [through, bowtie, ...pistonActuator(true), { k: 'path', d: 'M0,-5 H1' }],
    variantPrims: (p) => (p.normal ? [{ k: 'text', x: 10.8, y: -4.6, s: p.normal, size: 2, anchor: 'start' }] : []),
  },
  {
    id: 'valve.ball.pneu2', name: { it: 'Valvola a sfera pneumatica (doppio effetto)', en: 'Pneumatic ball valve (double acting)' }, category: 'valves', w: 10, h: 10, tagPrefix: 'PBV', legend: true,
    extent: { x: 0, y: -11, w: 10, h: 21 }, avoidSides: ['N'], ports: PNEU_BALL_DOUBLE,
    keywords: ['servovalvola', 'attuata', 'pneumatica', 'aria', 'pistone', 'doppio effetto', 'actuated', 'air', 'piston', 'double acting', 'ball'],
    prims: [through, bowtie, ...pistonActuator(false), { k: 'path', d: 'M0,-5 H1 M9,-10 H10' }],
  },
  pilot52('valve.pilot52', { it: 'Elettrovalvola pilota 5/2 (solenoide + molla)', en: '5/2 pilot solenoid valve (solenoid + spring)' }, false),
  pilot52('valve.pilot52.double', { it: 'Elettrovalvola pilota 5/2 (doppio solenoide)', en: '5/2 pilot solenoid valve (double solenoid)' }, true),
  inline('valve.regulator', 'Regolatore di pressione (dome loaded)', 'Pressure regulator (dome loaded)', 'PRV',
    [through, bowtie, { k: 'path', d: 'M5,5 V0' }, { k: 'path', d: 'M1.5,0 A3.5,3.5 0 0 1 8.5,0 Z', fill: 'paper' }, { k: 'path', d: 'M5,-3.5 V-5' }],
    {
      extent: { x: 0, y: -5, w: 10, h: 15 }, avoidSides: ['N'], keywords: ['riduttore', 'riduzione', 'regulator', 'dome', 'pilotato', 'cupola', 'domo'],
      // the dome is loaded with gas: its connection is optional (a closed dome needs none)
      ports: [W, E, { id: 'dome', x: 5, y: -5, dir: 'N', medium: 'air', optional: true }],
    }),
  inline('valve.regulator.spring', 'Regolatore di pressione a molla', 'Spring-loaded pressure regulator', 'PRV',
    [through, bowtie, { k: 'path', d: 'M5,5 V-0.5 M5,-0.5 L3.2,-1.5 L6.8,-2.8 L3.2,-4.1 L6.8,-5.4 L5,-6.4 V-7.5' }, { k: 'path', d: 'M2.4,-0.5 L7.6,-7 M6.2,-6.9 L7.6,-7 L7.4,-5.7' }],
    { extent: { x: 0, y: -8, w: 10, h: 18 }, avoidSides: ['N'], keywords: ['riduttore', 'riduzione', 'regulator', 'molla', 'spring', 'registrabile', 'adjustable'] }),
  {
    id: 'valve.relief', name: { it: 'Valvola di sicurezza (PSV)', en: 'Relief valve (PSV)' }, category: 'valves', w: 10, h: 10, tagPrefix: 'PSV', legend: true,
    extent: { x: 0, y: -4, w: 10, h: 14 }, avoidSides: ['N'], keywords: ['sfogo', 'sovrapressione', 'safety', 'relief'],
    ports: [{ id: 'in', x: 5, y: 10, dir: 'S' }, { id: 'out', x: 10, y: 5, dir: 'E' }],
    prims: [
      { k: 'path', d: 'M5,10 V8 M5.5,5 H10' },
      { k: 'path', d: 'M3,8 L7,8 L5,4 Z', fill: 'paper' },
      { k: 'path', d: 'M5,4 V3 L3.5,2.2 L6.5,0.8 L3.5,-0.6 L6.5,-2 L5,-2.8 V-3.5' },
    ],
  },
  {
    id: 'vessel.tank', name: { it: 'Serbatoio / bombola', en: 'Tank / cylinder' }, category: 'vessels', w: 20, h: 40, tagPrefix: 'TK', legend: true,
    keywords: ['ossidante', 'bombola', 'vessel', 'bottle'],
    // three connections per side, top and bottom: several sensors or pipes on the same tank
    ports: [
      { id: 'top', x: 10, y: 0, dir: 'N' }, { id: 'bottom', x: 10, y: 40, dir: 'S' },
      { id: 'left', x: 0, y: 20, dir: 'W' }, { id: 'right', x: 20, y: 20, dir: 'E' },
      { id: 'left-up', x: 0, y: 10, dir: 'W' }, { id: 'left-down', x: 0, y: 30, dir: 'W' },
      { id: 'right-up', x: 20, y: 10, dir: 'E' }, { id: 'right-down', x: 20, y: 30, dir: 'E' },
      { id: 'top-left', x: 5, y: 0, dir: 'N' }, { id: 'top-right', x: 15, y: 0, dir: 'N' },
      { id: 'bottom-left', x: 5, y: 40, dir: 'S' }, { id: 'bottom-right', x: 15, y: 40, dir: 'S' },
    ],
    prims: [{ k: 'path', d: ROUND_V, fill: 'paper' }],
    labelInside: { x: 10, y: 20, size: 3.2 },
  },
  {
    id: 'vessel.copv', name: { it: 'Bombola composita (COPV)', en: 'Composite bottle (COPV)' }, category: 'vessels', w: 20, h: 40, tagPrefix: 'CB', legend: true,
    keywords: ['copv', 'carbonio', 'composite', 'pressurizzante'],
    ports: [
      { id: 'top', x: 10, y: 0, dir: 'N' }, { id: 'bottom', x: 10, y: 40, dir: 'S' },
      { id: 'left', x: 0, y: 20, dir: 'W' }, { id: 'right', x: 20, y: 20, dir: 'E' },
      { id: 'left-up', x: 0, y: 10, dir: 'W' }, { id: 'left-down', x: 0, y: 30, dir: 'W' },
      { id: 'right-up', x: 20, y: 10, dir: 'E' }, { id: 'right-down', x: 20, y: 30, dir: 'E' },
      { id: 'top-left', x: 5, y: 0, dir: 'N' }, { id: 'top-right', x: 15, y: 0, dir: 'N' },
      { id: 'bottom-left', x: 5, y: 40, dir: 'S' }, { id: 'bottom-right', x: 15, y: 40, dir: 'S' },
    ],
    prims: [
      { k: 'path', d: ROUND_V, fill: 'paper' },
      { k: 'path', d: 'M2.2,5.2 A3,3 0 0 1 5.2,2.2 H14.8 A3,3 0 0 1 17.8,5.2 V34.8 A3,3 0 0 1 14.8,37.8 H5.2 A3,3 0 0 1 2.2,34.8 Z' },
    ],
    labelInside: { x: 10, y: 20, size: 3.2 },
  },
  {
    id: 'vessel.horizontal', name: { it: 'Serbatoio orizzontale', en: 'Horizontal tank' }, category: 'vessels', w: 40, h: 20, tagPrefix: 'TK', legend: true,
    keywords: ['cilindrico', 'orizzontale', 'horizontal'],
    ports: [
      { id: 'left', x: 0, y: 10, dir: 'W' }, { id: 'right', x: 40, y: 10, dir: 'E' },
      { id: 'top', x: 20, y: 0, dir: 'N' }, { id: 'bottom', x: 20, y: 20, dir: 'S' },
      { id: 'top-left', x: 10, y: 0, dir: 'N' }, { id: 'top-right', x: 30, y: 0, dir: 'N' },
      { id: 'bottom-left', x: 10, y: 20, dir: 'S' }, { id: 'bottom-right', x: 30, y: 20, dir: 'S' },
      { id: 'left-up', x: 0, y: 5, dir: 'W' }, { id: 'left-down', x: 0, y: 15, dir: 'W' },
      { id: 'right-up', x: 40, y: 5, dir: 'E' }, { id: 'right-down', x: 40, y: 15, dir: 'E' },
    ],
    prims: [{ k: 'path', d: ROUND_H, fill: 'paper' }],
    labelInside: { x: 20, y: 10, size: 3.2 },
  },
  bubble('instr.pt', 'Trasduttore di pressione', 'Pressure transducer', 'PT', ['sensore', 'pressione', 'sensor', 'trasduttore', 'analogico', '4-20', '0-5', 'ratiometrico'], { options: SIGNAL_OPTIONS }),
  bubble('instr.pdt', 'Trasduttore di pressione differenziale', 'Differential pressure transducer', 'PDT', ['differenziale', 'delta', 'dp', 'caduta', 'differential'], {
    ports: [{ id: 'high', x: 0, y: 5, dir: 'W' }, { id: 'low', x: 10, y: 5, dir: 'E' }], options: SIGNAL_OPTIONS,
  }),
  bubble('instr.pi', 'Manometro a quadrante', 'Dial pressure gauge', 'PI', ['indicatore', 'gauge', 'manometro', 'analogico', 'lancetta']),
  bubble('instr.ti', 'Termometro a quadrante', 'Dial thermometer', 'TI', ['temperatura', 'termometro', 'analogico', 'lancetta']),
  bubble('instr.tt', 'Termocoppia (TC)', 'Thermocouple (TC)', 'TC', ['temperatura', 'termocoppia', 'thermocouple', 'tc', 'sensore temperatura', 'rtd', 'pt100'], { options: [SIGNAL_OPTIONS[0]] }),
  bubble('instr.ft', 'Flussimetro', 'Flow meter', 'FT', ['portata', 'flow'], { options: [SIGNAL_OPTIONS[0]] }),
  bubble('instr.ps', 'Pressostato', 'Pressure switch', 'PS', ['soglia', 'switch']),
  bubble('instr.wt', 'Cella di carico (LC)', 'Load cell (LC)', 'LC', ['peso', 'spinta', 'thrust', 'bilancia', 'lc', 'wt', 'load cell'], { options: [SIGNAL_OPTIONS[0]] }),
  bubble('instr.lt', 'Sensore di livello', 'Level sensor', 'LT', ['livello', 'level'], { options: [SIGNAL_OPTIONS[0]] }),
  inline('fitting.filter', 'Filtro', 'Filter', 'FL',
    [through, { k: 'rect', x: 2, y: 2, w: 6, h: 6, fill: 'paper' }, { k: 'path', d: 'M2,8 L8,2' }], {}, 'fittings'),
  inline('fitting.orifice', 'Orifizio calibrato', 'Calibrated orifice', 'RO',
    [{ k: 'path', d: 'M0,5 H10 M5,1 V4 M5,6 V9' }], { keywords: ['restrizione', 'restriction'] }, 'fittings'),
  inline('fitting.reducer', 'Riduzione', 'Reducer', 'RD',
    [{ k: 'path', d: 'M0,5 H2 M8,5 H10' }, { k: 'path', d: 'M2,1.5 L8,3.5 V6.5 L2,8.5 Z', fill: 'paper' }], { keywords: ['riduttore diametro', 'adattatore'] }, 'fittings'),
  inline('fitting.flange', 'Flangia / giunto', 'Flange / union', 'FG',
    [{ k: 'path', d: 'M0,5 H3.5 M6.5,5 H10 M3.5,2 V8 M6.5,2 V8' }], { keywords: ['unione', 'union', 'connessione'] }, 'fittings'),
  inline('fitting.hose', 'Tubo flessibile', 'Flexible hose', 'HS',
    [{ k: 'path', d: 'M0,5 H2 L3,2 L5,8 L7,2 L8,5 H10' }], { keywords: ['flex', 'treccia', 'hose'] }, 'fittings'),
  inline('fitting.burst', 'Disco di rottura', 'Burst disc', 'BD',
    [{ k: 'path', d: 'M0,5 H3.5 M6.5,5 H10 M3.5,1.5 V8.5 M6.5,1.5 V8.5' }, { k: 'path', d: 'M4.2,2.5 Q7.4,5 4.2,7.5' }], { keywords: ['rupture', 'sicurezza', 'sovrapressione'] }, 'fittings'),
  inline('fitting.qd', 'Attacco rapido (quick disconnect)', 'Quick disconnect', 'QD',
    [], {
      keywords: ['sgancio rapido', 'coupling', 'fill', 'riempimento', 'giunto', 'disconnect', 'quick', 'maschio', 'femmina', 'autosigillante'],
      options: [
        { key: 'seal', label: { it: 'Tenuta', en: 'Sealing' }, default: 'both', choices: [
          { id: 'both', label: { it: 'Autosigillante (valvola su entrambe le metà)', en: 'Self-sealing (valve on both halves)' } },
          { id: 'one', label: { it: 'Valvola su una sola metà', en: 'Valve on one half only' } },
          { id: 'none', label: { it: 'Senza valvole (aperto)', en: 'No valves (open)' } },
        ] },
        { key: 'state', label: { it: 'Stato', en: 'State' }, default: 'connected', choices: [
          { id: 'connected', label: { it: 'Collegato', en: 'Connected' } },
          { id: 'disconnected', label: { it: 'Scollegato', en: 'Disconnected' } },
        ] },
      ],
      variantPrims: qdPrims,
    }, 'fittings'),
  {
    id: 'fitting.cap', name: { it: 'Tappo', en: 'Cap / plug' }, category: 'fittings', w: 10, h: 10, tagPrefix: 'CP', legend: true,
    ports: [{ id: 'a', x: 0, y: 5, dir: 'W' }], prims: [{ k: 'path', d: 'M0,5 H6 M6,2 V8' }],
  },
  {
    id: 'fitting.vent', name: { it: 'Sfiato in atmosfera', en: 'Vent to atmosphere' }, category: 'fittings', w: 10, h: 10, tagPrefix: 'VT', legend: true,
    keywords: ['scarico', 'atmosfera', 'drain'],
    ports: [{ id: 'a', x: 0, y: 5, dir: 'W' }], prims: [{ k: 'path', d: 'M0,5 H5 M5,5 L9,2 M5,5 L9,8' }],
  },
  {
    id: 'fitting.junction', name: { it: 'Giunzione a T / croce', en: 'T / cross junction' }, category: 'fittings', w: 10, h: 10, tagPrefix: 'J', legend: false,
    keywords: ['raccordo', 'tee', 'cross'],
    // all ports coincide with the center: lines meet there
    ports: [
      { id: 'n', x: 5, y: 5, dir: 'N' }, { id: 'e', x: 5, y: 5, dir: 'E' },
      { id: 's', x: 5, y: 5, dir: 'S' }, { id: 'w', x: 5, y: 5, dir: 'W' },
    ],
    prims: [{ k: 'circle', cx: 5, cy: 5, r: 0.9, fill: 'ink' }],
  },
  {
    id: 'engine.igniter', name: { it: 'Ignitore / candela', en: 'Igniter / spark plug' }, category: 'engine', w: 10, h: 10, tagPrefix: 'IG', legend: true,
    keywords: ['accensione', 'candela', 'squib', 'igniter'],
    ports: [{ id: 'a', x: 0, y: 5, dir: 'W' }],
    prims: [{ k: 'path', d: 'M0,5 H3' }, { k: 'circle', cx: 6, cy: 5, r: 3, fill: 'paper' }, { k: 'path', d: 'M6.6,2.8 L5,5.2 H7 L5.4,7.4' }],
  },
  {
    id: 'engine.injector', name: { it: 'Iniettore', en: 'Injector' }, category: 'engine', w: 20, h: 10, tagPrefix: 'INJ', legend: true,
    ports: [{ id: 'in', x: 0, y: 5, dir: 'W' }, { id: 'out', x: 20, y: 5, dir: 'E' }],
    prims: [
      { k: 'path', d: 'M0,5 H6 M9,2 H20 M9,5 H20 M9,8 H20' },
      { k: 'rect', x: 6, y: 0, w: 3, h: 10, fill: 'paper' },
    ],
  },
  {
    id: 'engine.chamber', name: { it: 'Camera di combustione e ugello', en: 'Combustion chamber & nozzle' }, category: 'engine', w: 40, h: 20, tagPrefix: 'CC', legend: true,
    keywords: ['motore', 'ugello', 'nozzle', 'chamber'],
    // taps for sensors (pressure, temperature…) on the cylindrical part and the end cap; the injector goes on 'in'
    ports: [
      { id: 'in', x: 0, y: 10, dir: 'W' },
      { id: 'top-left', x: 5, y: 0, dir: 'N' }, { id: 'top', x: 10, y: 0, dir: 'N' }, { id: 'top-right', x: 15, y: 0, dir: 'N' },
      { id: 'bottom-left', x: 5, y: 20, dir: 'S' }, { id: 'bottom', x: 10, y: 20, dir: 'S' }, { id: 'bottom-right', x: 15, y: 20, dir: 'S' },
      { id: 'head-up', x: 0, y: 5, dir: 'W' }, { id: 'head-down', x: 0, y: 15, dir: 'W' },
    ],
    prims: [{ k: 'path', d: 'M0,0 H20 L28,7 H34 L40,2 M0,20 H20 L28,13 H34 L40,18 M0,0 V20', fill: 'none' }],
    labelInside: { x: 10, y: 10, size: 3.2 },
  },
]

export const ALL_SYMBOLS: readonly SymbolDef[] = SYMBOLS
export const SYMBOL_LIBRARY: ReadonlyMap<string, SymbolDef> = new Map(SYMBOLS.map((s) => [s.id, s]))

/** Kind of line a port accepts ('air', 'process', or undefined = either). */
export const portMedium = (symbolId: string, portId: string): 'air' | 'process' | undefined =>
  SYMBOL_LIBRARY.get(symbolId)?.ports.find((p) => p.id === portId)?.medium

export function getSymbol(id: string): SymbolDef {
  const s = SYMBOL_LIBRARY.get(id)
  if (!s) throw new Error(`Simbolo sconosciuto: ${id}`)
  return s
}

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

/** Search by name (IT/EN), tag code, category and synonyms; every searched word must appear. */
export function searchSymbols(query: string): SymbolDef[] {
  const words = norm(query).split(/\s+/).filter(Boolean)
  if (!words.length) return [...SYMBOLS]
  return SYMBOLS.filter((s) => {
    const hay = norm([s.name.it, s.name.en, s.tagPrefix, CATEGORY_NAMES[s.category].it, CATEGORY_NAMES[s.category].en, ...(s.keywords ?? [])].join(' '))
    return words.every((w) => hay.includes(w))
  })
}
