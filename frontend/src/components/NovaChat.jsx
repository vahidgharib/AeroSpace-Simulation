import { useEffect, useRef, useState } from 'react'
import { Button, Chip } from './ui.jsx'
import { fmtMin, fmtUTC, OBJECTIVE_LABELS } from '../labels.js'
import { api } from '../api.js'

const QUICK_PROMPTS = [
  'Diagnose critical faults',
  'Compare fastest and energy-efficient plans and recommend one',
  "Why can't we depart yet?",
  'Propose fastest safe plan',
]

export default function NovaChat({ data, onLoadPlan }) {

  const [messages, setMessages] = useState([
    {
      role: 'nova',
      text: 'NOVA online. Ask about faults, strategies or repair plans. You remain in command.',
    },
  ])

  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [loadingPlan, setLoadingPlan] = useState(false)

  const scroller = useRef(null)
  const sending = useRef(false)
  const loading = useRef(false)

  useEffect(() => {
    scroller.current?.scrollTo({
      top: scroller.current.scrollHeight,
      behavior: 'smooth'
    })
  }, [messages, busy])


  // Send user message to NOVA

  async function send(text = input) {

    const msg = text.trim()

    if (!msg || sending.current) return

    sending.current = true

    setInput('')
    setBusy(true)

    setMessages(m => [
      ...m,
      {
        role: 'user',
        text: msg
      }
    ])

    try {

      const res = await api.novaChat(msg)

      setMessages(m => [
        ...m,
        {
          role: 'nova',
          text: res.reply,
          result: res
        }
      ])

    } catch (e) {

      setMessages(m => [
        ...m,
        {
          role: 'nova',
          text: `Connection error: ${e.message}`
        }
      ])

    } finally {

      sending.current = false
      setBusy(false)

    }
  }


  // Transfer suggested plan to CSP optimizer

  async function loadPlan(plan, key) {

    if (loading.current || !plan.commands?.length) return

    loading.current = true
    setLoadingPlan(true)

    try {

      await onLoadPlan(plan, key)

    } finally {

      loading.current = false
      setLoadingPlan(false)

    }
  }


  return (

    <div className="flex flex-col">

      {/* Conversation history */}

      <div
        ref={scroller}
        className="space-y-3 max-h-[520px] overflow-y-auto pr-1"
      >

        {messages.map((m, i) => {

          const r = m.result

          const plans = r?.available_plans || []

          const stale =
            r?.revision != null &&
            r.revision !== data.revision

          return (

            <div
              key={i}
              className={`flex ${
                m.role === 'user'
                  ? 'justify-end'
                  : 'justify-start'
              }`}
            >

              <div
                className={`max-w-[98%] min-w-0 break-words rounded-xl border px-3 py-2 text-xs leading-relaxed ${
                  m.role === 'user'
                    ? 'bg-info/15 border-info/30 text-ink'
                    : 'bg-panel2/80 border-edge2 text-mute'
                }`}
              >

                {/* NOVA identity */}

                {m.role === 'nova' && (

                  <div className="flex flex-wrap items-center gap-2 mb-1">

                    <span className="text-gold font-bold tracking-widest">
                      ✦ NOVA
                    </span>

                    {r?.source && (

                      <Chip className="border-good/40 text-good">
                        {r.source.toUpperCase()}
                      </Chip>

                    )}

                  </div>

                )}


                {/* LLM generated explanation */}

                <p className="whitespace-pre-wrap">
                  {m.text}
                </p>


                {/* Warnings */}

                {r?.warnings?.length > 0 && (

                  <div className="mt-2 text-warn space-y-1">

                    {r.warnings.map((w, j) => (

                      <p key={j}>
                        ⚠ {w}
                      </p>

                    ))}

                  </div>

                )}


                {/* All computational plan previews */}

                {plans.map(p => {

                  const selected =
                    p.preview_id === r.suggested_plan?.preview_id

                  return (

                    <div
                      key={p.preview_id}
                      className="mt-2 rounded-lg border border-gold/40 bg-gold/5 p-2"
                    >

                      <p className="text-gold font-semibold">

                        {p.preview_id} ·
                        {' '}
                        {OBJECTIVE_LABELS[p.objective] || p.objective}

                        {selected ? ' · Recommended' : ''}

                      </p>


                      <p className="num">

                        {fmtMin(p.total_duration_minutes)}
                        {' · '}
                        {p.commands.length} steps

                      </p>


                      <p className="num">

                        Energy left: {p.remaining_energy}
                        {' · '}
                        O₂ left: {p.remaining_oxygen}

                      </p>


                      <p className="num">

                        Used: E {p.energy_consumed}
                        {' · '}
                        O₂ {p.oxygen_consumed}
                        {' · '}
                        BAT {p.battery_consumed}

                      </p>


                      <p className="num">

                        Arrival if ready:
                        {' '}
                        {fmtUTC(p.projected_arrival_utc)}

                      </p>


                      <p
                        className={
                          p.projected_return_ready
                            ? 'text-good'
                            : 'text-warn'
                        }
                      >

                        {p.projected_return_ready
                          ? 'Return-ready preview'
                          : 'Partial plan — not return-ready'}

                      </p>


                      {p.commands.length > 0 && (

                        <Button

                          kind="good"

                          className="mt-2 w-full"

                          disabled={
                            busy ||
                            loadingPlan ||
                            stale ||
                            data.station_status.departed
                          }

                          onClick={() =>
                            loadPlan(p, `${i}:${p.preview_id}`)
                          }

                        >

                          {stale
                            ? 'Mission changed — ask again'
                            : 'Load into optimizer preview'}

                        </Button>

                      )}

                    </div>

                  )

                })}


                {/* Planning attempts */}

                {r && (

                  <p className="mt-2 text-dim num">

                    Planning attempts:
                    {' '}
                    {r.planning_attempts_used}/
                    {r.max_planning_attempts}

                  </p>

                )}


                {/* Agentic tool feedback */}

                {r?.tool_trace?.length > 0 && (

                  <details className="mt-1 text-dim">

                    <summary className="cursor-pointer text-info">

                      Tool calls & feedback

                    </summary>

                    {r.tool_trace.map((t, j) => (

                      <p key={j} className="num mt-1">

                        {t.tool} → {t.status}

                        {t.violations.length
                          ? ` (${t.violations.join(', ')})`
                          : ''}

                      </p>

                    ))}

                  </details>

                )}

              </div>

            </div>

          )

        })}


        {busy && (

          <p className="text-gold blink text-xs">

            ✦ NOVA is analyzing…

          </p>

        )}

      </div>


      {/* Quick questions */}

      <div className="mt-3 flex flex-wrap gap-1.5">

        {QUICK_PROMPTS.map(p => (

          <button

            key={p}

            type="button"

            disabled={busy}

            onClick={() => send(p)}

            className="rounded-full border border-edge2 px-2 py-1 text-[10px] text-mute hover:text-gold disabled:opacity-40"

          >

            {p}

          </button>

        ))}

      </div>


      {/* User input */}

      <form

        className="mt-2 flex gap-2"

        onSubmit={e => {

          e.preventDefault()
          send()

        }}

      >

        <input

          value={input}

          onChange={e => setInput(e.target.value)}

          maxLength={4000}

          placeholder="Ask NOVA…"

          className="min-w-0 flex-1 rounded-lg border border-edge2 bg-panel2 px-3 py-2 text-xs text-ink"

        />

        <button

          type="submit"

          disabled={busy || !input.trim()}

          className="rounded-lg border border-gold/50 bg-gold/10 px-3 py-2 text-xs text-gold disabled:opacity-40"

        >

          Send

        </button>

      </form>


      <p className="mt-2 text-[10px] text-dim">

        Plans are simulations. Review and approve them in the optimizer.
        Each question is independent.

      </p>

    </div>

  )

}