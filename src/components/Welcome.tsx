import { useState } from 'react'
import { ArrowLeft, ArrowRight, Lightbulb, Plus } from 'lucide-react'
import { Modal, Field } from './ui'
import { Button } from './primitives/button'
import { useWorkspace } from '../state/WorkspaceContext'
import { ensurePlan } from '../domain/workspace'
import { setDisplay, useDisplay, type DisplayPrefs } from '../lib/display'

const KEY = 'focus.welcome.v1'
export function welcomeSeen(scope: string) {
  try {
    return localStorage.getItem(`${KEY}:${scope}`) === 'done'
  } catch {
    return true
  }
}
function markSeen(scope: string) {
  try {
    localStorage.setItem(`${KEY}:${scope}`, 'done')
  } catch {
    // Without storage the welcome may show again next visit; nothing else depends on it.
  }
}
const TIMES: [number, string][] = [
  [30, '30 min'],
  [60, '1 hour'],
  [120, '2 hours'],
  [180, '3 hours'],
  [300, '5 hours'],
]
const STEPS = 3

/**
 * First-run setup: three short, skippable steps, then a choice of first move.
 * Every answer can be changed later in Settings or under "Time today".
 */
export function Welcome({
  scope,
  onClose,
  onCapture,
  onAdd,
}: {
  scope: string
  onClose(): void
  onCapture(): void
  onAdd(): void
}) {
  const { state, today, change, saving } = useWorkspace()
  const display = useDisplay()
  const [step, setStep] = useState(1)
  const [name, setName] = useState(state.preferences.name)
  const [minutes, setMinutes] = useState(
    state.plans.find((p) => p.date === today)?.available_minutes ?? 180,
  )
  function finish(next?: () => void) {
    markSeen(scope)
    onClose()
    next?.()
  }
  async function save() {
    const ok = await change(
      (s) => {
        s.preferences.name = name.trim()
        ensurePlan(s, today).available_minutes = minutes
      },
      '',
      false,
    )
    if (ok) setStep(STEPS + 1)
  }
  const titles = [
    'Welcome to Focus',
    'How should it look?',
    'How much time do you have?',
    'What do you want to do first?',
  ]
  const subtitles = [
    'Three quick questions. You can skip any of them and change them later in Settings.',
    'Saved on this device. You can change this in Settings → Display.',
    'Time you usually have for planned actions in a day. Focus uses it to warn you when a day is full.',
    'Setup is done. Pick where to start.',
  ]
  return (
    <Modal title={titles[step - 1]} subtitle={subtitles[step - 1]} onClose={() => finish()}>
      {step <= STEPS && (
        <p className="welcome-step" aria-live="polite">
          Step {step} of {STEPS}
        </p>
      )}
      {step === 1 && (
        <Field label="What should we call you? · optional">
          <input
            autoFocus
            maxLength={80}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your first name"
          />
        </Field>
      )}
      {step === 2 && (
        <div className="display-options">
          {(
            [
              [
                'theme',
                'Theme',
                [
                  ['system', 'Match device'],
                  ['light', 'Light'],
                  ['dark', 'Dark'],
                ],
              ],
              [
                'motion',
                'Motion',
                [
                  ['system', 'Follow device'],
                  ['reduced', 'Off'],
                ],
              ],
              [
                'text',
                'Text size',
                [
                  ['default', 'Default'],
                  ['large', 'Larger'],
                ],
              ],
            ] as [keyof DisplayPrefs, string, [string, string][]][]
          ).map(([key, label, options]) => (
            <div key={key}>
              <span className="small">{label}</span>
              <div className="filter-row" role="group" aria-label={label}>
                {options.map(([value, text]) => (
                  <button
                    key={value}
                    type="button"
                    className={`choice-chip ${display[key] === value ? 'selected' : ''}`}
                    aria-pressed={display[key] === value}
                    onClick={() => setDisplay({ [key]: value } as Partial<DisplayPrefs>)}
                  >
                    {text}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
      {step === 3 && (
        <div className="filter-row" role="group" aria-label="Time each day">
          {TIMES.map(([value, label]) => (
            <button
              key={value}
              type="button"
              className={`choice-chip ${minutes === value ? 'selected' : ''}`}
              aria-pressed={minutes === value}
              onClick={() => setMinutes(value)}
            >
              {label}
            </button>
          ))}
        </div>
      )}
      {step <= STEPS ? (
        <div className="form-actions welcome-actions">
          {step > 1 ? (
            <Button variant="ghost" onClick={() => setStep(step - 1)}>
              <ArrowLeft size={15} /> Back
            </Button>
          ) : (
            <Button variant="ghost" onClick={() => finish()}>
              Skip setup
            </Button>
          )}
          {step < STEPS ? (
            <Button onClick={() => setStep(step + 1)}>
              Next <ArrowRight size={15} />
            </Button>
          ) : (
            <Button disabled={saving} onClick={() => void save()}>
              Save and continue <ArrowRight size={15} />
            </Button>
          )}
        </div>
      ) : (
        <div className="welcome-start">
          <button className="welcome-choice" onClick={() => finish(onCapture)}>
            <Lightbulb size={20} aria-hidden="true" />
            <strong>Write down an idea</strong>
            <span>Get something out of your head. It won’t be added to your plan.</span>
          </button>
          <button className="welcome-choice" onClick={() => finish(onAdd)}>
            <Plus size={20} aria-hidden="true" />
            <strong>Add an action</strong>
            <span>Something specific to do today.</span>
          </button>
          <Button variant="ghost" onClick={() => finish()}>
            Look around first
          </Button>
        </div>
      )}
    </Modal>
  )
}
