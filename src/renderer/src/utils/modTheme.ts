/**
 * Applies the active character mod's UI theme CSS variables across the entire window
 * and provides a lightweight React hook to subscribe to character mod updates.
 */

import { useEffect, useState } from 'react'
import { themeToCssVars, type ModThemeColors, type ModsStatePayload, type ResolvedCharacterMod } from '../../../shared/character-mod'

const STYLE_ELEMENT_ID = 'capri-mod-theme-override'

let currentActiveMod: ResolvedCharacterMod | null = null
const listeners = new Set<(mod: ResolvedCharacterMod | null) => void>()

export function applyModThemeColors(theme?: Partial<ModThemeColors> | null): void {
  if (typeof document === 'undefined') return
  let el = document.getElementById(STYLE_ELEMENT_ID) as HTMLStyleElement | null
  if (!theme || !Object.keys(theme).length) {
    if (el) el.remove()
    return
  }
  const vars = themeToCssVars(theme)
  const decls = Object.entries(vars)
    .map(([k, v]) => `  ${k}: ${v} !important;`)
    .join('\n')
  if (!el) {
    el = document.createElement('style')
    el.id = STYLE_ELEMENT_ID
    document.head.appendChild(el)
  }
  el.textContent = `:root, .cp-vars {\n${decls}\n}`
}

function setMod(mod: ResolvedCharacterMod | null): void {
  currentActiveMod = mod
  applyModThemeColors(mod?.theme)
  for (const fn of listeners) fn(mod)
}

let initialized = false

export function initModThemeSync(): void {
  if (initialized || typeof window === 'undefined' || !window.api?.mods) return
  initialized = true
  window.api.mods
    .list()
    .then((state: ModsStatePayload) => setMod(state?.activeMod ?? null))
    .catch(() => {})
  window.api.mods.onChanged((state: ModsStatePayload) => {
    setMod(state?.activeMod ?? null)
  })
}

export function getActiveCharacterName(): string {
  return currentActiveMod?.characterName || 'Capri'
}

export function useActiveMod(): ResolvedCharacterMod | null {
  const [mod, setLocal] = useState<ResolvedCharacterMod | null>(() => currentActiveMod)
  useEffect(() => {
    initModThemeSync()
    setLocal(currentActiveMod)
    const listener = (next: ResolvedCharacterMod | null) => setLocal(next)
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  }, [])
  return mod
}
