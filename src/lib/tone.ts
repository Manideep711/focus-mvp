import type { CSSProperties } from 'react'
import type { Goal } from '../domain/types'

/**
 * Each goal has one of six muted colours so its actions can be recognised without reading.
 * A colour the user picked wins; otherwise one is derived from the goal's id, so it is stable.
 */
export const TONES = 6
export const TONE_NAMES = ['Sage', 'Sky', 'Lilac', 'Peach', 'Sand', 'Rose']
type ToneSource = Pick<Goal, 'id'> & { tone?: number | null }
export function goalTone(goal: ToneSource | null | undefined): number | null {
  if (!goal) return null
  if (goal.tone && goal.tone >= 1 && goal.tone <= TONES) return goal.tone
  let hash = 0
  for (const char of goal.id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  return (hash % TONES) + 1
}
/** Inline style that points `--tone` and `--tone-soft` at a goal's colour. */
export function toneStyle(goal: ToneSource | null | undefined): CSSProperties | undefined {
  const tone = goalTone(goal)
  return tone
    ? ({
        '--tone': `var(--tone-${tone})`,
        '--tone-soft': `var(--tone-${tone}-soft)`,
      } as CSSProperties)
    : undefined
}
