import { useState } from 'react'
import { api } from '../api.js'

const DEFAULTS = {
  energy: 220,
  oxygen: 460,
  repair_minutes: 360,
  spark: 60,
  patch: 60,
  scout: 50
}

const PRESETS = {
  easy: {
    energy: 260,
    oxygen: 520,
    repair_minutes: 360,
    spark: 80,
    patch: 80,
    scout: 70
  },

  normal: {
    ...DEFAULTS
  },

  hard: {
    energy: 170,
    oxygen: 400,
    repair_minutes: 300,
    spark: 60,
    patch: 60,
    scout: 50
  }
}

const FIELDS = [
  ['energy', 'Starting energy', 140, 300, 1, 'units'],
  ['oxygen', 'Starting oxygen', 250, 600, 1, 'units'],
  ['repair_minutes', 'Repair window', 180, 360, 1, 'min'],
  ['spark', 'SPARK battery', 30, 100, 1, 'units'],
  ['patch', 'PATCH battery', 30, 100, 1, 'units'],
  ['scout', 'SCOUT battery', 30, 100, 1, 'units']
]

export default function MissionSettings({
  data,
  onConfigured
}) {

  const [values, setValues] = useState(() => ({
    ...DEFAULTS,
    ...data.mission_settings
  }))

  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')


  // ======================================
  // SELECT DIFFICULTY
  // ======================================

  function selectPreset(name) {
    setValues({ ...PRESETS[name] })
    setError('')
  }


  // ======================================
  // APPLY CUSTOM CONDITIONS
  // ======================================

  async function apply() {

    if (busy) return

    const confirmed = window.confirm(
      'Start a new mission with these settings? Current progress and chat will be cleared.'
    )

    if (!confirmed) return

    setBusy(true)
    setError('')

    try {

      const result = await api.configureMission(values)

      onConfigured(result)

    } catch (e) {

      setError(e.message)

    } finally {

      setBusy(false)

    }
  }


  return (

    <details className="mx-4 mt-4 rounded-xl border border-edge bg-panel/90 p-4">

      <summary className="cursor-pointer font-bold text-gold">

        Custom Mission Settings / Difficulty

      </summary>


      <p className="mt-2 text-xs text-mute">

        Adjust the starting conditions before beginning repairs.
        Only applying the settings starts a new mission.
        The Christmas arrival deadline and the
        120-minute return journey remain fixed.

      </p>


      {/* DIFFICULTY PRESETS */}

      <div className="mt-4 flex flex-wrap gap-2">

        <button
          type="button"
          disabled={busy}
          onClick={() => selectPreset('easy')}
          className="rounded-lg border border-good/50 bg-good/10 px-4 py-2 text-sm text-good"
        >
          Easy
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={() => selectPreset('normal')}
          className="rounded-lg border border-info/50 bg-info/10 px-4 py-2 text-sm text-info"
        >
          Normal
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={() => selectPreset('hard')}
          className="rounded-lg border border-bad/50 bg-bad/10 px-4 py-2 text-sm text-bad"
        >
          Hard
        </button>

      </div>


      {/* RESOURCE SLIDERS */}

      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">

        {FIELDS.map(([key, label, min, max, step, unit]) => (

          <label
            key={key}
            className="block rounded-lg border border-edge bg-panel2/60 p-3"
          >

            <span className="flex justify-between gap-2 text-sm text-ink">

              <span>{label}</span>

              <strong className="num text-gold">
                {values[key]} {unit}
              </strong>

            </span>


            <input

              type="range"

              min={min}
              max={max}
              step={step}

              disabled={busy}

              value={values[key]}

              onChange={e =>
                setValues(old => ({
                  ...old,
                  [key]: Number(e.target.value)
                }))
              }

              className="mt-3 w-full cursor-pointer accent-[#F6B94D]"

            />


            <span className="flex justify-between text-xs text-dim">

              <span>{min}</span>

              <span>{max}</span>

            </span>

          </label>

        ))}

      </div>


      {/* APPLY AND RESET BUTTONS */}

      <div className="mt-4 flex flex-wrap gap-2">

        <button

          type="button"

          disabled={busy}

          onClick={() => {
            setValues({ ...DEFAULTS })
            setError('')
          }}

          className="rounded-lg border border-edge2 px-3 py-2 text-sm text-mute"

        >

          Restore default sliders

        </button>


        <button

          type="button"

          disabled={busy}

          onClick={apply}

          className="rounded-lg border border-good/60 bg-good/10 px-3 py-2 text-sm font-bold text-good disabled:opacity-50"

        >

          {busy
            ? 'Checking feasibility…'
            : 'Apply & Start New Mission'
          }

        </button>

      </div>


      {/* ERROR MESSAGE */}

      {error && (

        <p
          role="alert"
          className="mt-3 text-sm text-bad"
        >

          {error}

        </p>

      )}

    </details>

  )
}
