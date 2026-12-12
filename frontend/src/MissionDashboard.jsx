import { useCallback, useEffect, useRef, useState } from 'react'

import { api } from './api.js'
import { fromSimulation } from './planPreview.js'
import MissionSettings from './components/MissionSettings.jsx'

import IntroScene from './components/IntroScene.jsx'
import Starfield from './components/Starfield.jsx'
import Header from './components/Header.jsx'
import Trajectory from './components/Trajectory.jsx'
import ModuleCard from './components/ModuleCard.jsx'
import EventLog from './components/EventLog.jsx'
import CrewCard from './components/CrewCard.jsx'
import RobotsPanel from './components/RobotsPanel.jsx'
import Dispatcher from './components/Dispatcher.jsx'
import Optimizer from './components/Optimizer.jsx'
import ReadinessPanel from './components/ReadinessPanel.jsx'
import NovaChat from './components/NovaChat.jsx'
import Celebration from './components/Celebration.jsx'

import { Panel } from './components/ui.jsx'


// ==========================================
// MAIN APPLICATION AND CABIN NAVIGATION
// ==========================================

export default function App() {

  const [inCabin, setInCabin] = useState(true)
  const [entered, setEntered] = useState(false)

  function enterTerminal() {
    setEntered(true)
    setInCabin(false)
    window.scrollTo(0, 0)
  }

  function returnToCabin() {
    setInCabin(true)
    window.scrollTo(0, 0)
  }

  return (
    <>
      {inCabin && (
        <IntroScene onEnter={enterTerminal} />
      )}

      {entered && (
        <div
          style={{
            display: inCabin ? 'none' : 'block'
          }}
        >
          <div className="cabin-return-bar">

            <button
              type="button"
              onClick={returnToCabin}
            >
              ← Return to station cabin
            </button>

            <span>
              TERMINAL 01 / MISSION CONTROL
            </span>

          </div>

          <MissionDashboard />

        </div>
      )}
    </>
  )
}


// ==========================================
// EXISTING MISSION DASHBOARD
// ==========================================

