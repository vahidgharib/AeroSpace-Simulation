import { isoAtMinutes } from './labels.js'


export function fromOptimizer(
  res,
  objective,
  repairComms
) {

  return {

    ok: res.status === 'feasible',

    source: 'optimizer',

    revision: res.revision,

    projectedReturnReady:
      res.projected_return_ready,

    objective,

    repairComms,

    commands: res.commands || [],

    steps: res.timeline || [],

    violations:
      res.constraint_violations || [],

    summary: {

      duration:
        res.total_duration_minutes,

      departUtc:
        res.projected_departure_utc,

      arriveUtc:
        res.projected_arrival_utc,

      energy:
        res.remaining_energy,

      oxygen:
        res.remaining_oxygen,

      battery:
        res.remaining_battery,

      buffer:
        res.remaining_time_minutes,

      parts:
        res.resources_consumed || {},

      stats:
        res.search_stats || null,

    },

  }
}


export function fromSimulation(
  res,
  commands,
  source,
  meta,
  mission
) {

  const start =
    res.start_elapsed_min ?? mission.elapsed_min

  const projected =
    res.metrics?.elapsed_min ?? start

  return {

    ok: !!res.ok,

    source,

    revision: res.revision,

    projectedReturnReady:
      res.projected_return_ready,

    objective: null,

    repairComms: null,

    commands: commands || [],

    steps: res.steps || [],

    violations: res.violations || [],

    summary: {

      duration:
        projected - start,

      departUtc:
        isoAtMinutes(meta.as_of, projected),

      arriveUtc:
        isoAtMinutes(
          meta.as_of,
          projected + mission.return_duration_min
        ),

      energy:
        res.metrics?.energy_units,

      oxygen:
        res.metrics?.oxygen_units,

      battery:
        res.metrics?.battery_units || {},

      buffer:
        mission.departure_deadline_min - projected,

      parts: null,

      stats: null,

    },

  }
}