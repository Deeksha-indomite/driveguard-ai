import { readSettings } from '../storage/settingsStore'

const MSG = 'Possible fatigue indicators detected. Consider stopping somewhere safe to rest.'
let last = -Infinity

export function resetAlerts() {
  last = -Infinity
}

export function maybeAlert(now: number): string | null {
  const s = readSettings()
  if (now - last < s.cooldown * 1000) return null
  last = now
  if (s.vibrate && 'vibrate' in navigator) navigator.vibrate([300, 100, 300])
  if (s.speech && 'speechSynthesis' in window) speechSynthesis.speak(new SpeechSynthesisUtterance(MSG))
  return MSG
}
