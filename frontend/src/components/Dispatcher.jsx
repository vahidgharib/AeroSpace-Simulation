import { useEffect, useState } from 'react'
import { Button, Chip, Stat, Violations } from './ui.jsx'
import { actionName } from '../labels.js'
import { api } from '../api.js'

export default function Dispatcher({ data, busy, onExecuted, prefill }) {
  const [botId, setBotId] = useState('spark')
  const [actionId, setActionId] = useState('')
  const [preview, setPreview] = useState(null)
  const [previewing, setPreviewing] = useState(false)
  const [executing, setExecuting] = useState(false)

  // External prefill (clicking a task chip on a robot card)
  useEffect(() => {
    if (prefill) {
      setBotId(prefill.botId)
      setActionId(prefill.actionId)
      setPreview(null)
    }
  }, [prefill])

  const task = data.tasks.find((t) => t.action_id === actionId)
  const bot = data.robots.bots.find((b) => b.id === botId)

  const doPreview = async () => {
    if (!actionId) return
    setPreviewing(true)
    try {
      const res = await api.validateAction(botId, actionId)
      setPreview(res)
    } catch (e) {
      setPreview({ ok: false, violations: [{ code: 'INVALID_COMMAND', message: e.message }] })
    }
    setPreviewing(false)
  }

  const doExecute = async () => {
    if (!actionId) return
    setExecuting(true)
    try {
      const res = await api.executeAction(botId, actionId)
      if (res.ok) {
        setPreview(null)
        setActionId('')
      } else {
        setPreview({ ok: false, violations: res.result.violations })
      }
      onExecuted(res)
    } catch (e) {
      setPreview({ ok: false, violations: [{ code: 'INVALID_COMMAND', message: e.message }] })
    }
    setExecuting(false)
  }

  const handlePreviewKey = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') doPreview()
  }

  return (
    <div onKeyDown={handlePreviewKey}>
      <div className="flex flex-wrap gap-3 items-end">
        <label className="flex-1 min-w-[160px]">
          <span className="text-[10px] tracking-widest text-dim uppercase block mb-1">Robot</span>
          <select
            value={botId}
            onChange={(e) => { setBotId(e.target.value); setPreview(null) }}
            className="w-full rounded-lg border border-edge2 bg-panel2 px-3 py-2 text-sm text-ink num"
          >
            {data.robots.bots.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name} · {b.skills.join('/')} · {b.battery_units}u
              </option>
            ))}
          </select>
        </label>
        <label className="flex-[2] min-w-[240px]">
          <span className="text-[10px] tracking-widest text-dim uppercase block mb-1">Task</span>
          <select
            value={actionId}
            onChange={(e) => { setActionId(e.target.value); setPreview(null) }}
            className="w-full rounded-lg border border-edge2 bg-panel2 px-3 py-2 text-sm text-ink"
          >
            <option value="">— select a task —</option>
            {data.tasks.map((t) => (
              <option key={t.action_id} value={t.action_id} disabled={t.executable_now === false && !t.capable_bots.includes(botId)}>
                {t.executable_now ? '▸' : '✕'} {actionName(t.action_id)} ({t.capable_bots.join('/')})
              </option>
            ))}
          </select>
        </label>
        <div className="flex gap-2">
          <Button onClick={doPreview} disabled={!actionId || previewing} kind="primary">
            {previewing ? '…' : 'Preview / Validate'}
          </Button>
          <Button onClick={doExecute} disabled={!actionId || executing || busy} kind="good" title="Execute this single command on the live station">
            {executing ? '…' : 'Execute'}
          </Button>
        </div>
      </div>

      {task && bot && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Chip className="border-edge2 bg-panel2 text-mute">{task.required_skill}</Chip>
          <Chip className="border-edge2 bg-panel2 text-mute">{task.duration_min} min</Chip>
          <Chip className="border-edge2 bg-panel2 text-mute">⚡{task.energy_cost}</Chip>
          <Chip className="border-edge2 bg-panel2 text-mute">🔋{task.battery_cost}</Chip>
          {Object.entries(task.parts_required).map(([p, n]) => (
            <Chip key={p} className="border-edge2 bg-panel2 text-mute">{p.replace('part_', '')}×{n}</Chip>
          ))}
          {task.blocked_by.length > 0 && (
            <span className="text-[11px] text-warn num">blocked: {task.blocked_by.join(', ')}</span>
          )}
          <span className="text-[11px] text-dim">
            capable bots: {task.capable_bots.join(', ') || 'none'}
          </span>
        </div>
      )}

      {preview && preview.ok && (
        <div className="mt-3 rounded-lg border border-good/40 bg-good/5 px-3 py-2.5">
          <p className="text-xs font-semibold text-good tracking-wide">
            ✓ Valid — safe to execute as {bot?.name.toUpperCase()} at T+{data.mission.elapsed_min} min.
          </p>
          <div className="mt-2 grid grid-cols-2 sm:grid-cols-4 gap-2">
            <Stat label="Duration" value={`${task?.duration_min ?? '—'} min`} />
            <Stat label="Energy cost" value={`-${task?.energy_cost ?? '—'}`} tone="text-info" />
            <Stat label="Battery cost" value={`-${task?.battery_cost ?? '—'}`} tone="text-info" />
            <Stat label="O₂ burn est." value={`-${(task?.duration_min ?? 0) * (data.station_status.modules.find((m) => m.id === 'life')?.status === 'nominal' ? data.resources.oxygen_rate_restored_per_min : data.resources.oxygen_rate_faulted_per_min)}`} tone="text-info" />
          </div>
        </div>
      )}
      {!preview?.ok && <Violations violations={preview?.violations} />}
    </div>
  )
}
