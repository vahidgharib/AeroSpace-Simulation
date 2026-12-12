import { Chip } from './ui.jsx'

const AVATAR = [
  'from-gold/70 to-gold/20 text-space',
  'from-good/70 to-good/20 text-space',
  'from-info/70 to-info/20 text-space',
  'from-bad/60 to-bad/20 text-space',
]

export default function CrewCard({ crew }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-1 gap-2">
      {crew.map((c, i) => (
        <div key={c.id} className="rounded-lg border border-edge bg-panel2/50 px-3 py-2.5 flex gap-3">
          <div
            className={`w-9 h-9 shrink-0 rounded-full bg-gradient-to-br ${AVATAR[i % AVATAR.length]} flex items-center justify-center text-sm font-bold num`}
          >
            {c.name.split(' ').map((w) => w[0]).join('')}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-ink truncate">{c.name}</span>
              <Chip className={c.status === 'safe' ? 'border-good/40 bg-good/10 text-good' : 'border-warn/40 bg-warn/10 text-warn'}>
                {c.status.toUpperCase()}
              </Chip>
            </div>
            <p className="text-[10px] text-dim tracking-wide">{c.role}</p>
            <p className="text-[11px] text-goldsoft/90 italic mt-1 leading-snug">“{c.family_message}”</p>
          </div>
        </div>
      ))}
    </div>
  )
}
