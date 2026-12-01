import { portMedium } from './symbols/library'
import type { Drawing, FluidId, PortRef } from './types'

type Medium = 'air' | 'process' | undefined

const mediumOf = (d: Drawing, ref: PortRef): Medium => {
  const c = d.components.find((x) => x.id === ref.componentId)
  return c ? portMedium(c.symbol, ref.portId) : undefined
}

/** Fluids a line may carry on a port of the given kind: control air (or the gas that loads a dome) on air ports, anything but control air on process ports. */
export function mediumAccepts(m: Medium, fluid: FluidId): boolean {
  if (m === 'air') return fluid === 'pneumatic' || fluid === 'pressurant' || fluid === 'signal'
  if (m === 'process') return fluid !== 'pneumatic'
  return true
}

/** An air connection never joins a process connection (the actuator of a valve to the valve body, say). */
export function canConnect(d: Drawing, a: PortRef, b: PortRef): boolean {
  const ma = mediumOf(d, a), mb = mediumOf(d, b)
  return !((ma === 'air' && mb === 'process') || (ma === 'process' && mb === 'air'))
}

/** True if a line of this fluid may end on the port. */
export const portAccepts = (d: Drawing, ref: PortRef, fluid: FluidId): boolean => mediumAccepts(mediumOf(d, ref), fluid)

/**
 * The fluid a new line gets: forced by the ports when they are of a kind (control air on air ports, never control air
 * on process ports), otherwise the one chosen in the toolbar. `processFluid` is the last process fluid chosen, used
 * when the toolbar is on control air but the line joins process connections.
 */
export function fluidForConnection(d: Drawing, a: PortRef, b: PortRef, pen: FluidId, processFluid: FluidId = 'oxidizer'): FluidId {
  const ma = mediumOf(d, a), mb = mediumOf(d, b)
  if (ma === 'air' || mb === 'air') return 'pneumatic'
  if (ma === 'process' || mb === 'process') return mediumAccepts('process', pen) && pen !== 'signal' ? pen : processFluid
  return pen
}
