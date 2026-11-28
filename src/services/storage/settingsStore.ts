export type Settings = {
  consent: boolean
  speech: boolean
  vibrate: boolean
  shareLocation: boolean
  cooldown: number
  contact: string
}

const DEFAULTS: Settings = { consent: false, speech: false, vibrate: true, shareLocation: false, cooldown: 30, contact: '' }

export function readSettings(): Settings {
  try {
    const s = localStorage.getItem('dg_settings')
    return s ? { ...DEFAULTS, ...JSON.parse(s) } : DEFAULTS
  } catch {
    return DEFAULTS
  }
}
