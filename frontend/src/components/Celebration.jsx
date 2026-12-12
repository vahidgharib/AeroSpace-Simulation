import { useMemo } from 'react'
import { Button } from './ui.jsx'
import { fmtUTC } from '../labels.js'

function Snow() {
  const flakes = useMemo(
    () =>
      Array.from({ length: 26 }, (_, i) => ({
        id: i,
        left: Math.random() * 100,
        dur: 6 + Math.random() * 7,
        delay: Math.random() * 8,
        size: 8 + Math.random() * 8,
        char: ['❄', '❅', '❆'][i % 3],
      })),
    [],
  )
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
      {flakes.map((f) => (
        <span
          key={f.id}
          className="snowflake"
          style={{ left: `${f.left}%`, '--dur': `${f.dur}s`, '--delay': `${f.delay}s`, fontSize: f.size }}
        >
          {f.char}
        </span>
      ))}
    </div>
  )
}

export default function Celebration({ data, onReset }) {
  if (!data?.station_status?.departed) return null
  const mission = data.mission
  const res = data.resources
  const batteries = data.robots.bots.map((b) => `${b.name} ${b.battery_units}u`).join(' · ')

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-space/90 backdrop-blur-md p-4">
      <Snow />
      <div className="relative max-w-2xl w-full rounded-2xl border border-gold/50 bg-panel px-8 py-8 shadow-[0_0_60px_rgba(246,185,77,0.25)] max-h-[92vh] overflow-y-auto">
        <div className="text-center">
          <p className="text-[11px] tracking-[0.3em] text-good uppercase">Mission accomplished</p>
          <h2 className="mt-2 text-3xl font-bold text-goldsoft">Home for Christmas 🎄</h2>
          <p className="mt-1 text-sm text-mute">
            The crew of Aurora-26 has left the station and is en route to Earth.
          </p>
        </div>

        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3 num">
          <div className="rounded-lg border border-edge bg-panel2/70 px-4 py-3">
            <p className="text-[10px] tracking-widest text-dim uppercase">Departed</p>
            <p className="text-base text-gold mt-1">{fmtUTC(data.readiness.sim_time)}</p>
          </div>
          <div className="rounded-lg border border-good/40 bg-good/5 px-4 py-3">
            <p className="text-[10px] tracking-widest text-dim uppercase">Earth arrival</p>
            <p className="text-base text-good mt-1">{fmtUTC(mission.arrival_time)}</p>
          </div>
          <div className="rounded-lg border border-edge bg-panel2/70 px-4 py-3">
            <p className="text-[10px] tracking-widest text-dim uppercase">Reserves preserved</p>
            <p className="text-base text-ink mt-1">⚡ {res.energy_units} · O₂ {res.oxygen_units}</p>
          </div>
          <div className="rounded-lg border border-edge bg-panel2/70 px-4 py-3">
            <p className="text-[10px] tracking-widest text-dim uppercase">Robot batteries</p>
            <p className="text-base text-ink mt-1">{batteries}</p>
          </div>
        </div>

        <div className="mt-6">
          <p className="text-[10px] tracking-widest text-dim uppercase mb-2">Messages from the crew</p>
          <div className="space-y-2">
            {data.crew.map((c) => (
              <p key={c.id} className="text-sm text-mute">
                <span className="text-goldsoft font-medium">{c.name}:</span>{' '}
                <span className="italic">“{c.family_message}”</span>
              </p>
            ))}
          </div>
        </div>

        <div className="mt-7 text-center">
          <Button kind="primary" onClick={onReset} className="text-sm px-6 py-2.5">
            ⟳ Play Again / Reset Mission
          </Button>
          <p className="mt-2 text-[10px] text-dim">Merry Christmas from Aurora-26 · Jingle Web Jam 2026</p>
        </div>
      </div>
    </div>
  )
}
