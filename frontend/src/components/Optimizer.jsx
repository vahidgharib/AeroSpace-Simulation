import { useState } from 'react'
import { Button, Chip, Stat, Violations } from './ui.jsx'
import { actionName, fmtMin, fmtUTC, OBJECTIVE_LABELS } from '../labels.js'
import { fromOptimizer } from '../planPreview.js'
import { api } from '../api.js'


// ==========================================
// REPAIR PLAN TIMELINE
// ==========================================

function Timeline({ steps }) {

  return (

    <div className="mt-3 rounded-lg border border-edge overflow-x-auto">

      <table className="w-full text-[11px] num min-w-[560px]">

        <thead>

          <tr className="bg-panel2/80 text-dim tracking-wider">

            <th className="text-left px-2 py-1.5 font-medium">#</th>
            <th className="text-left px-2 py-1.5 font-medium">BOT</th>
            <th className="text-left px-2 py-1.5 font-medium">ACTION</th>
            <th className="text-right px-2 py-1.5 font-medium">MIN</th>
            <th className="text-right px-2 py-1.5 font-medium">E</th>
            <th className="text-right px-2 py-1.5 font-medium">O₂</th>
            <th className="text-right px-2 py-1.5 font-medium">BAT</th>
            <th className="text-right px-2 py-1.5 font-medium">T+</th>
            <th className="text-left px-2 py-1.5 font-medium">RESULT</th>

          </tr>

        </thead>

        <tbody>

          {steps.map((s, i) => (

            <tr

              key={i}

              className={`border-t border-edge/60 ${
                s.ok === false
                  ? 'bg-bad/5'
                  : i % 2
                    ? 'bg-panel2/30'
                    : ''
              }`}

            >

              <td className="px-2 py-1.5 text-dim">
                {i + 1}
              </td>

              <td className="px-2 py-1.5 text-mute uppercase">
                {s.cmd.bot_id}
              </td>

              <td className="px-2 py-1.5 text-ink">
                {actionName(s.cmd.action_id)}
              </td>

              <td className="px-2 py-1.5 text-right text-mute">
                {s.applied?.duration_min ?? '—'}
              </td>

              <td className="px-2 py-1.5 text-right text-info">
                {s.applied ? `-${s.applied.energy_used}` : '—'}
              </td>

              <td className="px-2 py-1.5 text-right text-info">
                {s.applied ? `-${s.applied.oxygen_used}` : '—'}
              </td>

              <td className="px-2 py-1.5 text-right text-info">
                {s.applied ? `-${s.applied.battery_used}` : '—'}
              </td>

              <td className="px-2 py-1.5 text-right text-goldsoft">
                {s.applied?.elapsed_min ?? '—'}
              </td>

              <td className="px-2 py-1.5">

                {s.ok ? (

                  <span className="text-good">

                    {Object.keys(s.applied?.module_updates || {}).length > 0

                      ? `→ ${Object.entries(s.applied.module_updates)
                          .map(([m, v]) => `${m}:${v}`)
                          .join(', ')}`

                      : 'ok'}

                  </span>

                ) : (

                  <span className="text-bad">
                    {s.violations?.[0]?.code || 'invalid'}
                  </span>

                )}

              </td>

            </tr>

          ))}

        </tbody>

      </table>

    </div>

  )
}


// ==========================================
// CSP OPTIMIZER
// ==========================================

