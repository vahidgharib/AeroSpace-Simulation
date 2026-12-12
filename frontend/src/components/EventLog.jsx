import { Chip } from './ui.jsx'
import { moduleName, SEVERITY } from '../labels.js'

export default function EventLog({ events }) {
  return (
    <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
      {[...events].reverse().map((e) => (
        <div key={e.id} className="rounded-lg border border-edge bg-panel2/50 px-3 py-2">
          <div className="flex items-center justify-between gap-2">
            <Chip className={SEVERITY[e.severity] || SEVERITY.info}>{e.severity.toUpperCase()}</Chip>
            <span className="text-[10px] num text-dim">{e.timestamp.slice(11, 16)}Z · {moduleName(e.module_id)}</span>
          </div>
          <p className="text-xs text-mute mt-1 leading-snug">{e.message}</p>
        </div>
      ))}
    </div>
  )
}
