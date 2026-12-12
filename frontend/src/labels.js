export const MODULE_LABELS = {
  power: 'Power Distribution',
  life: 'Life Support',
  attitude: 'Attitude & Thrust Control',
  dock: 'Capsule Release Lock',
  comms: 'Communications',
  hab: 'Habitat',
}

export const ACTION_LABELS = {
  scan: 'Scan power bus',
  power_fix: 'Replace power fuse',
  life_fast: 'Swap CO₂ filter (fast)',
  life_eco: 'Swap CO₂ filter (eco)',
  attitude_fix: 'Replace control board',
  calibrate: 'Calibrate attitude',
  dock_fix: 'Prepare release lock',
  comms_fix: 'Replace comms cable',
  verify: 'Verify return checklist',
}

export const PART_LABELS = {
  part_fuse: 'Power Fuse',
  part_filter: 'CO₂ Filter',
  part_seal: 'Valve Seal',
  part_board: 'Control Board',
  part_cable: 'Data Cable',
}

export const CHECK_LABELS = {
  capsule_ready: 'Escape capsule armed',
  not_departed: 'Capsule still docked',
  modules_nominal: 'Required modules nominal',
  required_actions_done: 'Required actions completed',
  crew_safe: 'All crew safe',
  energy_reserve: 'Energy reserve ≥ 30',
  oxygen_reserve: 'Oxygen reserve ≥ 60',
  time_window: 'Return fits in time window',
}

export const VIOLATION_HINTS = {
  INVALID_COMMAND: 'Malformed command payload.',
  UNKNOWN_ACTION: 'No such task exists.',
  UNKNOWN_BOT: 'No such robot exists.',
  SKILL_MISMATCH: 'This robot lacks the required skill.',
  DEPENDENCY_NOT_MET: 'Prerequisite tasks must be completed first.',
  MODULE_NOT_NOMINAL: 'A required module is not nominal yet.',
  PART_UNAVAILABLE: 'Not enough spare parts in inventory.',
  EXCLUSIVE_ACTION_CONFLICT: 'Conflicts with an already-completed alternative.',
  ACTION_ALREADY_COMPLETED: 'This task has already been completed.',
  INSUFFICIENT_ENERGY: 'Not enough station energy.',
  INSUFFICIENT_BATTERY: 'Not enough robot battery.',
  INSUFFICIENT_OXYGEN: 'Oxygen would drop below zero.',
  TIME_LIMIT_EXCEEDED: 'This would push the plan past the departure deadline.',
  MISSION_DEPARTED: 'The capsule has already departed.',
  DEPARTURE_CONDITIONS_NOT_MET: 'Departure conditions are not met.',
}

export const OBJECTIVE_LABELS = {
  fastest: 'Fastest',
  energy_efficient: 'Energy efficient',
  oxygen_efficient: 'Oxygen efficient',
  battery_efficient: 'Battery efficient',
  balanced: 'Balanced',
}

export const STATUS = {
  critical: { label: 'CRITICAL', chip: 'bg-bad/15 border-bad/40 text-bad', stroke: '#FF6B6B', bar: 'bg-bad' },
  blocked: { label: 'BLOCKED', chip: 'bg-warn/15 border-warn/40 text-warn', stroke: '#FFB454', bar: 'bg-warn' },
  degraded: { label: 'DEGRADED', chip: 'bg-gold/15 border-gold/40 text-gold', stroke: '#F6B94D', bar: 'bg-gold' },
  nominal: { label: 'NOMINAL', chip: 'bg-good/15 border-good/40 text-good', stroke: '#3DDC97', bar: 'bg-good' },
}

export const SEVERITY = {
  critical: 'bg-bad/15 border-bad/40 text-bad',
  warning: 'bg-warn/15 border-warn/40 text-warn',
  info: 'bg-info/15 border-info/40 text-info',
}

export const moduleName = (id) => MODULE_LABELS[id] || id
export const actionName = (id) => ACTION_LABELS[id] || id
export const partName = (id) => PART_LABELS[id] || id
export const checkName = (id) => CHECK_LABELS[id] || id

export const fmtUTC = (iso) => (iso ? iso.replace('T', ' ').replace('Z', ' UTC') : '—')
export const fmtClock = (iso) => (iso ? iso.replace('T', ' ').replace('Z', '') : '--:--:--')

export const fmtMin = (m) => {
  if (m == null) return '—'
  const h = Math.floor(m / 60)
  const mm = m % 60
  return h > 0 ? `${h}h ${String(mm).padStart(2, '0')}m` : `${mm}m`
}

export function isoAtMinutes(startIso, addMin) {
  const start = new Date(startIso)
  return new Date(start.getTime() + addMin * 60000)
    .toISOString()
    .replace(/\.\d{3}Z$/, 'Z')
}
