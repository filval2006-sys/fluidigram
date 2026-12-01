import { useCallback } from 'react'
import { FLUIDS, filterPipeSizes, type FluidId } from '../core'
import { t, uiLanguage } from '../i18n'
import { useStore } from '../state/store'
import { Combobox } from './Combobox'

const PROCESS: FluidId[] = ['oxidizer', 'fuel', 'pressurant', 'vent']

/**
 * Fluid and size that the next lines drawn will have. Process fluids, control air and electrical signals are
 * separate groups; the level being worked on (see the switch on the canvas) greys out the group that is not in use.
 * The control air keeps its own size (thin tubing), so switching between the two does not mix them up.
 */
export function DrawBar() {
  const draw = useStore((s) => s.draw)
  const layers = useStore((s) => s.layers)
  const procOff = !layers.process.visible || layers.process.locked
  const airOff = !layers.air.visible || layers.air.locked
  const setDraw = useStore((s) => s.setDraw)
  const air = draw.fluid === 'pneumatic'
  const getGroups = useCallback((q: string) => filterPipeSizes(q).map((g) => ({ id: g.id, label: g.label[uiLanguage()], options: g.options })), [])
  const chip = (id: FluidId, off: boolean) => (
    <button key={id} className={'chip' + (draw.fluid === id ? ' on' : '')} disabled={off} onClick={() => setDraw({ fluid: id })} title={FLUIDS[id].name[uiLanguage()]}>
      <i style={{ background: FLUIDS[id].color }} />{FLUIDS[id].code}
    </button>
  )
  return (
    <div className="drawbar">
      <div className={'drawbar-group' + (procOff ? ' off' : '')}>
        <span className="drawbar-label">{t('Fluids')}</span>
        <div className="chips">{PROCESS.map((id) => chip(id, procOff))}</div>
      </div>
      <div className={'drawbar-group air' + (airOff ? ' off' : '')}>
        <span className="drawbar-label">{t('Air')}</span>
        <div className="chips">{chip('pneumatic', airOff)}</div>
      </div>
      <div className="drawbar-group">
        <span className="drawbar-label">{t('Signals')}</span>
        <div className="chips">{chip('signal', false)}</div>
      </div>
      <div className="drawbar-size">
        <Combobox
          ariaLabel={air ? t('Control-air tubing size') : t('New lines size')} value={air ? draw.airSize : draw.size}
          onCommit={(v) => setDraw(air ? { airSize: v } : { size: v })} getGroups={getGroups} placeholder={t('Size')}
        />
      </div>
    </div>
  )
}
