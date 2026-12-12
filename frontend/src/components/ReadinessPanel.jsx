import { Chip } from './ui.jsx'
import { actionName, checkName, moduleName } from '../labels.js'

function CheckDetail({ check }) {
  if (!check.ok && check.missing?.length) {
    return (
      <p className="text-[11px] text-bad/90 mt-0.5">
        missing: {check.missing.map((m) => moduleName(m) || actionName(m) || m).join(', ')}
      </p>
    )
  }
  if (check.ok && check.detail) {
    return <p className="text-[10px] text-dim num mt-0.5">{JSON.stringify(check.detail)}</p>
  }
  if (!check.ok && check.detail) {
    const d = check.detail
    if (d.have != null && d.need != null) {
      return (
        <p className="text-[11px] text-bad/90 num mt-0.5">
          have {d.have} · need ≥ {d.need}
        </p>
      )
    }
    return <p className="text-[11px] text-bad/90 num mt-0.5">{JSON.stringify(d)}</p>
  }
  return null
}

export default function ReadinessPanel({ readiness, departed }) {
  const done = readiness.checks.filter((c) => c.ok).length
  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <span className="text-[11px] num text-mute">
          {done}/{readiness.checks.length} checks passing
        </span>
        <Chip
          className={
            departed
              ? 'border-info/40 bg-info/10 text-info'
              : readiness.ready
                ? 'border-good/50 bg-good/10 text-good'
                : 'border-bad/40 bg-bad/10 text-bad'
          }
        >
          {departed ? 'DEPARTED ✓' : readiness.ready ? 'READY TO DEPART' : 'BLOCKED'}
        </Chip>
      </div>
      <div className="space-y-1.5">
        {readiness.checks.map((c) => (
          <div
            key={c.id}
            className={`rounded-lg border px-3 py-2 flex items-start gap-2.5 ${
              c.ok ? 'border-good/25 bg-good/5' : 'border-bad/35 bg-bad/5'
            }`}
          >
            <span className={`mt-0.5 text-sm ${c.ok ? 'text-good' : 'text-bad'}`}>{c.ok ? '✓' : '✗'}</span>
            <div className="min-w-0">
              <p className={`text-xs font-medium ${c.ok ? 'text-mute' : 'text-ink'}`}>{checkName(c.id)}</p>
              <CheckDetail check={c} />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
