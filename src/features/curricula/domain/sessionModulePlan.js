import { CBT_REFERENCE_CATALOG } from '../data/cbtReferenceCatalog'

const modulesFor = (ids) =>
  CBT_REFERENCE_CATALOG.modules.filter((module) => ids.includes(module.id))
const agendaText = (item) => (typeof item === 'string' ? item : item.item)

export function updateSessionModules(session, moduleIds) {
  const previous = modulesFor(session.moduleIds || [])
  const selected = modulesFor(moduleIds)
  const previousObjectives = new Set(previous.flatMap((module) => module.objectives))
  const previousAgenda = new Set(previous.flatMap((module) => module.agenda))
  const objectives = [
    ...new Set([
      ...(session.objectives || []).filter((item) => !previousObjectives.has(item)),
      ...selected.flatMap((module) => module.objectives),
    ]),
  ]
  const selectedAgenda = new Set(selected.flatMap((module) => module.agenda))
  const retained = (session.agenda || [])
    .filter(
      (item) =>
        !previousAgenda.has(agendaText(item)) ||
        selectedAgenda.has(agendaText(item)) ||
        (typeof item !== 'string' && item.minutes > 0),
    )
    .map((item) => (typeof item === 'string' ? { item, minutes: 0 } : { ...item }))
  const retainedTexts = new Set(retained.map(agendaText))
  const agenda = [
    ...retained,
    ...[...selectedAgenda]
      .filter((item) => !retainedTexts.has(item))
      .map((item) => ({ item, minutes: 0 })),
  ]

  // Provider Guide, module 9: five-minute opening/bridging/planning blocks.
  // Other module items share the remaining session time; these are authoring
  // suggestions, not manual-prescribed durations for individual techniques.
  const openingItems = new Set(modulesFor(['provider-m09']).flatMap((module) => module.agenda))
  const pending = agenda.filter((entry) => selectedAgenda.has(entry.item) && !(entry.minutes > 0))
  const assigned = agenda.reduce((sum, entry) => sum + (Number(entry.minutes) || 0), 0)
  let remaining = Math.max(0, (session.durationMin || 50) - assigned)
  const opening = pending.filter((entry) => openingItems.has(entry.item))
  const techniques = pending.filter((entry) => !openingItems.has(entry.item))
  for (const entry of opening) {
    entry.minutes = Math.min(5, remaining)
    remaining -= entry.minutes
  }
  techniques.forEach((entry, index) => {
    entry.minutes = Math.ceil(remaining / (techniques.length - index))
    remaining -= entry.minutes
  })

  return { moduleIds: [...moduleIds], objectives, agenda }
}
