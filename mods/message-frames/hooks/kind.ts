// A reply worth a frame before the turn has ended: long, or in several parts.
// Short single notes between steps stay plain.
export const isSubstantial = (text: string) => {
  const trimmed = text.trim()

  return trimmed.length > 320 || /\n\s*\n/.test(trimmed)
}

export const isQuestion = (text: string) => /\?[*_)"']*$/.test(text.trim())
