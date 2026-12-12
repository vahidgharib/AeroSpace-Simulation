import { useEffect, useState } from 'react'
import './flight-intro.css'

const FLIGHT_DURATION = 12000
const SIMULATED_SECONDS = 7200

const stars = Array.from({ length: 170 }, (_, i) => ({
  x: (i * 173 + 31) % 1200,
  y: (i * 97 + 19) % 600,
  r: i % 9 === 0 ? 1.8 : 0.8,
  opacity: 0.25 + (i % 7) * 0.1
}))

function formatTime(seconds) {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60

  return [h, m, s]
    .map(value => String(value).padStart(2, '0'))
    .join(':')
}

export default function FlightIntro({ onComplete }) {

  const [progress, setProgress] = useState(0)

  const docked = progress >= 1

  // ========================================
  // FLIGHT ANIMATION TIMER
  // ========================================

  useEffect(() => {
    const start = performance.now()
    let animationFrame

    function animate(now) {
      const elapsed = now - start

      const nextProgress = Math.min(
        elapsed / FLIGHT_DURATION,
        1
      )

      setProgress(nextProgress)

      if (nextProgress < 1) {
        animationFrame = requestAnimationFrame(animate)
      }
    }

    animationFrame = requestAnimationFrame(animate)

    return () => {
      cancelAnimationFrame(animationFrame)
    }
  }, [])


  // ========================================
  // AUTOMATIC TRANSITION AFTER DOCKING
  // ========================================

  useEffect(() => {
    if (!docked) return

    const timer = setTimeout(() => {
      onComplete()
    }, 1800)

    return () => clearTimeout(timer)

  }, [docked, onComplete])


  // ========================================
  // CALCULATE REMAINING FLIGHT TIME
  // ========================================

  const remainingSeconds = Math.ceil(
    SIMULATED_SECONDS * (1 - progress)
  )

  const percentage = Math.floor(progress * 100)


  // ========================================
  // FLIGHT PHASE
  // ========================================

  let phase = 'Departing Earth'
  let message = 'Outbound trajectory established.'

  if (progress >= 0.25) {
    phase = 'Orbital transfer'
    message = 'Aurora-26 is within navigation range.'
  }

  if (progress >= 0.70) {
    phase = 'Final approach'
    message = 'Adjusting trajectory for station docking.'
  }

  if (progress >= 0.90) {
    phase = 'Docking sequence'
    message = 'Aligning with the station docking port.'
  }

  if (docked) {
    phase = 'Docking successful'
    message = 'WARNING: Critical station faults detected.'
  }


  // ========================================
  // SPACECRAFT MOVEMENT: BEZIER CURVE
  // ========================================

  const t = progress
  const u = 1 - t

  const startX = 285
  const startY = 390

  const controlX = 570
  const controlY = 65

  const endX = 835
  const endY = 208

  const shipX =
    u * u * startX +
    2 * u * t * controlX +
    t * t * endX

  const shipY =
    u * u * startY +
    2 * u * t * controlY +
    t * t * endY

  const dx =
    2 * u * (controlX - startX) +
    2 * t * (endX - controlX)

  const dy =
    2 * u * (controlY - startY) +
    2 * t * (endY - controlY)

  const angle =
    Math.atan2(dy, dx) * 180 / Math.PI


  return (
    <main className="flight-intro">

      {/* HEADER */}

      <header className="flight-header">

        <div>
          <p className="flight-kicker">
            AURORA-26 / MISSION PROLOGUE
          </p>

          <h1>
            Mission: Home for Christmas
          </h1>
        </div>

        <button
          type="button"
          className="flight-skip"
          onClick={onComplete}
        >
          Skip intro →
        </button>

      </header>


      {/* ANIMATED SPACE SCENE */}

      <div className="flight-stage">

        <svg
          viewBox="0 0 1200 600"
          className="flight-art"
          role="img"
          aria-label="Spacecraft travelling from Earth to Aurora-26"
        >

          <defs>

            <radialGradient
              id="flight-earth"
              cx="30%"
              cy="25%"
              r="85%"
            >
              <stop stopColor="#9ee1ff" />
              <stop offset=".35" stopColor="#3286c2" />
              <stop offset=".75" stopColor="#174b85" />
              <stop offset="1" stopColor="#061328" />
            </radialGradient>

            <radialGradient
              id="flight-space"
              cx="40%"
              cy="60%"
              r="80%"
            >
              <stop stopColor="#101f38" />
              <stop offset="1" stopColor="#02050c" />
            </radialGradient>

            <linearGradient
              id="flight-metal"
              x1="0"
              y1="0"
              x2="0"
              y2="1"
            >
              <stop stopColor="#eef5fa" />
              <stop offset=".45" stopColor="#a8b8c9" />
              <stop offset="1" stopColor="#47566b" />
            </linearGradient>

            <linearGradient id="flight-flame">
              <stop stopColor="#6fc3ff" stopOpacity="0" />
              <stop offset=".6" stopColor="#6fc3ff" />
              <stop offset="1" stopColor="#ffffff" />
            </linearGradient>

            <linearGradient id="flight-solar">
              <stop stopColor="#152e5c" />
              <stop offset=".5" stopColor="#37649a" />
              <stop offset="1" stopColor="#162b53" />
            </linearGradient>

            <clipPath id="flight-earth-clip">
              <circle cx="100" cy="430" r="235" />
            </clipPath>

            <filter
              id="flight-glow"
              x="-100%"
              y="-100%"
              width="300%"
              height="300%"
            >
              <feGaussianBlur stdDeviation="9" />
            </filter>

          </defs>


          {/* SPACE BACKGROUND */}

          <rect
            width="1200"
            height="600"
            fill="url(#flight-space)"
          />

          {stars.map((star, i) => (
            <circle
              key={i}
              cx={star.x}
              cy={star.y}
              r={star.r}
              opacity={star.opacity}
              fill="#e8f4ff"
            />
          ))}


          {/* EARTH ATMOSPHERE */}

          <circle
            cx="100"
            cy="430"
            r="240"
            fill="none"
            stroke="#6fc3ff"
            strokeWidth="15"
            opacity=".7"
            filter="url(#flight-glow)"
          />


          {/* EARTH */}

          <circle
            cx="100"
            cy="430"
            r="235"
            fill="url(#flight-earth)"
            stroke="#9fddff"
            strokeWidth="3"
          />


          {/* CONTINENTS AND CLOUDS */}

          <g clipPath="url(#flight-earth-clip)">

            <g fill="#719f83">

              <path
                d="M-80 260 L-20 220 L65 248
                   L105 275 L145 272 L170 312
                   L125 342 L90 355 L68 398
                   L12 385 L-35 350 Z"
              />

              <path
                d="M105 405 L155 420 L193 463
                   L168 515 L147 567 L111 610
                   L96 559 L115 511 L82 458 Z"
              />

              <path
                d="M190 270 L230 249 L278 274
                   L315 315 L287 350 L240 339
                   L208 312 Z"
              />

              <path
                d="M226 352 L267 344 L285 389
                   L257 444 L232 430 L210 387 Z"
              />

            </g>

            <g
              fill="none"
              stroke="#e9f8ff"
              strokeLinecap="round"
              opacity=".48"
            >

              <path
                d="M-120 310 Q20 270 150 310
                   T350 302"
                strokeWidth="18"
              />

              <path
                d="M-120 390 Q30 350 150 390
                   T350 382"
                strokeWidth="12"
              />

              <path
                d="M-120 490 Q20 445 150 482
                   T350 475"
                strokeWidth="22"
              />

              <path
                d="M-120 575 Q20 530 150 568
                   T350 550"
                strokeWidth="15"
              />

            </g>

          </g>

          <text
            x="70"
            y="160"
            className="flight-svg-label"
          >
            EARTH
          </text>

          <text
            x="70"
            y="182"
            className="flight-svg-small"
          >
            DEPARTURE POINT
          </text>


          {/* ORBITAL TRAJECTORY */}

          <path
            d="M285 390 Q570 65 835 208"
            fill="none"
            stroke="#6fc3ff"
            strokeWidth="2"
            strokeDasharray="7 10"
            opacity=".65"
          />

          <path
            d="M285 390 Q570 65 835 208"
            fill="none"
            stroke="#6fc3ff"
            strokeWidth="3"
            pathLength="100"
            strokeDasharray={`${progress * 100} 100`}
          />


          {/* STARTING POINT */}

          <circle
            cx="285"
            cy="390"
            r="5"
            fill="#6fc3ff"
          />


          {/* AURORA-26 SPACE STATION */}

          <g transform="translate(960 208)">

            {/* MAIN STRUCTURAL TRUSS */}

            <rect
              x="-110"
              y="-5"
              width="220"
              height="10"
              fill="#8494a8"
            />

            {/* SOLAR PANELS */}

            {[-95, -55, 55, 95].map(x => (
              <g key={x}>

                <rect
                  x={x - 14}
                  y="-112"
                  width="28"
                  height="92"
                  fill="url(#flight-solar)"
                  stroke="#7297c1"
                />

                <rect
                  x={x - 14}
                  y="20"
                  width="28"
                  height="92"
                  fill="url(#flight-solar)"
                  stroke="#7297c1"
                />

                {Array.from({ length: 8 }, (_, i) => (
                  <g key={i}>
                    <line
                      x1={x - 14}
                      y1={-102 + i * 11}
                      x2={x + 14}
                      y2={-102 + i * 11}
                      stroke="#7ca6d4"
                      opacity=".5"
                    />

                    <line
                      x1={x - 14}
                      y1={30 + i * 11}
                      x2={x + 14}
                      y2={30 + i * 11}
                      stroke="#7ca6d4"
                      opacity=".5"
                    />
                  </g>
                ))}

                <line
                  x1={x}
                  y1="-112"
                  x2={x}
                  y2="112"
                  stroke="#a4b6cc"
                  strokeWidth="2"
                />

              </g>
            ))}


            {/* STATION MODULES */}

            <rect
              x="-67"
              y="-18"
              width="134"
              height="36"
              rx="13"
              fill="url(#flight-metal)"
              stroke="#b8c7d7"
            />

            <rect
              x="-20"
              y="-62"
              width="40"
              height="124"
              rx="15"
              fill="url(#flight-metal)"
              stroke="#b8c7d7"
            />

            <rect
              x="-48"
              y="-11"
              width="22"
              height="22"
              rx="4"
              fill="#506478"
            />

            <rect
              x="26"
              y="-11"
              width="22"
              height="22"
              rx="4"
              fill="#506478"
            />

            {/* OBSERVATION CUPOLA */}

            <circle
              cx="0"
              cy="-62"
              r="17"
              fill="#73869c"
              stroke="#d5e1eb"
              strokeWidth="3"
            />

            <circle
              cx="0"
              cy="-62"
              r="10"
              fill="#1b4563"
            />

            {/* DOCKING PORT */}

            <rect
              x="-103"
              y="-10"
              width="36"
              height="20"
              rx="4"
              fill="#697c90"
              stroke="#c9d5e0"
            />

            <circle
              cx="-103"
              cy="0"
              r="6"
              fill={docked ? '#3ddc97' : '#f6b94d'}
              className="flight-beacon"
            />

          </g>


          {/* STATION LABEL */}

          <text
            x="960"
            y="65"
            textAnchor="middle"
            className="flight-svg-label"
          >
            AURORA-26
          </text>

          <text
            x="960"
            y="85"
            textAnchor="middle"
            className="flight-svg-small"
          >
            ORBITAL STATION
          </text>


          {/* ANIMATED SPACECRAFT */}

          <g
            transform={`translate(${shipX} ${shipY}) rotate(${docked ? 0 : angle})`}
          >

            {/* ENGINE FLAME */}

            {!docked && (
              <g className="flight-thruster">

                <path
                  d="M-26 -9 L-85 0 L-26 9 Z"
                  fill="url(#flight-flame)"
                  opacity=".8"
                />

                <path
                  d="M-26 -4 L-55 0 L-26 4 Z"
                  fill="#e7faff"
                />

              </g>
            )}


            {/* SPACECRAFT BODY */}

            <rect
              x="-30"
              y="-14"
              width="33"
              height="28"
              rx="5"
              fill="url(#flight-metal)"
              stroke="#aabaca"
            />


            {/* CREW CAPSULE */}

            <path
              d="M3 -17 L24 -11 L27 0
                 L24 11 L3 17 Z"
              fill="url(#flight-metal)"
              stroke="#d8e4ee"
              strokeWidth="1.5"
            />


            {/* CAPSULE WINDOW */}

            <rect
              x="11"
              y="-6"
              width="8"
              height="12"
              rx="3"
              fill="#244c6b"
            />


            {/* ENGINE */}

            <rect
              x="-35"
              y="-10"
              width="9"
              height="20"
              rx="2"
              fill="#687b90"
            />


            {/* SMALL SOLAR WINGS */}

            <rect
              x="-19"
              y="-39"
              width="18"
              height="24"
              fill="url(#flight-solar)"
              stroke="#84a7ca"
            />

            <rect
              x="-19"
              y="15"
              width="18"
              height="24"
              fill="url(#flight-solar)"
              stroke="#84a7ca"
            />


            {/* NAVIGATION LIGHT */}

            <circle
              cx="6"
              cy="-14"
              r="2.5"
              fill="#3ddc97"
            />

          </g>


          {/* DECORATIVE HUD MARKINGS */}

          <g
            stroke="#6fc3ff"
            strokeWidth="2"
            opacity=".45"
            fill="none"
          >

            <path d="M20 55 V20 H55" />

            <path d="M1145 20 H1180 V55" />

            <path d="M20 545 V580 H55" />

            <path d="M1145 580 H1180 V545" />

          </g>

        </svg>


        {/* FLIGHT INFORMATION OVERLAY */}

        <div className="flight-hud">

          <p className="flight-kicker">
            CURRENT FLIGHT PHASE
          </p>

          <h2 className={docked ? 'flight-docked' : ''}>
            {phase}
          </h2>

          <p
            className={
              docked
                ? 'flight-warning'
                : 'flight-message'
            }
          >
            {message}
          </p>

        </div>

      </div>


      {/* FLIGHT TELEMETRY */}

      <section className="flight-telemetry">

        <div className="flight-stat">

          <p>ORIGIN</p>

          <strong>Earth</strong>

        </div>

        <div className="flight-stat">

          <p>DESTINATION</p>

          <strong>Aurora-26</strong>

        </div>

        <div className="flight-stat">

          <p>TIME UNTIL DOCKING</p>

          <strong className="flight-countdown">
            {formatTime(remainingSeconds)}
          </strong>

        </div>

        <div className="flight-stat">

          <p>FLIGHT PROGRESS</p>

          <strong>{percentage}%</strong>

        </div>

      </section>


      {/* PROGRESS BAR */}

      <div
        className="flight-progress"
        role="progressbar"
        aria-label="Flight progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percentage}
      >

        <div
          className="flight-progress-fill"
          style={{
            width: `${percentage}%`
          }}
        />

      </div>


      {/* FOOTER */}

      <footer className="flight-footer">

        <p>
          December 24, 2026 · Outbound orbital transfer
        </p>

        <p>
          {docked
            ? 'Entering station control room…'
            : 'Navigation system active'}
        </p>

      </footer>

    </main>
  )
}
