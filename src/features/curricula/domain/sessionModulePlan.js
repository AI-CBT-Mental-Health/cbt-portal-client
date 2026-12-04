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

  return { moduleIds: [...moduleIds], objectives, agenda }
}
