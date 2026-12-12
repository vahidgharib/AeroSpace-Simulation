import { useState } from 'react'
import { Chip } from './ui.jsx'
import { moduleName, STATUS } from '../labels.js'

function Sparkline({ values, stroke, height = 40 }) {
  if (!values || values.length < 2) return null
  const min = Math.min(...values)
  const max = Math.max(...values)
  const span = max - min || 1
  const w = 100
  const pts = values.map((v, i) => {
    const x = (i / (values.length - 1)) * w
    const y = height - 6 - ((v - min) / span) * (height - 12)
    return `${x.toFixed(1)},${y.toFixed(1)}`
  })
  const last = pts[pts.length - 1].split(',')
  return (
    <svg viewBox={`0 0 ${w} ${height}`} preserveAspectRatio="none" className="w-full" style={{ height }}>
      <polyline points={pts.join(' ')} fill="none" stroke={stroke} strokeWidth="2" vectorEffect="non-scaling-stroke" />
      <circle cx={last[0]} cy={last[1]} r="2.5" fill={stroke} />
    </svg>
  )
}

export default function ModuleCard({ module, reading, telemetry }) {
  const [open, setOpen] = useState(false)
  const meta = STATUS[module.status] || STATUS.degraded
  const history = telemetry.filter((t) => t.module_id === module.id)
  const values = history.map((t) => t.value)
  const deviating = reading && reading.deviation !== 0

  return (
    <div
      className={`rounded-lg border bg-panel2/60 transition-colors ${open ? 'border-edge2' : 'border-edge hover:border-edge2'} cursor-pointer`}
      onClick={() => setOpen(!open)}
    >
      <div className="px-3 pt-2.5 pb-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-semibold text-ink">{moduleName(module.id)}</span>
          <Chip className={meta.chip}>{meta.label}</Chip>
        </div>
        <div className="mt-1.5 flex items-center justify-between text-[11px] num">
          <span className="text-dim">health</span>
          <span className="text-mute">{module.health_percent}%</span>
        </div>
        <div className="mt-1 h-1.5 rounded-full bg-space/80 border border-edge overflow-hidden">
          <div className={`h-full ${meta.bar} transition-all duration-500`} style={{ width: `${module.health_percent}%` }} />
        </div>
        {reading && (
          <div className="mt-2 flex items-center justify-between text-[11px] num">
            <span className="text-dim">{reading.metric}</span>
            <span className={deviating ? 'text-goldsoft' : 'text-good'}>
              {reading.reading} <span className="text-dim">→ {reading.nominal_reading} {reading.unit}</span>
            </span>
          </div>
        )}
      </div>
      {open && (
        <div className="px-3 pb-3 border-t border-edge/70 pt-2">
          <p className="text-[10px] tracking-widest text-dim uppercase mb-1">telemetry · {history.length} samples</p>
          <Sparkline values={values} stroke={meta.stroke} />
          <div className="mt-1.5 space-y-0.5 max-h-28 overflow-y-auto">
            {[...history].reverse().map((t) => (
              <div key={t.id} className="flex justify-between text-[10px] num text-mute">
                <span className="text-dim">{t.timestamp.slice(11, 16)}Z</span>
                <span>{t.value} {t.unit}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
