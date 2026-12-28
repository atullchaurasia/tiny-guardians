import type { Settings } from '../types'

export const DEFAULTS: Settings = { isOff: false, isCalm: false, terminalSize: 'big' }

const HELP = [
  'Tiny ninjas on your prompt.',
  '/guardians on     show them',
  '/guardians off    hide them',
  '/guardians calm   no idle play and no flashes ("on" ends it)',
  '/guardians demo   play every animation once; it stops when you send a message',
  'In a terminal:',
  '/guardians small  small and simple',
  '/guardians sharp  small, and like the desktop app. If the colors look wrong in',
  '                  VS Code, set terminal.integrated.minimumContrastRatio to 1',
  '/guardians big    just like the desktop app, at twice the size',
].join('\n')

/** What `/guardians <args>` changes and answers. */
export function command(
  args: string,
  now: Settings,
): { settings: Settings; text: string; isDemo?: true } {
  switch (args.trim().toLowerCase()) {
    case 'on':
      return { settings: { ...now, isOff: false, isCalm: false }, text: 'The ninjas are here.' }
    case 'off':
      return { settings: { ...now, isOff: true }, text: 'The ninjas are hidden.' }
    case 'calm':
      return { settings: { ...now, isOff: false, isCalm: true }, text: 'The ninjas are here, and calm.' }
    case 'demo':
      return {
        settings: { ...now, isOff: false },
        text: 'All 21 animations, one after the other. Send a message to stop.',
        isDemo: true,
      }
    case 'small':
      return { settings: { ...now, terminalSize: 'small' }, text: 'The ninjas are small in a terminal.' }
    case 'sharp':
      return { settings: { ...now, terminalSize: 'sharp' }, text: 'The ninjas are small and sharp in a terminal.' }
    case 'big':
      return { settings: { ...now, terminalSize: 'big' }, text: 'The ninjas are big in a terminal.' }
    default: {
      const state = now.isOff ? 'off' : now.isCalm ? 'calm' : 'on'
      return { settings: now, text: `${HELP}\nNow: ${state}, ${now.terminalSize}` }
    }
  }
}

/** Settings as stored, whatever an earlier version or another hand left there. */
export function parse(stored: unknown): Settings {
  if (typeof stored !== 'object' || stored === null) return DEFAULTS

  return {
    isOff: 'isOff' in stored && stored.isOff === true,
    isCalm: 'isCalm' in stored && stored.isCalm === true,
    // Earlier versions saved a `size` while the look was being tried out. It is
    // left behind, so that everyone starts with the desktop's art.
    terminalSize:
      'terminalSize' in stored && (stored.terminalSize === 'small' || stored.terminalSize === 'sharp')
        ? stored.terminalSize
        : 'big',
  }
}
