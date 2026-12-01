import { layerMap } from '../layers'
import type { FluidDocument, Lang } from '../types'
import { describePlan, planExport, planPageContent, renderPageSvg, scaleText, type ExportPlan, type SectionSpec } from './export'

const LABELS: Record<'all' | 'process' | 'air', { it: string; en: string }> = {
  all: { it: 'Insieme', en: 'Overview' },
  process: { it: 'Parte fluidica', en: 'Fluid system' },
  air: { it: 'Attuazione (aria di comando)', en: 'Actuation (control air)' },
}

export interface PlannedSection { spec: SectionSpec; plan: ExportPlan }

/**
 * Sections of the exported document: the whole drawing, then the fluid system and the actuation, each with its own
 * bill of materials and the other level faded. When the drawing has no actuation, the level sections would only repeat
 * the first one, so the document is the plain drawing.
 */
export function planSections(doc: FluidDocument): PlannedSection[] {
  const { sections } = doc.export
  const hasAir = layerMap(doc.drawing).airComponents.size > 0
  const views = (['all', 'process', 'air'] as const).filter((v) => sections[v] && (v === 'all' || hasAir))
  const chosen = views.length ? views : (['all'] as const)
  const multi = chosen.length > 1
  const items = chosen.map((view) => {
    const spec: SectionSpec = { view, ...(multi ? { label: LABELS[view] } : {}) }
    return { spec, plan: planExport(doc, doc.export, spec) }
  })
  const total = items.reduce((s, i) => s + i.plan.totalPages, 0)
  let offset = 0
  for (const i of items) { i.plan.numbering = { offset, total }; offset += i.plan.totalPages }
  return items
}

/** All the sheets, section after section. */
export function renderSections(doc: FluidDocument, items: PlannedSection[] = planSections(doc)): string[] {
  return items.flatMap(({ plan }) => {
    const plans = planPageContent(doc, plan)
    return Array.from({ length: plan.totalPages }, (_, i) => renderPageSvg(doc, plan, i + 1, plans))
  })
}

/** Short description, e.g. "6 A3 sheets in 3 sections · scale 1:1". A single section is described as before. */
export function describeSections(items: PlannedSection[], lang: Lang): string {
  if (items.length === 1) return describePlan(items[0].plan, lang)
  const { format } = items[0].plan.settings
  const total = items[0].plan.numbering?.total ?? items.reduce((s, i) => s + i.plan.totalPages, 0)
  const scale = scaleText(items[0].plan.scale)
  return lang === 'it' ? `${total} fogli ${format} in ${items.length} sezioni · scala ${scale}` : `${total} ${format} sheets in ${items.length} sections · scale ${scale}`
}
