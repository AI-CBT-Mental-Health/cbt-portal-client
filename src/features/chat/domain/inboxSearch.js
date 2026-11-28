const normalize = (value) =>
  String(value ?? '')
    .toLocaleLowerCase('vi')
    .trim()
const identityCode = (value) =>
  [...String(value ?? '').matchAll(/@([\w-]+)/g)].map((match) => match[1])
const visibleName = (value) =>
  String(value ?? '')
    .replace(/\s*\(\s*@[^)]*\)/g, '')
    .trim()

export function matchInboxIdentity(thread, viewpoint, query) {
  const needle = normalize(query)
  if (!needle || needle === '@') return []
  const counterpartName =
    viewpoint === 'client'
      ? thread.kind === 'supervision'
        ? thread.supervisorName || 'Giám sát viên'
        : thread.counselorName || 'Bác sĩ'
      : thread.clientName || thread.clientAlias || ''
  const names = viewpoint === 'client' ? [counterpartName] : [thread.clientName, thread.clientAlias]
  const ids =
    viewpoint === 'client'
      ? [
          ...identityCode(counterpartName),
          thread.kind === 'supervision' ? thread.supervisorId : thread.counselorId,
        ]
      : [
          thread.clientId,
          thread.clientUniqueCode,
          ...identityCode(thread.clientName),
          ...identityCode(thread.clientAlias),
        ]
  const matches = []
  if (names.some((name) => normalize(visibleName(name)).includes(needle))) matches.push('nickname')
  if (ids.some((id) => normalize(id).replace(/^@/, '').includes(needle.replace(/^@/, ''))))
    matches.push('id')
  return matches
}

export function matchInboxMessages(messages, query) {
  const needle = normalize(query)
  if (!needle) return []
  return (messages || []).filter((message) =>
    normalize(message.searchableBody ?? message.body).includes(needle),
  )
}
