/**
 * Reglas de visibilidad de los objetos 3D: «+control» exige el control aplicado, «-control» que no lo esté,
 * los espacios suman condiciones y «|» separa alternativas.
 */
export function ruleMatches(rule: string | undefined, applied: ReadonlySet<string>): boolean {
  if (!rule) return true
  return rule.split('|').some((alternative) =>
    alternative
      .trim()
      .split(/\s+/)
      .every((token) => (token[0] === '+') === applied.has(token.slice(1))),
  )
}
