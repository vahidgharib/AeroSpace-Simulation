async function handle(res) {

  if (!res.ok) {

    let msg = res.statusText

    try {

      const body = await res.json()

      msg =
        typeof body.detail === 'string'
          ? body.detail
          : JSON.stringify(body.detail || body)

    } catch {
      // Keep the original status text
    }

    throw new Error(msg)

  }

  return res.json()

}


const post = (url, body) => fetch(url, {

  method: 'POST',

  headers: {
    'Content-Type': 'application/json'
  },

  body: JSON.stringify(body ?? {})

}).then(handle)


export const api = {

  // NEW: CUSTOM MISSION CONDITIONS

  configureMission: (settings) =>
    post('/api/mission/configure', settings),


  // GET STATION STATE

  getState: () =>
    fetch('/api/state').then(handle),


  // VALIDATE ROBOT ACTION

  validateAction: (bot_id, action_id) =>
    post('/api/action/validate', {
      bot_id,
      action_id
    }),


  // EXECUTE ROBOT ACTION

  executeAction: (bot_id, action_id) =>
    post('/api/action/execute', {
      bot_id,
      action_id
    }),


  // OPTIMIZE REPAIR STRATEGY

  optimize: (objective, repair_comms) =>
    post('/api/plan/optimize', {
      objective,
      repair_comms
    }),


  // SIMULATE PLAN

  simulatePlan: (commands) =>
    post('/api/plan/simulate', {
      commands
    }),


  // EXECUTE APPROVED PLAN

  executePlan: (commands, expected_revision) =>
    post('/api/plan/execute', {
      commands,
      expected_revision
    }),


  // DEPARTURE

  depart: () =>
    post('/api/depart'),


  // RESET MISSION

  reset: () =>
    post('/api/reset'),


  // NOVA CHAT

  novaChat: (message) =>
    post('/api/nova/chat', {
      message
    }),

}