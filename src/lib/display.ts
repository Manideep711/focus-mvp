import { useSyncExternalStore } from 'react'

/**
 * Display preferences are sensory settings for this device, so they live in localStorage
 * rather than in the synced workspace. They are applied to <html> before the first render.
 */
export interface DisplayPrefs {
  theme: 'dark' | 'light'
  motion: 'system' | 'reduced'
  text: 'default' | 'large'
}
const KEY = 'focus.display.v1'
const defaults: DisplayPrefs = { theme: 'dark', motion: 'system', text: 'default' }
const listeners = new Set<() => void>()
let current = read()

function read(): DisplayPrefs {
  try {
    const stored = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<DisplayPrefs>
    return {
      theme: stored.theme === 'light' ? 'light' : 'dark',
      motion: stored.motion === 'reduced' ? 'reduced' : 'system',
      text: stored.text === 'large' ? 'large' : 'default',
    }
  } catch {
    return defaults
  }
}
export function applyDisplay(prefs: DisplayPrefs = current) {
  const root = document.documentElement
  root.dataset.theme = prefs.theme
  root.dataset.motion = prefs.motion
  root.dataset.text = prefs.text
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', prefs.theme === 'light' ? '#e9ede3' : '#121310')
}
export function setDisplay(change: Partial<DisplayPrefs>) {
  current = { ...current, ...change }
  try {
    localStorage.setItem(KEY, JSON.stringify(current))
  } catch {
    // Storage can be unavailable; the setting still applies for this visit.
  }
  applyDisplay()
  listeners.forEach((l) => l())
}
export function useDisplay() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => current,
  )
}
const systemReduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
/** True when the device asks for reduced motion or the user turned motion off in Focus. */
export function useReducedMotion() {
  const prefs = useDisplay()
  const system = useSyncExternalStore((l) => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    query.addEventListener('change', l)
    return () => query.removeEventListener('change', l)
  }, systemReduced)
  return prefs.motion === 'reduced' || system
}
