import './iss-intro.css'
import controlRoom from './main-control-room.svg'

export default function IntroScene({ onEnter }) {
  return (
    <main className="iss-intro">

      <header className="iss-heading">
        <div>
          <p className="iss-kicker">
            AURORA-26 / ORBITAL STATION
          </p>

          <h1>Mission: Home for Christmas</h1>
        </div>

        <p className="iss-online">
          ● TERMINAL ONLINE
        </p>
      </header>

      <div className="iss-room">

        <img
          src={controlRoom}
          alt="Aurora-26 SVG Control Room"
          draggable={false}
        />

        <button
          type="button"
          className="iss-monitor"
          onClick={onEnter}
          aria-label="Open mission control"
          title="Open mission control"
        />

      </div>

      <footer className="iss-footer">
        <p>
          Commander, Earth is waiting.
          Click the computer to begin.
        </p>

        <button
          type="button"
          onClick={onEnter}
        >
          Access mission control →
        </button>
      </footer>

    </main>
  )
}