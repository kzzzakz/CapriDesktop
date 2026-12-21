/** Always-listening filter: only utterances that mention Capri (or match a macro) get an answer. */

import { macroService } from './macro-service'
import { modService } from './mod-service'

export interface WakeCheckResult {
  addressed: boolean
  /** Text with the wake word removed, ready to send as a prompt */
  text: string
  reason: 'wake_word' | 'macro' | 'game' | 'none'
}

const WAKE_PREFIX = '(?:hey\\s+|hola\\s+|oye\\s+|oi\\s+|ey\\s+|che\\s+|ok\\s+|okay\\s+)?'
const DEFAULT_WAKE_WORD =
  /\b(?:hey\s+|hola\s+|oye\s+|oi\s+|ey\s+|che\s+|ok\s+|okay\s+)?(?:capri|kapri|capry|kapry|capr[ií]e?|cabri|caprii|capricornio|capricorn|caprice)\b[,.!?:;]*/i

function buildActiveWakeRegex(): RegExp {
  try {
    const custom = modService.getActiveWakeWords()
    if (!custom.length) return DEFAULT_WAKE_WORD
    const escaped = custom.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')
    return new RegExp(`(?:^|[^\\p{L}\\p{N}])(?:${WAKE_PREFIX})(?:${escaped}|capri|kapri|capry|cabri)(?![\\p{L}\\p{N}])[,.!?:;]*`, 'iu')
  } catch {
    return DEFAULT_WAKE_WORD
  }
}

// Things Whisper "hears" in silence/noise
const HALLUCINATIONS = /^(?:thank you\.?|thanks for watching!?|gracias\.?|subt[ií]tulos.*|subtitles by.*|\.+|you|bye\.?)$/i

export function checkAddressed(raw: string): WakeCheckResult {
  const text = (raw || '').trim()
  if (!text || HALLUCINATIONS.test(text)) return { addressed: false, text: '', reason: 'none' }

  const wakeRe = buildActiveWakeRegex()
  if (wakeRe.test(text)) {
    const stripped = text
      .replace(wakeRe, ' ')
      .replace(/^[\s,.!?:;-]+/, '')
      .replace(/[\s,;:-]+$/, '')
      .replace(/\s+/g, ' ')
      .trim()
    // "Capri?" (or custom character name) alone still counts: answers like a friend who heard their name
    return { addressed: true, text: stripped || text, reason: 'wake_word' }
  }

  try {
    const macro = macroService.findMatch(text, 0.9)
    if (macro) return { addressed: true, text, reason: 'macro' }
  } catch {}

  return { addressed: false, text: '', reason: 'none' }
}
