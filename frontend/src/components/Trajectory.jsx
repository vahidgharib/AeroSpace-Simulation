// Earth-return trajectory strip: Aurora-26 -> Earth over the full T+480 min
// envelope (360 min departure window + 120 min return leg).

const TOTAL = 480

export default function Trajectory({ data }) {

  if (!data) return null

  const DEPART_BY =
    data.mission.departure_deadline_min
  const elapsed = data.mission.elapsed_min
  const returnDur = data.mission.return_duration_min
  const departed = !!data.station_status.departed
  const pos = (m) => Math.min(100, (m / TOTAL) * 100)
  const shipPct = pos(elapsed)
  const arriveIfNow = elapsed + returnDur
  const arriveOk =
    elapsed <= DEPART_BY &&
    arriveIfNow <= TOTAL

  const late = !arriveOk

  return (
    <div className="mx-4 mt-2 rounded-xl border border-edge bg-panel/80 px-5 pt-3 pb-2">
      <div className="flex items-center justify-between text-[10px] tracking-widest uppercase text-dim">
        <span>Earth return trajectory</span>
        <span className="num">
          {departed
            ? `EN ROUTE — arrive ${data.mission.arrival_time?.replace('T', ' ').replace('Z', ' UTC') || '?'}`
            : arriveOk
              ? `depart now → arrive T+${arriveIfNow} · inside window`
              : `depart now → arrive T+${arriveIfNow} · outside window`}
        </span>
      </div>

      <div className="relative mt-2 mb-5 h-8">
        {/* track */}
        <div className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-px bg-edge2" />
        <div
          className="absolute left-0 top-1/2 -translate-y-1/2 h-[3px] rounded-full bg-gradient-to-r from-gold/70 to-good/70 transition-all duration-700"
          style={{ width: `${departed ? Math.min(100, (elapsed + returnDur) / TOTAL * 100) : shipPct}%` }}
        />

        {/* station node */}
        <div className="absolute left-0 top-1/2 -translate-y-1/2 w-3 h-3 rounded-full border-2 border-gold bg-space z-10" />
        <span className="absolute left-0 -bottom-4 text-[10px] text-dim tracking-wide">AURORA-26</span>

        {/* depart-by marker */}
        <Marker pct={pos(DEPART_BY)} label={`depart by T+${DEPART_BY}`} color="text-gold" lineClass="bg-gold/60" />
        {/* christmas / arrival deadline */}
        <Marker pct={100} label="christmas 06:00 UTC" color="text-good" lineClass="bg-good/60" xtra="🎄" edge />

        {/* ghost arrival if departing now */}
        {!departed && arriveIfNow <= TOTAL && (
          <div
            className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2 h-2 rotate-45 border border-info/80 bg-info/20 z-10"
            style={{ left: `${pos(arriveIfNow)}%` }}
            title={`arrival if departing now: T+${arriveIfNow}`}
          />
        )}

        {/* ship */}
        <div
          className="absolute top-0 z-20 ship-drift"
          style={{ left: `${departed ? Math.min(100, pos(elapsed + returnDur / 2)) : shipPct}%` }}
        >
          <svg width="16" height="16" viewBox="0 0 16 16" className={late ? 'drop-shadow-[0_0_6px_rgba(255,107,107,0.9)]' : 'drop-shadow-[0_0_6px_rgba(246,185,77,0.9)]'}>
            <path d="M8 1 L13 13 L8 10 L3 13 Z" fill={late ? '#FF6B6B' : '#F6B94D'} />
          </svg>
        </div>

        {/* earth node */}
        <div className="absolute right-0 top-1/2 -translate-y-1/2 w-4 h-4 rounded-full z-10 bg-gradient-to-br from-good to-info border border-good/60" />
        <span className="absolute right-0 -bottom-4 text-[10px] text-dim tracking-wide">EARTH</span>
      </div>
    </div>
  )
}

function Marker({ pct, label, color, lineClass, xtra, edge }) {
  return (
    <div className="absolute top-0 bottom-0 z-10" style={{ left: `${pct}%` }}>
      <div className={`absolute top-1/2 -translate-y-1/2 w-px h-5 ${lineClass} ${edge ? '-translate-x-full' : ''}`} />
      <span
        className={`absolute top-5 text-[9px] tracking-wide num whitespace-nowrap ${color} ${
          edge ? 'right-0 text-right' : '-translate-x-1/2'
        }`}
      >
        {xtra} {label}
      </span>
    </div>
  )
}
