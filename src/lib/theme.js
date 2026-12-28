export const modes = ['System', 'Light', 'Dark', 'Custom']
export const defaults = { mode: 'System', accent: '#6745ed', background: '#f0efff' }
const key = 'pixelforge.pdf.appearance.v1'
const isColor = value => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value)

export function readTheme() {
  try {
    const item = JSON.parse(localStorage.getItem(key))
    if (item && modes.includes(item.mode) && isColor(item.accent) && isColor(item.background)) {
      return { mode: item.mode, accent: item.accent, background: item.background }
    }
  } catch { /* Private browsing can block storage. */ }
  return { ...defaults }
}

export function saveTheme(theme) {
  try {
    localStorage.setItem(key, JSON.stringify(theme))
    return true
  } catch { return false }
}

// Choose a readable foreground even when someone picks a very pale accent.
export function luminance(hex) {
  const [r, g, b] = hex.slice(1).match(/../g).map(pair => {
    const c = parseInt(pair, 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export function themeValues(theme, systemDark) {
  const custom = theme.mode === 'Custom'
  const dark = custom ? luminance(theme.background) < 0.26 :
    theme.mode === 'Dark' || (theme.mode === 'System' && systemDark)
  const accent = custom ? theme.accent : dark ? '#b7a5ff' : defaults.accent
  return {
    appearance: dark ? 'dark' : 'light',
    style: {
      '--accent': accent,
      '--on-accent': luminance(accent) > 0.179 ? '#080814' : '#ffffff',
      ...(custom ? { '--paper': theme.background } : {})
    }
  }
}
