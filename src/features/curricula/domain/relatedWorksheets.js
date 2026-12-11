const HANDOUT_IDS = {
  'ws-cbt-model': 'cognitive-model',
  'ws-functional-assessment-abc': 'functional-assessment-abc',
  'ws-mood-and-behavior': 'mood-behavior-chart',
  'ws-mood-monitoring-activity-chart': 'mood-monitoring-activity-chart',
  'ws-pros-and-cons': 'pros-and-cons',
  'ws-tensing-instructions': 'tensing-pmr',
  'ws-self-management-time-guide': 'self-management-guide',
}

export function relatedWorksheetIds(catalog, curriculum, sessionNumber) {
  const referenceId = (curriculum?.templateId || curriculum?.id || '').replace(/^tpl-/, '')
  const program = catalog?.programs?.find((item) => item.id === referenceId)
  const session =
    curriculum?.sessions?.find((item) => item.number === sessionNumber) ||
    program?.sessions?.find((item) => item.number === sessionNumber)
  if (!session) return []
  const moduleIds = session.moduleIds || (session.moduleId ? [session.moduleId] : [])
  const worksheetIds = (catalog?.modules || [])
    .filter((module) => moduleIds.includes(module.id))
    .flatMap((module) => module.worksheetIds || [])
  return [
    ...new Set(
      worksheetIds.map((id) => {
        const providerId = id.replace(/^tw-/, 'ws-')
        return HANDOUT_IDS[providerId] || providerId.replace(/^ws-/, '')
      }),
    ),
  ]
}
