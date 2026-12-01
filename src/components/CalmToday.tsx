import { useState } from 'react'
import { ArrowRight, Leaf, Plus } from 'lucide-react'
import { useWorkspace } from '../state/WorkspaceContext'
import { suggestTasks, planSummary } from '../domain/workspace'
import { dateLabel } from '../domain/dates'
import { Button } from './primitives/button'
import { DayDeck } from './DayDeck'
import { SuggestionsDialog } from './PlanningDialogs'
import type { TaskHandlers } from '../pages/Today'
import { ActionContext } from './ActionContext'
import { toneStyle } from '../lib/tone'

export function CalmToday({
  handlers,
  onAdd,
  onCapture,
  onEmergency,
  onSeeDay,
  onOverwhelmed,
  onReview,
}: {
  handlers: TaskHandlers
  onAdd(): void
  onCapture(): void
  onEmergency(): void
  onSeeDay(): void
  onOverwhelmed(): void
  onReview(): void
}) {
  const { state, today } = useWorkspace()
  const [deck, setDeck] = useState(false)
  const [alternatives, setAlternatives] = useState(false)
  const [why, setWhy] = useState(false)
  const next = suggestTasks(state, today, 'plan')[0]
  const goalTitle = state.goals.find((g) => g.id === next?.task.goal_id)?.title
  const movedForward = planSummary(state, today).commitments.some((c) => c.status === 'completed')
  return (
    <div className="calm-today">
      <div className="calm-heading">
        <span className="eyebrow">{dateLabel(today)}</span>
        <h1>{next ? 'Your next action' : movedForward ? 'Done for now' : 'Nothing picked yet'}</h1>
        <p>
          {next
            ? 'One action at a time. The rest of your plan is under “See my day”.'
            : 'Pick one or more actions to work on today.'}
        </p>
      </div>
      <section
        className={`calm-action ${next?.task.goal_id ? 'has-tone' : ''}`}
        style={toneStyle(state.goals.find((g) => g.id === next?.task.goal_id))}
        aria-label="Your next action"
      >
        <span className="calm-symbol" aria-hidden="true">
          <Leaf size={25} strokeWidth={1.4} />
        </span>
        {next ? (
          <>
            <span className="eyebrow">On today’s plan</span>
            {goalTitle && (
              <span className="goal-chip calm-goal">
                <span className="tone-dot" aria-hidden="true" />
                {goalTitle}
              </span>
            )}
            <h2>{next.task.title}</h2>
            <ActionContext
              className="calm-step"
              text={
                next.task.resume_note ||
                next.task.description ||
                'No first step written yet. Open what you need and start with one part.'
              }
            />
            <Button onClick={() => handlers.onFocus(next.task)}>
              Start <ArrowRight size={16} />
            </Button>
            <div className="calm-card-links">
              <button className="text-link" onClick={() => setAlternatives(true)}>
                Pick something else
              </button>
              <button className="text-link" aria-expanded={why} onClick={() => setWhy(!why)}>
                Why this?
              </button>
            </div>
            {why && <p className="small muted">{next.reason}</p>}
          </>
        ) : (
          <>
            <h2>
              {movedForward ? 'You finished an action today.' : 'What will you work on today?'}
            </h2>
            <p className="calm-step">
              {movedForward
                ? 'You can stop here, or pick another action.'
                : 'Pick from your actions one at a time. Anything you skip stays where it is.'}
            </p>
            <Button onClick={() => setDeck(true)}>
              Pick actions for today <ArrowRight size={16} />
            </Button>
            <button className="text-link calm-add" onClick={onAdd}>
              <Plus size={14} /> Add a new action
            </button>
          </>
        )}
      </section>
      <div className="calm-utilities">
        <Button variant="outline" onClick={onCapture}>
          <Plus size={15} /> Write down a thought
        </Button>
        <button className="text-link" onClick={onSeeDay}>
          See my day <ArrowRight size={14} />
        </button>
      </div>
      <details className="calm-changes">
        <summary>More options</summary>
        <div className="calm-change-actions">
          <Button variant="ghost" onClick={onEmergency}>
            Something urgent came up
          </Button>
          <Button variant="ghost" onClick={onOverwhelmed}>
            I’m overwhelmed
          </Button>
          <Button variant="ghost" onClick={onReview}>
            Review the day
          </Button>
        </div>
      </details>
      {deck && <DayDeck onClose={() => setDeck(false)} onAdd={onAdd} />}
      {alternatives && (
        <SuggestionsDialog onClose={() => setAlternatives(false)} onFocus={handlers.onFocus} />
      )}
    </div>
  )
}
