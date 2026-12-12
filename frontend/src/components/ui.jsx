import {
  VIOLATION_HINTS,
  actionName,
  moduleName
} from '../labels.js'


// ==========================================
// PANEL COMPONENT
// ==========================================

export function Panel({
  title,
  subtitle,
  right,
  children,
  className = ''
}) {

  return (

    <section

      className={`rounded-xl border border-edge bg-panel/90 backdrop-blur-sm shadow-[0_0_0_1px_rgba(0,0,0,0.3)] ${className}`}

    >

      {(title || right) && (

        <header className="flex items-center justify-between gap-3 px-4 pt-3 pb-2 border-b border-edge/70">

          <div>

            <h2 className="text-[13px] font-semibold tracking-[0.14em] text-mute uppercase">

              {title}

            </h2>

            {subtitle && (

              <p className="text-[11px] text-dim mt-0.5">

                {subtitle}

              </p>

            )}

          </div>

          {right}

        </header>

      )}

      <div className="p-4">

        {children}

      </div>

    </section>

  )
}


// ==========================================
// STATUS CHIP
// ==========================================

export function Chip({
  children,
  className = '',
  title
}) {

  return (

    <span

      title={title}

      className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-semibold tracking-wide num ${className}`}

    >

      {children}

    </span>

  )
}


// ==========================================
// BUTTON COMPONENT
// ==========================================

export function Button({
  children,
  onClick,
  kind = 'default',
  disabled,
  title,
  className = ''
}) {

  const kinds = {

    default:
      'border-edge2 bg-panel2 text-ink hover:border-gold/60 hover:text-goldsoft',

    primary:
      'border-gold/50 bg-gold/10 text-gold hover:bg-gold/20',

    danger:
      'border-bad/40 bg-bad/10 text-bad hover:bg-bad/20',

    good:
      'border-good/50 bg-good/10 text-good hover:bg-good/20',

  }

  return (

    <button

      onClick={onClick}

      disabled={disabled}

      title={title}

      className={`rounded-lg border px-3 py-1.5 text-xs font-semibold tracking-wide transition-colors duration-150 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:border-edge2 disabled:hover:text-ink ${kinds[kind]} ${className}`}

    >

      {children}

    </button>

  )
}


// ==========================================
// RESOURCE PROGRESS BAR
// ==========================================

export function Bar({
  value,
  max,
  marker,
  colorClass = 'bg-gold',
  height = 'h-2'
}) {

  const pct = max > 0

    ? Math.max(
        0,
        Math.min(100, (value / max) * 100)
      )

    : 0


  const markerPct = marker != null && max > 0

    ? Math.max(
        0,
        Math.min(100, (marker / max) * 100)
      )

    : null


  return (

    <div className={`relative w-full ${height} rounded-full bg-space/80 border border-edge overflow-visible`}>

      <div

        className={`${height} rounded-full ${colorClass} transition-all duration-500`}

        style={{ width: `${pct}%` }}

      />

      {markerPct != null && (

        <div

          className="absolute top-[-3px] bottom-[-3px] w-0.5 bg-ink/70 rounded"

          style={{ left: `${markerPct}%` }}

          title={`min reserve: ${marker}`}

        />

      )}

    </div>

  )
}


// ==========================================
// CONSTRAINT VIOLATION DISPLAY
// ==========================================

export function Violations({ violations }) {

  if (!violations?.length) return null

  return (

    <div className="mt-3 rounded-lg border border-bad/40 bg-bad/5 p-3 space-y-2">

      <p className="text-[11px] font-semibold tracking-widest text-bad uppercase">

        ✗ Rejected — {violations.length}
        {' '}
        violation{violations.length > 1 ? 's' : ''}

      </p>

      {violations.map((v, i) => (

        <div key={i} className="flex flex-col gap-0.5">

          <div className="flex items-center gap-2">

            <Chip className="border-bad/40 bg-bad/10 text-bad">

              {v.code}

            </Chip>

            <span className="text-xs text-ink">

              {VIOLATION_HINTS[v.code] || 'Rule violation.'}

            </span>

          </div>

          {v.message && (

            <p className="text-[11px] text-dim num pl-1">

              {v.message}

            </p>

          )}


          {v.details?.missing && (

            <p className="text-[11px] text-mute pl-1">

              Missing:

              {' '}

              {Array.isArray(v.details.missing)

                ? v.details.missing
                    .map(m => moduleName(m) || actionName(m) || m)
                    .join(', ')

                : JSON.stringify(v.details.missing)}

            </p>

          )}

        </div>

      ))}

    </div>

  )
}


// ==========================================
// STATISTICS CARD
// ==========================================

export function Stat({
  label,
  value,
  sub,
  tone = 'text-ink'
}) {

  return (

    <div className="rounded-lg border border-edge bg-panel2/60 px-3 py-2">

      <p className="text-[10px] tracking-widest text-dim uppercase">

        {label}

      </p>

      <p className={`num text-sm font-semibold mt-0.5 ${tone}`}>

        {value}

      </p>

      {sub && (

        <p className="text-[10px] text-dim mt-0.5">

          {sub}

        </p>

      )}

    </div>

  )

}