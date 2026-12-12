import { Bar, Button, Chip } from './ui.jsx'
import { fmtClock, fmtUTC, STATUS } from '../labels.js'

function Gauge({ label, value, max, min, unit, rateChip }) {
  const low = value <= min + 20
  return (
    <div className="min-w-[150px] flex-1">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-[10px] tracking-widest text-dim uppercase">{label}</span>
        <span className={`num text-sm font-bold ${low ? 'text-bad' : 'text-ink'}`}>
          {value}
          <span className="text-[10px] text-dim font-normal">/{max} {unit}</span>
        </span>
      </div>
      <div className="mt-1">
        <Bar value={value} max={max} marker={min} colorClass={low ? 'bg-bad' : 'bg-info/80'} />
      </div>
      <div className="mt-1 flex items-center justify-between">
        <span className="text-[9px] text-dim num">min reserve {min}</span>
        {rateChip}
      </div>
    </div>
  )
}

export default function Header({ data, onReset, onDepart, busy }) {
  if (!data) return null
  const mission = data.mission
  const res = data.resources
  const readiness = data.readiness
  const ready = readiness.ready
  const elapsed = mission.elapsed_min
  const windowPct = Math.min(100, (elapsed / mission.departure_deadline_min) * 100)
  const lifeNominal = data.station_status.modules.find((m) => m.id === 'life')?.status === 'nominal'
  const o2Rate = lifeNominal ? res.oxygen_rate_restored_per_min : res.oxygen_rate_faulted_per_min
  const critical = data.station_status.modules.filter((m) => m.status === 'critical')

  return (
    <header className="px-4 pt-4">
      <div className="rounded-xl border border-edge bg-panel/90 backdrop-blur-sm px-5 py-4">
        <div className="flex flex-wrap items-start gap-x-6 gap-y-4">
          {/* Title block */}
          <div className="min-w-[280px] flex-1">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-bad blink" />
              <h1 className="text-lg font-bold tracking-[0.18em] text-ink">
                AURORA-26 <span className="text-gold">// MISSION: HOME FOR CHRISTMAS</span>
              </h1>
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              <Chip className="border-edge2 bg-panel2 text-mute">STATION {data.station_status.station}</Chip>
              <Chip className="border-edge2 bg-panel2 text-mute">AI CORE {data.station_status.ai_core}</Chip>
              <Chip className={ready ? 'border-good/50 bg-good/10 text-good' : 'border-warn/50 bg-warn/10 text-warn'}>
                {ready ? 'RETURN READY' : `${readiness.failed_checks.length} DEPARTURE BLOCKER${readiness.failed_checks.length > 1 ? 'S' : ''}`}
              </Chip>
              {critical.length > 0 &&
                critical.map((m) => (
                  <Chip key={m.id} className={`${STATUS.critical.chip}`} title={m.id}>
                    ⚠ {m.id.toUpperCase()} CRITICAL
                  </Chip>
                ))}
            </div>
          </div>

          {/* Sim clock */}
          {(() => {
            const clock = fmtClock(data.station_status.sim_time) // "2026-12-24 22:00:00"
            return (
              <div className="num">
                <p className="text-[10px] tracking-widest text-dim uppercase">Simulated UTC · {clock.slice(0, 10)}</p>
                <p className="text-2xl font-bold text-goldsoft leading-tight">
                  {clock.slice(11, 16)}
                  <span className="text-dim text-lg blink">:</span>
                  {clock.slice(17)}
                </p>
                <p className="text-[11px] text-mute">
                  arrival deadline <span className="text-good">{fmtUTC(mission.arrival_deadline)}</span>
                </p>
                <p className="text-[11px] text-dim">
                  T+{elapsed} min · departure window closes T+{mission.departure_deadline_min} ({mission.departure_deadline_min - elapsed} min left)
                </p>
              </div>
            )
          })()}

          {/* Gauges */}
          <div className="flex gap-5 flex-1 min-w-[320px]">
              <Gauge

                label="Station Energy"

                value={res.energy_units}

                max={data.mission_settings?.energy ?? 220}

                min={res.minimum_energy_at_departure}

                unit="u"

              />
            <Gauge
              label="Oxygen"
              value={res.oxygen_units}
              max={data.mission_settings?.oxygen ?? 460}
              min={res.minimum_oxygen_at_departure}
              unit="u"
              rateChip={
                <Chip className={lifeNominal ? 'border-good/40 bg-good/10 text-good' : 'border-bad/40 bg-bad/10 text-bad'}>
                  {o2Rate}/min {lifeNominal ? 'RESTORED' : 'FAULTED'}
                </Chip>
              }
            />
          </div>

          {/* Actions */}
          <div className="flex flex-col gap-2 min-w-[190px]">
            <Button kind="danger" onClick={onReset} disabled={busy} title="Reset the mission to its initial state">
              ⟳ Reset Mission
            </Button>
            <Button
              kind="good"
              onClick={onDepart}
              disabled={busy || !ready || mission.departed}
              className={ready && !mission.departed ? 'glow-ready' : ''}
              title={
                mission.departed
                  ? 'Capsule already departed'
                  : ready
                    ? 'All checks green — authorize departure to Earth'
                    : `Blocked by: ${readiness.failed_checks.join(', ')}`
              }
            >
              {mission.departed ? '✓ Departed' : ready ? '⏏ Authorize Departure' : `⏏ Depart (${readiness.failed_checks.length} blockers)`}
            </Button>
          </div>
        </div>

        {/* elapsed / 360 progress bar */}
        <div className="mt-4">
          <div className="flex justify-between text-[10px] text-dim num mb-1">
            <span>MISSION ELAPSED {elapsed} / {mission.departure_deadline_min} MIN</span>
            <span>{Math.round(windowPct)}% OF DEPARTURE WINDOW</span>
          </div>
          <Bar value={elapsed} max={mission.departure_deadline_min} colorClass={windowPct > 85 ? 'bg-bad' : windowPct > 60 ? 'bg-warn' : 'bg-gold'} height="h-2.5" />
        </div>
      </div>
    </header>
  )
}
