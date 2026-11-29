import { useEffect, useState } from 'react'
import { Plus, ArrowRight, Sun, Leaf, Clock3, Zap, BookOpen } from 'lucide-react'
import { PageHeading, SectionHeading, Empty, TextLink, Modal, Field } from '../components/ui'
import { TaskCard } from '../components/TaskCard'
import { useWorkspace } from '../state/WorkspaceContext'
import { addDueRoutines, dueRoutines, ensurePlan, planSummary } from '../domain/workspace'
import { dateLabel, minutesLabel } from '../domain/dates'
import type { Commitment, Task, Energy } from '../domain/types'
import { Button } from '../components/primitives/button'
import { CalmToday } from '../components/CalmToday'
import { DayDeck } from '../components/DayDeck'

export interface TaskHandlers {
  onFocus(t: Task): void
  onEdit(t: Task): void
  onRecord(t: Task): void
  onReplan(c: Commitment): void
}
export function Today({
  handlers,
  onAdd,
  onCapture,
  onEmergency,
  onReview,
  onOverwhelmed,
}: {
  handlers: TaskHandlers
  onAdd(): void
  onCapture(): void
  onEmergency(): void
  onReview(): void
  onOverwhelmed(): void
}) {
  const { state, today, change, saving } = useWorkspace()
  const [capacity, setCapacity] = useState(false)
  const [minutes, setMinutes] = useState('180')
  const [fullDay, setFullDay] = useState(
    () => sessionStorage.getItem('focus.today.view') === 'full',
  )
  const [deck, setDeck] = useState(false)
  function setView(full: boolean) {
    setFullDay(full)
    sessionStorage.setItem('focus.today.view', full ? 'full' : 'calm')
  }
  const routinesDue = dueRoutines(state, today).length
  useEffect(() => {
    // Routines are the user's own standing choice, so they join the plan on their days.
    if (routinesDue && !saving)
      void change(
        (s) => void addDueRoutines(s, today),
        routinesDue === 1 ? 'Routine added to today' : 'Routines added to today',
      )
  }, [routinesDue, saving, today, change])
  const summary = planSummary(state, today)
  const pending = summary.pending.filter(
    (c) => !state.tasks.find((t) => t.id === c.task_id)?.is_emergency,
  )
  const emergencies = summary.pending.filter(
    (c) => state.tasks.find((t) => t.id === c.task_id)?.is_emergency,
  )
  const completed = summary.commitments.filter((c) => c.status === 'completed')
  const older = state.commitments.filter(
    (c) =>
      c.status === 'planned' &&
      state.plans.some((p) => p.id === c.plan_id && p.date < today) &&
      state.tasks.some((t) => t.id === c.task_id && t.status === 'active'),
  )
  const paused = state.goals.filter(
    (g) => g.status === 'paused' && g.resume_date && g.resume_date <= today,
  )
  const waiting = state.tasks.filter(
    (t) => t.status === 'waiting' && t.follow_up_date && t.follow_up_date <= today,
  )
  const inboxCount = state.inbox.filter((i) => i.status === 'unprocessed').length
  const card = (c: Commitment) => {
    const task = state.tasks.find((t) => t.id === c.task_id)
    if (!task) return null
    return (
      <TaskCard
        key={c.id}
        task={task}
        commitment={c}
        {...handlers}
        onMove={(direction) =>
          void change((s) => {
            const items = s.commitments
              .filter((x) => x.plan_id === c.plan_id && x.status === 'planned')
              .sort((a, b) => a.position - b.position)
            const i = items.findIndex((x) => x.id === c.id)
            const next = i + direction
            if (next >= 0 && next < items.length) [items[i], items[next]] = [items[next], items[i]]
            items.forEach((item, index) => {
              item.position = index
            })
          }, 'Order updated')
        }
      />
    )
  }
  if (!fullDay)
    return (
      <CalmToday
        handlers={handlers}
        onAdd={onAdd}
        onCapture={onCapture}
        onEmergency={onEmergency}
        onReview={onReview}
        onOverwhelmed={onOverwhelmed}
        onSeeDay={() => setView(true)}
      />
    )
  return (
    <>
      <PageHeading
        eyebrow={dateLabel(today)}
        title={
          state.preferences.name
            ? `Today’s plan, ${state.preferences.name.split(' ')[0]}`
            : 'Today’s plan'
        }
        description="Everything you picked for today, in order. The top one is next."
      >
        <Button variant="ghost" onClick={() => setView(false)}>
          Show next action only
        </Button>
        <Button variant="outline" onClick={onAdd}>
          <Plus size={15} /> Add an action
        </Button>
      </PageHeading>
      {older.length > 0 && (
        <div className="notice-panel">
          {older.length} unfinished {older.length === 1 ? 'commitment is' : 'commitments are'}{' '}
          waiting for a decision from an earlier day.{' '}
          <button className="text-link" onClick={onReview}>
            Review them <ArrowRight size={13} />
          </button>
        </div>
      )}
      {(paused.length > 0 || waiting.length > 0) && (
        <div className="notice-panel">
          {paused.map((g) => (
            <p key={g.id}>
              You set “{g.title}” to come back around now. You can turn it back on from Goals.
            </p>
          ))}
          {waiting.map((t) => (
            <button key={t.id} className="text-link" onClick={() => handlers.onEdit(t)}>
              Check in on {t.title}
            </button>
          ))}
        </div>
      )}
      <div className="today-grid">
        <div>
          {summary.overCapacity && (
            <div className="warning">
              Planned: {minutesLabel(summary.remainingWork)}. Available:{' '}
              {minutesLabel(summary.remainingCapacity)}. You can keep this plan, give an action
              fewer minutes, or move something.
            </div>
          )}
          <SectionHeading title="Planned" meta={`${pending.length} left`}>
            <TextLink onClick={() => setDeck(true)}>Pick actions for today</TextLink>
          </SectionHeading>
          <div className="task-list">
            {pending.length ? (
              pending.map(card)
            ) : (
              <Empty
                title="Nothing planned yet"
                body="Pick from your existing actions, or add a new one."
              >
                <Button size="sm" onClick={() => setDeck(true)}>
                  Pick actions for today
                </Button>
              </Empty>
            )}
          </div>
          {emergencies.length > 0 && (
            <div className="section-space">
              <SectionHeading title="Urgent" meta="Added during the day" />
              <div className="task-list">{emergencies.map(card)}</div>
            </div>
          )}
          {completed.length > 0 && (
            <div className="section-space">
              <SectionHeading title="Done today" meta={`${completed.length} completed`} />
              <div className="task-list">{completed.map(card)}</div>
            </div>
          )}
          <button className="capture-prompt" onClick={onCapture}>
            <span>
              <Plus size={14} className="inline mr-2" /> Write down a thought. It goes to Ideas, not
              your plan.
            </span>
            <span className="keyboard-hint">N</span>
          </button>
        </div>
        <aside className="today-aside">
          <div className="side-panel">
            <div className="flex items-center justify-between">
              <h3 className="!mb-0">Time today</h3>
              <Sun size={16} className="muted" />
            </div>
            <div className="capacity-value">{minutesLabel(summary.remainingCapacity)}</div>
            <div className="capacity-caption">
              free, out of {minutesLabel(summary.plan?.available_minutes ?? 180)} you set aside
            </div>
            <div className="capacity-bar">
              <span
                style={{
                  width: `${Math.min(100, (summary.remainingWork / Math.max(1, summary.remainingCapacity)) * 100)}%`,
                }}
              />
            </div>
            <p>
              {minutesLabel(summary.remainingWork)} still planned
              {summary.unknownEstimates ? ` · ${summary.unknownEstimates} without an estimate` : ''}
            </p>
            <TextLink
              onClick={() => {
                setMinutes(String(summary.plan?.available_minutes ?? 180))
                setCapacity(true)
              }}
            >
              Adjust available time
            </TextLink>
            <div className="divider !my-4" />
            <p>Energy today</p>
            <div className="energy-options">
              {(['low', 'steady', 'high'] as Energy[]).map((e) => (
                <button
                  key={e}
                  disabled={saving}
                  className={(summary.plan?.energy ?? 'steady') === e ? 'selected' : ''}
                  onClick={() =>
                    void change((s) => {
                      ensurePlan(s, today).energy = e
                    }, 'Energy updated')
                  }
                >
                  {e === 'low' ? 'Low' : e === 'steady' ? 'Steady' : 'High'}
                </button>
              ))}
            </div>
          </div>
          <div className="side-panel">
            <h3 className="flex items-center gap-2">
              <Zap size={15} /> Something urgent?
            </h3>
            <p>Add it to today. You choose which planned actions move.</p>
            <TextLink onClick={onEmergency}>Add urgent work</TextLink>
          </div>
          <div className="side-panel">
            <h3 className="flex items-center gap-2">
              <BookOpen size={15} /> End of day
            </h3>
            <p>See what got done and decide what happens to the rest.</p>
            <TextLink onClick={onReview}>Review the day</TextLink>
          </div>
          <div className="quiet-note">
            <Clock3 size={15} />
            <div>
              {inboxCount
                ? `${inboxCount} ${inboxCount === 1 ? 'idea' : 'ideas'} not sorted yet. Sorting is optional.`
                : 'No unsorted ideas.'}
            </div>
          </div>
          <button className="button subtle small" onClick={onOverwhelmed}>
            <Leaf size={14} /> I’m overwhelmed
          </button>
        </aside>
      </div>
      {deck && <DayDeck onClose={() => setDeck(false)} onAdd={onAdd} />}
      {capacity && (
        <Modal
          title="Time available today"
          subtitle="Minutes you can spend on planned actions today."
          onClose={() => setCapacity(false)}
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault()
              if (
                await change((s) => {
                  ensurePlan(s, today).available_minutes = Number(minutes)
                }, 'Available time updated')
              )
                setCapacity(false)
            }}
          >
            <Field label="Available minutes today">
              <input
                autoFocus
                type="number"
                required
                min={0}
                max={1440}
                value={minutes}
                onChange={(e) => setMinutes(e.target.value)}
              />
            </Field>
            <div className="form-actions">
              <button className="button" disabled={saving}>
                Save available time
              </button>
            </div>
          </form>
        </Modal>
      )}
    </>
  )
}
