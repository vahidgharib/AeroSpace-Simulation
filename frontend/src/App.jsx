import { useCallback, useState } from 'react'

import FlightIntro from './components/FlightIntro.jsx'
import MissionDashboard from './MissionDashboard.jsx'

export default function App() {

  const [flightFinished, setFlightFinished] =
    useState(false)

  const finishFlight = useCallback(() => {

    setFlightFinished(true)

    window.scrollTo(0, 0)

  }, [])


  // PAGE 1: EARTH DEPARTURE ANIMATION

  if (!flightFinished) {

    return (
      <FlightIntro
        onComplete={finishFlight}
      />
    )

  }


  // PAGE 2 AND 3:
  // EXISTING CABIN AND MISSION DASHBOARD

  return <MissionDashboard />

}