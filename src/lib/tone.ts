import type { CSSProperties } from 'react'

/**
 * Each goal gets one of six muted colours so its actions can be recognised without reading.
 * The colour comes from the goal's id, so it is stable everywhere and needs no stored field.
 */
export const TONES = 6
export function goalTone(goalId: string | null | undefined): number | null {
  if (!goalId) return null
  let hash = 0
  for (const char of goalId) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  return (hash % TONES) + 1
}
/** Inline style that points the `--tone` variable at a goal's colour. */
export function toneStyle(goalId: string | null | undefined): CSSProperties | undefined {
  const tone = goalTone(goalId)
  return tone
    ? ({
        '--tone': `var(--tone-${tone})`,
        '--tone-soft': `var(--tone-${tone}-soft)`,
      } as CSSProperties)
    : undefined
}
