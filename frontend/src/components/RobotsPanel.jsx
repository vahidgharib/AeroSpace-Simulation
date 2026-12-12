import { Bar, Chip } from './ui.jsx'
import { actionName, partName } from '../labels.js'

const BOT_ACCENT = {
  spark: { ring: 'border-gold/40', tag: 'border-gold/40 bg-gold/10 text-gold', bar: 'bg-gold', icon: '⚡' },
  patch: { ring: 'border-info/40', tag: 'border-info/40 bg-info/10 text-info', bar: 'bg-info', icon: '🔧' },
  scout: { ring: 'border-good/40', tag: 'border-good/40 bg-good/10 text-good', bar: 'bg-good', icon: '📡' },
}

export default function RobotsPanel({ data, onPick }) {
  const bots = data.robots.bots
  const tasks = data.tasks

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        {bots.map((b) => {
          const accent = BOT_ACCENT[b.id] || BOT_ACCENT.scout
          return (
            <div key={b.id} className={`rounded-lg border ${accent.ring} bg-panel2/60 px-3 py-2.5`}>
              <div className="flex items-center justify-between">
                <span className="font-bold text-sm tracking-widest text-ink">
                  <span className="mr-1">{accent.icon}</span>{b.name}
                </span>
                <Chip className={b.status === 'idle' ? 'border-good/40 bg-good/10 text-good' : 'border-edge2 bg-panel2 text-mute'}>
                  {b.status.toUpperCase()}
                </Chip>
              </div>
              <div className="mt-2 flex items-center justify-between text-[10px] num text-dim">
                <span>BATTERY</span>
                <span className="text-mute">{b.battery_units} u</span>
              </div>
              <div className="mt-1">
                <Bar

                    value={b.battery_units}

                    max={
                      data.mission_settings?.[b.id]
                      ?? (b.id === 'scout' ? 50 : 60)
                    }

                    colorClass={accent.bar}

                    height="h-1.5"

                  />
              </div>
              <div className="mt-2 flex flex-wrap gap-1">
                {b.skills.map((s) => (
                  <Chip key={s} className={accent.tag}>{s}</Chip>
                ))}
              </div>
              <p className="mt-2 text-[10px] tracking-widest text-dim uppercase">Executable now</p>
              <div className="mt-1 flex flex-wrap gap-1">
                {b.executable_actions.length === 0 && (
                  <span className="text-[11px] text-dim">none — blocked or no valid tasks</span>
                )}
                {b.executable_actions.map((a) => (
                  <button
                    key={a}
                    onClick={() => onPick(b.id, a)}
                    title="Click to load into the dispatcher"
                    className="rounded-md border border-edge2 bg-space/60 px-1.5 py-0.5 text-[10px] num text-mute hover:border-gold/60 hover:text-goldsoft transition-colors"
                  >
                    {actionName(a)}
                  </button>
                ))}
              </div>
            </div>
          )
        })}
      </div>

      <div className="rounded-lg border border-edge bg-panel2/40 px-3 py-2">
        <p className="text-[10px] tracking-widest text-dim uppercase mb-1.5">Spare parts inventory</p>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {data.inventory.parts.map((p) => (
            <div
              key={p.id}
              className={`rounded-md border px-2 py-1.5 text-center ${
                p.quantity === 0 ? 'border-bad/40 bg-bad/10' : 'border-edge bg-space/50'
              }`}
            >
              <p className={`num text-base font-bold ${p.quantity === 0 ? 'text-bad' : 'text-ink'}`}>{p.quantity}</p>
              <p className="text-[10px] text-mute leading-tight">{partName(p.id)}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
