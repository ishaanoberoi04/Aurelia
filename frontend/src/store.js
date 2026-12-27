import { useSyncExternalStore } from 'react'
// Interface state only. Anything that changes every frame lives in the Director and never touches React.
let state = { view: 'journey', floor: 1, room: 0, hours: 19.75, ready: false, suiteReady: false, failed: false, hover: 0 }
const subs = new Set()
export const get = () => state
export function set(patch) {
  if (Object.keys(patch).every(k => Object.is(state[k], patch[k]))) return
  state = { ...state, ...patch }; subs.forEach(f => f(state))
}
export const subscribe = f => { subs.add(f); return () => subs.delete(f) }
export const useStore = pick => useSyncExternalStore(subscribe, () => pick(state))
