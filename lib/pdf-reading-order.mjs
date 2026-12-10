// PDF.js v4.10.38's PartialEvaluator uses `p${pageObjId}_mc${MCID}`,
// and StructTreePage uses `p${pageRef}_mc${kid.mcId}`. Match the full
// page-qualified key; matching by numeric MCID alone conflates scopes.
// https://github.com/mozilla/pdf.js/blob/v4.10.38/src/core/evaluator.js
// https://github.com/mozilla/pdf.js/blob/v4.10.38/src/core/struct_tree.js
export function compareReadingOrder(items, tree) {
  const extraction = [], tags = [], owners = new Map(), references = new Map(), stack = []
  for (const item of items) {
    if (item.type === 'beginMarkedContent' || item.type === 'beginMarkedContentProps') {
      const id = typeof item.id === 'string' ? item.id.trim() : ''
      if (id) owners.set(id, (owners.get(id) || 0) + 1)
      stack.push({ id, artifact: item.tag === 'Artifact' || stack.at(-1)?.artifact })
    } else if (item.type === 'endMarkedContent') {
      stack.pop()
    } else if (typeof item.str === 'string' && item.str.trim()) {
      let id
      for (let index = stack.length - 1; index >= 0; index--) {
        if (stack[index].id) { id = stack[index].id; break }
      }
      extraction.push({ text: item.str, id, artifact: Boolean(stack.at(-1)?.artifact) })
    }
  }
  const groups = new Map()
  extraction.forEach((run, index) => {
    if (!run.id || run.artifact) return
    const entries = groups.get(run.id) || []
    entries.push(index)
    groups.set(run.id, entries)
  })
  // Walk iteratively; malformed/deep trees must not overflow the call stack.
  const pending = tree ? [{ value: tree, role: '' }] : []
  while (pending.length) {
    const { value, role } = pending.pop()
    if (!value || typeof value !== 'object') continue
    if (value.type === 'content' || value.type === 'annotation' || value.type === 'object') {
      const id = typeof value.id === 'string' ? value.id.trim() : ''
      tags.push({ role, id, kind: value.type, indexes: [] })
      if (value.type === 'content' && id) references.set(id, (references.get(id) || 0) + 1)
    } else if (Array.isArray(value.children)) {
      const label = typeof value.role === 'string' ? value.role : role
      if (!value.children.length && label !== 'Root') tags.push({ role: label, id: '', kind: 'empty', indexes: [] })
      for (let i = value.children.length - 1; i >= 0; i--) pending.push({ value: value.children[i], role: label })
    }
  }
  for (const tag of tags) {
    if (tag.kind !== 'content') continue
    if (!tag.id) tag.kind = 'unresolved'
    else if ((owners.get(tag.id) || 0) > 1 || references.get(tag.id) > 1) tag.kind = 'ambiguous'
    else if (!groups.has(tag.id)) tag.kind = 'unresolved'
    else tag.indexes = groups.get(tag.id)
  }
  const positions = tags.flatMap(tag => tag.indexes)
  const linked = new Set(positions)
  const inversion = positions.some((index, i) => i > 0 && index < positions[i - 1])
  const unlinked = extraction.filter((item, i) => !item.artifact && !linked.has(i)).length
  return { extraction, tags, treeAvailable: Boolean(tree), inversion, unlinked, linked: linked.size }
}