function MissionDashboard() {

  const [data, setData] = useState(null)
  const [plan, setPlan] = useState(null)
  const [prefill, setPrefill] = useState(null)

  const [celebrationDismissed, setCelebrationDismissed] =
    useState(false)

  const [toast, setToast] = useState(null)
  const [resetCount, setResetCount] = useState(0)

  const toastTimer = useRef(null)

  const departed = !!data?.station_status?.departed


  // ========================================
  // NOTIFICATIONS
  // ========================================

  const showToast = useCallback((kind, msg) => {

    clearTimeout(toastTimer.current)

    setToast({
      kind,
      msg,
      id: Date.now()
    })

    toastTimer.current = setTimeout(
      () => setToast(null),
      6000
    )

  }, [])


  // ========================================
  // SHARED MISSION STATE
  // ========================================

  const updateData = useCallback((next) => {

    setData(old =>
      !old || next.revision >= old.revision
        ? next
        : old
    )

  }, [])


  const refresh = useCallback(async () => {

    try {

      updateData(await api.getState())

    } catch (e) {

      showToast(
        'bad',
        'Cannot reach mission backend — is mission_api.py running? ' +
        e.message
      )

    }

  }, [showToast, updateData])


  useEffect(() => {

    refresh()

    const t = setInterval(refresh, 15000)

    return () => {
      clearInterval(t)
      clearTimeout(toastTimer.current)
    }

  }, [refresh])


  useEffect(() => {

    if (!departed) {
      setCelebrationDismissed(false)
    }

  }, [departed])


  const applyResponse = (res) => {

    if (res.state) {

      updateData(res.state)

    } else {

      refresh()

    }
  }


  // ========================================
  // RESET MISSION
  // ========================================

  const handleReset = async () => {

    if (!window.confirm(
      'Reset the mission to its initial state? All progress will be lost.'
    )) return

    try {

      const res = await api.reset()

      updateData(res.state)

      setPlan(null)
      setPrefill(null)
      setResetCount(n => n + 1)

      showToast(
        'info',
        'Mission reset — T+0, systems back to initial fault state.'
      )

    } catch (e) {

      showToast(
        'bad',
        'Reset failed: ' + e.message
      )

    }
  }


  // ========================================
  // AUTHORIZE DEPARTURE
  // ========================================
// ==========================================
// APPLY CUSTOM MISSION SETTINGS
// ==========================================

const handleConfigured = (res) => {

  updateData(res.state)

  setPlan(null)

  setPrefill(null)

  setCelebrationDismissed(false)

  setResetCount(n => n + 1)

  showToast(

    'good',

    'Custom mission started — safe return plan exists.'

  )

}
  const handleDepart = async () => {

    try {

      const res = await api.depart()

      applyResponse(res)

      if (res.ok) {

        setPlan(null)
        setCelebrationDismissed(false)

        showToast(
          'good',
          `Departure authorized — arrival ${res.result.arrival_time}.`
        )

      } else {

        showToast(
          'bad',
          'Departure refused — departure conditions are not met.'
        )

      }

    } catch (e) {

      showToast(
        'bad',
        'Departure failed: ' + e.message
      )

    }
  }


  // ========================================
  // EXECUTE INDIVIDUAL ROBOT ACTION
  // ========================================

  const handleActionExecuted = (res) => {

    applyResponse(res)

    if (res.ok) {

      setPlan(null)

      const a = res.result.applied

      showToast(
        'good',
        `Command applied — ${a.action_id} by ${a.bot_id}, T+${a.elapsed_min} min.`
      )

    } else {

      showToast(
        'bad',
        'Command rejected — no state was mutated.'
      )

    }
  }


  // ========================================
  // EXECUTE APPROVED REPAIR PLAN
  // ========================================

  const handlePlanExecuted = (res) => {

    applyResponse(res)

  }


  // ========================================
  // SELECT ROBOT TASK
  // ========================================

  const handlePickTask = (botId, actionId) => {

    setPrefill({
      botId,
      actionId,
      nonce: Date.now()
    })

    document
      .getElementById('dispatcher')
      ?.scrollIntoView({
        behavior: 'smooth',
        block: 'center'
      })

  }


  // ========================================
  // LOAD NOVA PLAN INTO OPTIMIZER
  // ========================================

  const handleLoadSuggested = async (suggestedPlan) => {

    try {

      const sim = await api.simulatePlan(
        suggestedPlan.commands
      )

      const preview = fromSimulation(
        sim,
        suggestedPlan.commands,
        'nova',
        data.meta,
        data.mission
      )

      setPlan(preview)

      if (sim.ok) {

        showToast(
          'info',
          'NOVA plan revalidated — review the timeline, then approve to execute.'
        )

      } else {

        showToast(
          'bad',
          'NOVA plan is no longer valid — review the violations or ask again.'
        )

      }

      if (sim.revision !== data.revision) {

        refresh()

      }

      document
        .getElementById('optimizer')
        ?.scrollIntoView({
          behavior: 'smooth',
          block: 'center'
        })

    } catch (e) {

      showToast(
        'bad',
        'Could not simulate the suggested plan: ' +
        e.message
      )

    }
  }


  // ========================================
  // INITIAL LOADING SCREEN
  // ========================================

  if (!data) {

    return (

      <div className="min-h-screen flex items-center justify-center bg-space">

        <div className="text-center">

          <p className="text-gold text-lg font-bold tracking-widest blink">
            AURORA-26
          </p>

          <p className="text-dim text-sm mt-2 num">
            establishing uplink to mission backend…
          </p>

          {toast && (
            <p className="text-bad text-xs mt-3">
              {toast.msg}
            </p>
          )}

        </div>

      </div>

    )
  }


  // ========================================
  // COMPLETE MISSION CONTROL INTERFACE
  // ========================================

  return (

    <div className="min-h-screen bg-space relative">

      <Starfield />

      <div className="relative z-10 pb-10">

        <Header
          data={data}
          onReset={handleReset}
          onDepart={handleDepart}
          busy={false}
        />

        <MissionSettings

            key={resetCount}

            data={data}

            onConfigured={handleConfigured}

          />

          <Trajectory data={data} />

        <main className="max-w-[1800px] mx-auto px-4 mt-4 grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">


          {/* LEFT COLUMN */}

          <div className="xl:col-span-3 space-y-4">

            <Panel
              title="Station Modules"
              subtitle="click a card for its telemetry history"
            >

              <div className="space-y-2">

                {data.station_status.modules.map(m => (

                  <ModuleCard
                    key={m.id}
                    module={m}
                    reading={
                      data.sensors.readings.find(
                        r => r.module_id === m.id
                      )
                    }
                    telemetry={data.sensors.telemetry}
                  />

                ))}

              </div>

            </Panel>


            <Panel
              title="Event Log"
              right={
                <span className="text-[10px] num text-dim">
                  {data.sensors.event_logs.length} entries
                </span>
              }
            >

              <EventLog
                events={data.sensors.event_logs}
              />

            </Panel>


            <Panel
              title="Crew & Family Messages"
              subtitle="4 souls aboard — all monitored by NOVA"
            >

              <CrewCard crew={data.crew} />

            </Panel>

          </div>


          {/* CENTER COLUMN */}

          <div className="xl:col-span-6 space-y-4">

            <Panel
              title="Robot Command Center"
              subtitle="SPARK · PATCH · SCOUT — click an executable task to load the dispatcher"
            >

              <RobotsPanel
                data={data}
                onPick={handlePickTask}
              />

            </Panel>


            <Panel
              title="Manual Command Dispatcher"
              subtitle="validate before you commit — failed commands never mutate the station"
            >

              <div id="dispatcher">

                <Dispatcher
                  key={resetCount}
                  data={data}
                  busy={false}
                  onExecuted={handleActionExecuted}
                  prefill={prefill}
                />

              </div>

            </Panel>


            <Panel
              title="CSP Strategy Optimizer"
              subtitle="exact state-space search · previews never mutate the station"
              right={
                plan && (
                  <span className="text-[10px] num text-gold">
                    preview active
                  </span>
                )
              }
            >

              <div id="optimizer">

                <Optimizer
                  key={resetCount}
                  data={data}
                  plan={plan}
                  setPlan={setPlan}
                  onExecuted={handlePlanExecuted}
                  showToast={showToast}
                />

              </div>

            </Panel>

          </div>


          {/* RIGHT COLUMN */}

          <div className="xl:col-span-3 space-y-4">

            <Panel
              title="Return Readiness Checklist"
              subtitle="live from check_return_readiness()"
            >

              <ReadinessPanel
                readiness={data.readiness}
                departed={departed}
              />

            </Panel>


            <Panel
              title="NOVA — AI Co-Pilot"
              subtitle="mission advisor · deterministic core"
            >

              <NovaChat
                key={resetCount}
                data={data}
                onLoadPlan={handleLoadSuggested}
              />

            </Panel>

          </div>

        </main>

      </div>


      {/* NOTIFICATION TOAST */}

      {toast && (

        <div
          key={toast.id}
          className={`fixed bottom-5 right-5 z-[60] max-w-sm rounded-lg border px-4 py-3 text-xs leading-snug shadow-xl backdrop-blur ${
            toast.kind === 'good'
              ? 'border-good/50 bg-good/10 text-good'
              : toast.kind === 'bad'
                ? 'border-bad/50 bg-bad/10 text-bad'
                : 'border-info/50 bg-info/10 text-info'
          }`}
        >

          {toast.msg}

        </div>

      )}


      {/* CHRISTMAS CELEBRATION */}

      {!celebrationDismissed && departed && (

        <CelebrationWrapper
          data={data}
          onDismiss={() =>
            setCelebrationDismissed(true)
          }
          onReset={handleReset}
        />

      )}

    </div>

  )
}


// ==========================================
// CELEBRATION WRAPPER
// ==========================================

function CelebrationWrapper({
  data,
  onDismiss,
  onReset
}) {

  return (

    <div>

      <Celebration
        data={data}
        onReset={onReset}
      />

      <button
        onClick={onDismiss}
        className="fixed top-4 right-4 z-[70] rounded-lg border border-edge2 bg-panel/90 px-3 py-1.5 text-xs text-mute hover:text-ink"
        title="Close celebration overlay (mission stays complete)"
      >

        ✕ Back to mission control

      </button>

    </div>

  )
}