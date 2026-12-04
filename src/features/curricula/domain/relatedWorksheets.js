const HANDOUT_IDS = {
  'ws-cbt-model': 'cognitive-model',
  'ws-functional-assessment-abc': 'abc-functional',
  'ws-mood-and-behavior': 'mood-behavior-chart',
  'ws-mood-monitoring-activity-chart': 'mood-monitoring-chart',
  'ws-pros-and-cons': 'pros-cons',
  'ws-tensing-instructions': 'tensing-pmr',
  'ws-self-management-time-guide': 'self-management-guide',
}

export function relatedWorksheetIds(catalog, curriculum, sessionNumber) {
  const referenceId = (curriculum?.templateId || curriculum?.id || '').replace(/^tpl-/, '')
  const program = catalog?.programs?.find((item) => item.id === referenceId)
  const session = program?.sessions?.find((item) => item.number === sessionNumber)
  if (!session) return []
  const module = catalog?.modules?.find((item) => item.id === session.moduleId)
  return (module?.worksheetIds || []).map((id) => HANDOUT_IDS[id] || id.replace(/^ws-/, ''))
}