export default function Optimizer({
  data,
  plan,
  setPlan,
  busy,
  onExecuted,
  showToast
}) {

  const [objective, setObjective] =
    useState('fastest')

  const [repairComms, setRepairComms] =
    useState(false)

  const [optimizing, setOptimizing] =
    useState(false)

  const [executing, setExecuting] =
    useState(false)

  const departed = data.station_status.departed


  // Request CSP optimization

  const optimize = async () => {

    setOptimizing(true)

    try {

      const res = await api.optimize(
        objective,
        repairComms
      )

      setPlan(
        fromOptimizer(
          res,
          objective,
          repairComms
        )
      )

    } catch (e) {

      showToast(
        'bad',
        'Optimizer failed: ' + e.message
      )

    }

    setOptimizing(false)
  }


  // Human-in-the-loop approval

  const approve = async () => {

    if (
      !plan?.ok ||
      !plan.commands?.length ||
      plan.revision !== data.revision
    ) return

    const ok = window.confirm(

      `Approve & execute ${plan.commands.length} step(s) on the LIVE station?\n\n` +

      `Source: ${
        plan.source === 'nova'
          ? 'NOVA suggested plan'
          : 'CSP optimizer'
      }\n` +

      `Duration: ${fmtMin(plan.summary?.duration)}\n` +

      `Arrival: ${fmtUTC(plan.summary?.arriveUtc)}\n\n` +

      'This mutates mission state and cannot be undone (except via Reset Mission).'

    )

    if (!ok) return

    setExecuting(true)

    try {

      const res = await api.executePlan(
        plan.commands,
        plan.revision
      )

      if (res.ok) {

        setPlan(null)

        showToast(
          'good',
          `Plan approved & executed — ${res.executed.length} step(s) applied. Departure checks updated.`
        )

      } else {

        setPlan({
          ...plan,
          ok: false,
          violations: res.violations
        })

        showToast(
          'bad',
          'Plan rejected before execution — no state was mutated.'
        )

      }

      onExecuted(res)

    } catch (e) {

      showToast(
        'bad',
        'Execution failed: ' + e.message
      )

    }

    setExecuting(false)
  }


  const summary = plan?.summary

  const feasible = plan?.ok === true

  const sourceLabel =

    plan?.source === 'nova'

      ? 'NOVA SUGGESTED PREVIEW'

      : plan?.source === 'custom'

        ? 'CUSTOM PREVIEW'

        : 'OPTIMIZER PREVIEW'


  return (

    <div>

      {/* Optimization controls */}

      <div className="flex flex-wrap items-end gap-3">

        <label className="min-w-[190px]">

          <span className="text-[10px] tracking-widest text-dim uppercase block mb-1">

            Objective

          </span>

          <select

            value={objective}

            onChange={e => setObjective(e.target.value)}

            disabled={departed || optimizing}

            className="w-full rounded-lg border border-edge2 bg-panel2 px-3 py-2 text-sm text-ink"

          >

            {Object.entries(OBJECTIVE_LABELS).map(([k, v]) => (

              <option key={k} value={k}>
                {v}
              </option>

            ))}

          </select>

        </label>


        <label className="flex items-center gap-2 cursor-pointer select-none rounded-lg border border-edge2 bg-panel2 px-3 py-2.5 hover:border-gold/50 transition-colors">

          <input

            type="checkbox"

            checked={repairComms}

            onChange={e => setRepairComms(e.target.checked)}

            disabled={departed || optimizing}

            className="accent-[#F6B94D] w-3.5 h-3.5"

          />

          <span className="text-xs text-mute">

            Repair Comms

            {' '}

            <span className="text-dim">
              (optional)
            </span>

          </span>

        </label>


        <Button

          onClick={optimize}

          disabled={departed || optimizing || busy}

          kind="primary"

        >

          {optimizing
            ? 'Solving CSP…'
            : '⚡ Optimize Plan (preview)'}

        </Button>


        {plan && (

          <Button

            onClick={() => setPlan(null)}

            disabled={executing}

            title="Discard the preview without touching the station"

          >

            Clear preview

          </Button>

        )}


        {plan && (

          <Chip

            className={
              feasible
                ? 'border-gold/50 bg-gold/10 text-gold'
                : 'border-bad/40 bg-bad/10 text-bad'
            }

          >

            {sourceLabel} — LIVE STATE UNTOUCHED

          </Chip>

        )}

      </div>


      {departed && (

        <p className="mt-3 text-xs text-good">

          Mission complete — the capsule has departed.
          Reset to plan a new run.

        </p>

      )}


      {/* Computational plan preview */}

      {plan && feasible && summary && (

        <div className="mt-4">

          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">

            <Stat

              label="Projected duration"

              value={fmtMin(summary.duration)}

              sub={`${plan.commands.length} steps`}

            />

            <Stat

              label="Departure UTC"

              value={fmtUTC(summary.departUtc).replace(' UTC', '')}

              sub="after last repair step"

              tone="text-goldsoft"

            />

            <Stat

              label="Arrival UTC"

              value={fmtUTC(summary.arriveUtc).replace(' UTC', '')}

              sub="christmas deadline 06:00Z"

              tone="text-good"

            />

            <Stat

              label="Time buffer"

              value={`${summary.buffer} min`}

              sub="to departure deadline"

            />

            <Stat

              label="Energy left"

              value={summary.energy}

              sub="min 30 at departure"

              tone={
                summary.energy < 45
                  ? 'text-warn'
                  : 'text-ink'
              }

            />

            <Stat

              label="Oxygen left"

              value={summary.oxygen}

              sub="min 60 at departure"

              tone={
                summary.oxygen < 90
                  ? 'text-warn'
                  : 'text-ink'
              }

            />

            <Stat

              label="Batteries left"

              value={Object.entries(summary.battery || {})
                .map(([k, v]) => `${k.slice(0, 2).toUpperCase()} ${v}`)
                .join(' · ')}

              sub="SPARK · PATCH · SCOUT"

            />

            {summary.parts && Object.keys(summary.parts).length > 0 && (

              <Stat

                label="Parts consumed"

                value={Object.entries(summary.parts)
                  .map(([k, v]) => `${k.replace('part_', '')}×${v}`)
                  .join(', ')}

              />

            )}

          </div>


          {/* Stale or partial plan warning */}

          <p className="mt-2 text-xs text-warn">

            {plan.revision !== data.revision

              ? 'Mission changed — generate a fresh preview.'

              : plan.projectedReturnReady === false

                ? 'Valid partial plan — departure is not ready.'

                : ''}

          </p>


          <Timeline steps={plan.steps || []} />


          {/* Explicit human approval */}

          <div className="mt-3 flex items-center gap-3 flex-wrap">

            <Button

              onClick={approve}

              disabled={
                executing ||
                optimizing ||
                departed ||
                !plan.commands?.length ||
                plan.revision !== data.revision
              }

              kind="good"

              className="text-sm px-4 py-2"

            >

              {executing

                ? 'Executing…'

                : '✓ Approve & Execute Plan'}

            </Button>


            <span className="text-[11px] text-dim">

              Executes all {plan.commands?.length ?? 0} steps sequentially
              on the live station — only on your explicit approval.

            </span>

          </div>

        </div>

      )}


      {/* Constraint violations */}

      {plan && !feasible && (

        <Violations violations={plan.violations} />

      )}


      {/* CSP search statistics */}

      {summary?.stats && (

        <p className="mt-2 text-[10px] num text-dim">

          CSP search: {summary.stats.nodes_explored} nodes explored
          {' · '}
          {summary.stats.feasible_plans_found} feasible plan(s)
          {' · '}
          exact DFS + backtracking

        </p>

      )}

    </div>

  )

}