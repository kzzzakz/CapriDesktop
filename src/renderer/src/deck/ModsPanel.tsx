import React, { useEffect, useRef, useState } from 'react'
import { Check, Download, ExternalLink, Image as ImageIcon, Palette, Pencil, Plus, RotateCcw, Sparkles, Trash2, Upload, Volume2 } from 'lucide-react'
import {
  DEFAULT_THEME_COLORS,
  SPRITE_SLOTS,
  THEME_PRESETS,
  normalizeTheme,
  type ModThemeColors,
  type ModVoicePreset,
  type ModsStatePayload,
  type SpriteSlot
} from '../../../shared/character-mod'
import { applyModThemeColors } from '../utils/modTheme'
import { useUiLang } from '../utils/useUiLang'

// Original Capri sprites & videos shown as base previews when creating or editing a mod
import defStanding from '../assets/capri/standing/standing.webp'
import defWalking from '../assets/capri/walking/walking.webp'
import defTalking from '../assets/Capri2_Trim.mp4'
import defHappy from '../assets/capri/happy/happy.webp'
import defCurious from '../assets/capri/curious/curious.webp'
import defIdle from '../assets/capri/idle/idle.webp'
import defIdleFront from '../assets/capri/idle_front/idle_front.webp'
import defSleep from '../assets/capri/sleep/sleep.webp'
import defAsustada from '../assets/capri_asustada.mp4'
import defOjos from '../assets/capri/ojos/ojos.webp'
import defOjos2 from '../assets/ojos2.mp4'
import defClosed from '../assets/capri/closed/closed.webp'

const MODS_HUB_URL = 'https://capri-mods-hub.vercel.app'

const ORIGINAL_SPRITES: Record<SpriteSlot, { src: string; isVideo?: boolean }> = {
  standing: { src: defStanding },
  walking: { src: defWalking },
  talking: { src: defTalking, isVideo: true },
  happy: { src: defHappy },
  curious: { src: defCurious },
  idle: { src: defIdle },
  idle_front: { src: defIdleFront },
  sleep: { src: defSleep },
  asustada: { src: defAsustada, isVideo: true },
  ojos: { src: defOjos },
  ojos2: { src: defOjos2, isVideo: true },
  closed: { src: defClosed }
}

const SLOT_LABELS: Record<SpriteSlot, { en: string; es: string }> = {
  standing: { en: 'Standing', es: 'Parada' },
  walking: { en: 'Walking', es: 'Caminando' },
  talking: { en: 'Talking', es: 'Hablando' },
  happy: { en: 'Happy', es: 'Feliz' },
  curious: { en: 'Curious / Thinking', es: 'Curiosa / Pensando' },
  idle: { en: 'Idle / Sitting', es: 'Sentada / Idle' },
  idle_front: { en: 'Front Pose', es: 'Frente' },
  sleep: { en: 'Sleeping', es: 'Durmiendo' },
  asustada: { en: 'Scared / Shaken', es: 'Asustada' },
  ojos: { en: 'Eye Mode', es: 'Modo Ojo' },
  ojos2: { en: 'Gaming Eyes', es: 'Ojos Gaming' },
  closed: { en: 'Closing / Alert', es: 'Cerrando / Alerta' }
}

const COLOR_LABELS: { key: keyof ModThemeColors; en: string; es: string }[] = [
  { key: 'primary', en: 'Primary Accent', es: 'Color principal' },
  { key: 'primaryHi', en: 'Highlight', es: 'Resaltado' },
  { key: 'primaryDim', en: 'Muted Accent', es: 'Principal suave' },
  { key: 'accent', en: 'Secondary / Online', es: 'Secundario / Online' },
  { key: 'yellow', en: 'Warning / Tag', es: 'Amarillo / Aviso' },
  { key: 'bg', en: 'Background', es: 'Fondo' },
  { key: 'panel', en: 'Panel Surface', es: 'Paneles' },
  { key: 'text', en: 'Text', es: 'Texto' },
  { key: 'muted', en: 'Muted Text', es: 'Texto secundario' }
]

export const ModsPanel: React.FC = () => {
  const isEs = useUiLang() === 'es'
  const [state, setState] = useState<ModsStatePayload>({ activeModId: null, activeMod: null, mods: [] })
  const activeModRef = useRef(state.activeMod)
  activeModRef.current = state.activeMod

  const [editingId, setEditingId] = useState<string | null>(null)
  const [showStudio, setShowStudio] = useState(false)
  const [status, setStatus] = useState<string>('')
  const [busy, setBusy] = useState(false)

  // Studio fields
  const [name, setName] = useState('')
  const [characterName, setCharacterName] = useState('')
  const [wakeWords, setWakeWords] = useState('')
  const [author, setAuthor] = useState('')
  const [description, setDescription] = useState('')
  const [tags, setTags] = useState('character, custom')
  const [systemPrompt, setSystemPrompt] = useState('')
  const [tone, setTone] = useState<'default' | 'warm' | 'calm' | 'chaotic'>('default')
  const [teasing, setTeasing] = useState<'default' | 'none' | 'light' | 'heavy'>('default')
  const [theme, setTheme] = useState<ModThemeColors>({ ...DEFAULT_THEME_COLORS })
  const [sprites, setSprites] = useState<Partial<Record<SpriteSlot, string>>>({})
  const [includeVoice, setIncludeVoice] = useState(true)
  const [capturedVoice, setCapturedVoice] = useState<ModVoicePreset | undefined>(undefined)

  const refresh = async () => {
    const res = await window.api.mods.list()
    setState(res)
  }

  useEffect(() => {
    void refresh()
    const unsub = window.api.mods.onChanged((next) => setState(next))
    return () => {
      unsub()
      // If the user was previewing unsaved theme colors in the studio and switched tabs or closed
      // Settings, always revert to the actually active mod's theme (or original Capri colors)
      applyModThemeColors(activeModRef.current?.theme ?? null)
    }
  }, [])

  const closeStudioAndRevertPreview = () => {
    setShowStudio(false)
    applyModThemeColors(activeModRef.current?.theme ?? null)
  }

  const openNewStudio = async (fromOriginal = false) => {
    setEditingId(null)
    setName(fromOriginal ? 'Capri Custom' : '')
    setCharacterName(fromOriginal ? 'Capri' : '')
    setWakeWords(fromOriginal ? 'capri' : '')
    setAuthor('')
    setDescription(fromOriginal ? (isEs ? 'Versión personalizada basada en Capri original.' : 'Customized version based on original Capri.') : '')
    setTags('character, custom')
    setTheme({ ...DEFAULT_THEME_COLORS })
    setSprites({})
    setIncludeVoice(true)
    try {
      const [promptInfo, voice] = await Promise.all([
        window.api.agent.getSystemPrompt(),
        window.api.mods.captureVoice()
      ])
      setSystemPrompt(fromOriginal ? promptInfo?.defaultPrompt || promptInfo?.prompt || '' : promptInfo?.prompt || '')
      setTone((promptInfo?.tone as any) || 'default')
      setTeasing((promptInfo?.teasing as any) || 'default')
      setCapturedVoice(voice)
    } catch {}
    setShowStudio(true)
    setStatus('')
  }

  const openEditStudio = async (id: string) => {
    const mod = await window.api.mods.get(id)
    if (!mod) return
    setEditingId(mod.id)
    setName(mod.name)
    setCharacterName(mod.characterName)
    setWakeWords((mod.wakeWords || []).join(', '))
    setAuthor(mod.author || '')
    setDescription(mod.description || '')
    setTags((mod.tags || []).join(', '))
    setSystemPrompt(mod.systemPrompt || '')
    setTone(mod.tone || 'default')
    setTeasing(mod.teasing || 'default')
    setTheme(normalizeTheme(mod.theme))
    setSprites(mod.sprites || {})
    setCapturedVoice(mod.voice)
    setIncludeVoice(!!mod.voice)
    setShowStudio(true)
    setStatus('')
  }

  const handlePickSprite = async (slot: SpriteSlot) => {
    const res = await window.api.mods.pickSprite()
    if (res.canceled) return
    if (res.error || !res.dataUrl) {
      setStatus(res.error || (isEs ? 'No se pudo cargar el archivo.' : 'Could not load sprite file.'))
      return
    }
    setSprites((prev) => ({ ...prev, [slot]: res.dataUrl }))
  }

  const handleSave = async (andExport = false) => {
    const cleanChar = characterName.trim() || name.trim()
    const cleanName = name.trim() || cleanChar
    if (!cleanChar) {
      setStatus(isEs ? 'Poné un nombre para el personaje.' : 'Enter a character name first.')
      return
    }
    setBusy(true)
    setStatus('')
    try {
      const res = await window.api.mods.save({
        id: editingId || undefined,
        name: cleanName,
        characterName: cleanChar,
        wakeWords: wakeWords.split(',').map((s) => s.trim()).filter(Boolean),
        author: author.trim() || 'Community',
        description: description.trim(),
        tags: tags.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean),
        systemPrompt: systemPrompt.trim() || undefined,
        tone,
        teasing,
        theme,
        sprites,
        includeCurrentVoice: includeVoice && !capturedVoice,
        voice: includeVoice ? capturedVoice : undefined,
        activate: true
      })
      if (!res.ok || !res.mod) {
        setStatus(res.error || (isEs ? 'No se pudo guardar el mod.' : 'Failed to save mod.'))
        return
      }
      if (res.state) {
        setState(res.state)
        activeModRef.current = res.state.activeMod
        applyModThemeColors(res.state.activeMod?.theme ?? null)
      }
      if (andExport) {
        const exp = await window.api.mods.export(res.mod.id)
        if (exp.ok) {
          setStatus(isEs ? `Mod guardado, activado y exportado en: ${exp.path}` : `Mod saved, activated and exported to: ${exp.path}`)
        } else if (!exp.canceled) {
          setStatus(exp.error || 'Export failed.')
        }
      } else {
        setStatus(isEs ? `Mod "${res.mod.name}" guardado y activado.` : `Mod "${res.mod.name}" saved and activated.`)
      }
      setShowStudio(false)
    } finally {
      setBusy(false)
    }
  }

  const handleImport = async () => {
    setBusy(true)
    setStatus('')
    try {
      const res = await window.api.mods.import()
      if (res.canceled) return
      if (!res.ok || !res.mod) {
        setStatus(res.error || (isEs ? 'No se pudo importar el .caprimod.' : 'Could not import .caprimod file.'))
        return
      }
      if (res.state) {
        setState(res.state)
        activeModRef.current = res.state.activeMod
        applyModThemeColors(res.state.activeMod?.theme ?? null)
      }
      setStatus(isEs ? `Mod "${res.mod.name}" importado y activado.` : `Imported and activated "${res.mod.name}".`)
    } finally {
      setBusy(false)
    }
  }

  const handleExport = async (id: string) => {
    const res = await window.api.mods.export(id)
    if (res.ok) {
      setStatus(isEs ? `Paquete .caprimod exportado en: ${res.path}` : `Exported .caprimod bundle to: ${res.path}`)
    } else if (!res.canceled) {
      setStatus(res.error || 'Export failed.')
    }
  }

  const handleActivate = async (id: string | null) => {
    const next = await window.api.mods.activate(id)
    setState(next)
    activeModRef.current = next.activeMod
    applyModThemeColors(next.activeMod?.theme ?? null)
    setStatus(
      id
        ? isEs
          ? `Mod activado (${next.activeMod?.characterName || id}).`
          : `Activated mod (${next.activeMod?.characterName || id}).`
        : isEs
          ? 'Volviste a Capri original (sprites, voz, prompt y colores originales restaurados).'
          : 'Restored default Capri (original sprites, voice, prompt and colors).'
    )
  }

  const handleDelete = async (id: string) => {
    const next = await window.api.mods.delete(id)
    setState(next)
    activeModRef.current = next.activeMod
    applyModThemeColors(next.activeMod?.theme ?? null)
    setStatus(isEs ? 'Mod eliminado.' : 'Mod deleted.')
  }

  const updateThemeColor = (key: keyof ModThemeColors, val: string) => {
    const next = { ...theme, [key]: val }
    setTheme(next)
    applyModThemeColors(next)
  }

  const refreshCapturedVoice = async () => {
    const v = await window.api.mods.captureVoice()
    setCapturedVoice(v)
    setIncludeVoice(true)
    setStatus(isEs ? `Voz actual capturada (${v.provider || 'edge-tts'}, sin API keys).` : `Captured current voice (${v.provider || 'edge-tts'}, API keys stripped).`)
  }

  const customSpriteCount = Object.keys(sprites).length

  return (
    <div className="flex flex-col h-full min-h-0">
      <div className="flex items-center justify-between px-5 py-3.5 border-b border-[var(--cp-red-line)] shrink-0">
        <span className="cp-title text-[18px] text-[var(--cp-red)] flex items-center gap-2">
          <Sparkles size={16} /> {isEs ? 'Mods y Personajes' : 'Character Mods'}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void window.api.game.openExternal(MODS_HUB_URL)}
            title={MODS_HUB_URL}
            className="cp-cut flex items-center gap-1.5 px-3 py-1 bg-[var(--cp-surface)] border border-[var(--cp-cyan)] text-[13px] text-[var(--cp-cyan)] hover:bg-[var(--cp-active-bg)] hover:text-white cursor-pointer transition-colors"
          >
            <ExternalLink size={13} />
            {isEs ? 'Descargar Mods' : 'Download Mods'}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleImport()}
            className="cp-cut flex items-center gap-1.5 px-3 py-1 bg-[var(--cp-surface)] border border-[var(--cp-red-line)] text-[13px] text-[var(--cp-text)] hover:border-[var(--cp-red)] cursor-pointer"
          >
            <Upload size={13} className="text-[var(--cp-cyan)]" />
            {isEs ? 'Importar .caprimod' : 'Import .caprimod'}
          </button>
          <button
            type="button"
            onClick={() => (showStudio ? closeStudioAndRevertPreview() : void openNewStudio(false))}
            className="cp-btn flex items-center gap-1.5 px-3 py-1 text-[12px]"
          >
            <Plus size={13} />
            {showStudio ? (isEs ? 'Ver lista' : 'Back to list') : isEs ? 'Crear Mod' : 'Create Mod'}
          </button>
        </div>
      </div>

      <div className="cp-scroll flex-1 min-h-0 overflow-y-auto p-5 space-y-4 text-[13px] text-[var(--cp-text)]">
        {status && (
          <div className="p-2.5 bg-black/70 border border-[var(--cp-cyan)] text-[var(--cp-cyan)] text-[12px]">
            {status}
          </div>
        )}

        {!showStudio ? (
          <>
            <p className="text-[var(--cp-muted)]">
              {isEs
                ? 'Cambiá los sprites, el nombre, la voz, la personalidad y los colores de la interfaz para transformar a Capri en cualquier personaje. Podés editar desde Capri Original o importar un .caprimod.'
                : 'Swap sprites, character name, wake words, voice preset, personality prompt, and UI colors to turn Capri into any character. Edit from Original Capri or import a .caprimod pack.'}
            </p>

            {/* Default Capri Original — displayed as a full base mod card with Edit & Restore */}
            <div
              className={`p-3 border flex items-center gap-3 ${
                state.activeModId === null
                  ? 'bg-[var(--cp-red-fill)] border-[var(--cp-red)]'
                  : 'bg-black/50 border-stone-800'
              }`}
            >
              <div className="w-14 h-14 bg-black/80 border border-stone-800 shrink-0 flex items-center justify-center overflow-hidden">
                <img src={defStanding} alt="Capri Original" className="w-full h-full object-contain" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-bold text-[15px] text-white">Capri (Original)</span>
                  <span className="text-[11px] text-[var(--cp-cyan)] font-mono">@Capri</span>
                  {state.activeModId === null && (
                    <span className="text-[10px] px-1.5 py-0.5 bg-[var(--cp-red)] text-black font-bold uppercase">
                      {isEs ? 'Activo' : 'Active'}
                    </span>
                  )}
                </div>
                <p className="text-[12px] text-[var(--cp-muted)] truncate">
                  {isEs ? 'Base oficial: sprites originales, tema Night City Red y personalidad de Proyecto Capricornio.' : 'Official base: original sprites, Night City Red theme and Project Capricorn persona.'}
                </p>
                <div className="flex items-center gap-2 mt-1 text-[11px] text-stone-400 flex-wrap">
                  <span>12 sprites</span>
                  <span>• Prompt</span>
                  <span>• {isEs ? 'Voz' : 'Voice'}</span>
                  <span>• {isEs ? 'Tema' : 'Theme'}</span>
                  <span className="inline-block w-3 h-3 rounded-full border border-white/30" style={{ background: DEFAULT_THEME_COLORS.primary }} />
                  <span className="inline-block w-3 h-3 rounded-full border border-white/30" style={{ background: DEFAULT_THEME_COLORS.accent }} />
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {state.activeModId !== null && (
                  <button
                    type="button"
                    onClick={() => void handleActivate(null)}
                    className="cp-btn px-2.5 py-1 text-[11px] flex items-center gap-1"
                  >
                    <RotateCcw size={12} /> {isEs ? 'Usar original' : 'Use original'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void openNewStudio(true)}
                  className="px-2.5 py-1 bg-black border border-stone-700 hover:border-[var(--cp-cyan)] text-[var(--cp-text)] text-[11px] flex items-center gap-1 cursor-pointer"
                  title={isEs ? 'Crear un mod personalizado a partir de Capri original' : 'Create a customized mod starting from original Capri'}
                >
                  <Pencil size={11} /> {isEs ? 'Editar' : 'Edit'}
                </button>
              </div>
            </div>

            {/* Installed Custom Mods */}
            {state.mods.length === 0 ? (
              <div className="p-6 border border-dashed border-stone-800 text-center text-[var(--cp-muted)] space-y-3">
                <p>{isEs ? 'Todavía no creaste ni importaste mods personalizados.' : 'No custom character mods installed yet.'}</p>
                <p className="text-[12px]">
                  {isEs ? 'Hacé clic en "Editar" en Capri (Original), "Crear Mod" o descargá un .caprimod desde la página de mods.' : 'Click "Edit" on Capri (Original), "Create Mod", or download a .caprimod from the Mods Hub.'}
                </p>
                <div className="pt-1 flex justify-center">
                  <button
                    type="button"
                    onClick={() => void window.api.game.openExternal(MODS_HUB_URL)}
                    className="cp-cut inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[var(--cp-surface)] border border-[var(--cp-cyan)] text-[12px] text-[var(--cp-cyan)] hover:bg-[var(--cp-active-bg)] hover:text-white cursor-pointer transition-colors"
                  >
                    <ExternalLink size={13} />
                    {isEs ? 'Ir a la página de descarga de mods' : 'Open Mods Download Page'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3">
                {state.mods.map((m) => {
                  const active = state.activeModId === m.id
                  return (
                    <div
                      key={m.id}
                      className={`p-3 border flex items-center gap-3 ${
                        active ? 'bg-[var(--cp-red-fill)] border-[var(--cp-red)]' : 'bg-black/50 border-stone-800'
                      }`}
                    >
                      <div className="w-14 h-14 bg-black/80 border border-stone-800 shrink-0 flex items-center justify-center overflow-hidden">
                        {m.preview ? (
                          m.preview.startsWith('data:video/') ? (
                            <video src={m.preview} muted autoPlay loop playsInline className="w-full h-full object-contain" />
                          ) : (
                            <img src={m.preview} alt={m.name} className="w-full h-full object-contain" />
                          )
                        ) : (
                          <img src={defStanding} alt={m.name} className="w-full h-full object-contain opacity-75" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-[15px] text-white truncate">{m.name}</span>
                          <span className="text-[11px] text-[var(--cp-cyan)] font-mono">@{m.characterName}</span>
                          {active && (
                            <span className="text-[10px] px-1.5 py-0.5 bg-[var(--cp-red)] text-black font-bold uppercase">
                              {isEs ? 'Activo' : 'Active'}
                            </span>
                          )}
                        </div>
                        <p className="text-[12px] text-[var(--cp-muted)] truncate">
                          {m.description || (isEs ? `Por ${m.author}` : `By ${m.author}`)}
                        </p>
                        <div className="flex items-center gap-2 mt-1 text-[11px] text-stone-400 flex-wrap">
                          <span>{m.spriteCount > 0 ? `${m.spriteCount} custom sprites` : isEs ? 'Sprites originales' : 'Original sprites'}</span>
                          {m.hasPrompt && <span>• Prompt</span>}
                          {m.hasVoice && <span>• {isEs ? 'Voz' : 'Voice'}</span>}
                          {m.hasTheme && <span>• {isEs ? 'Tema' : 'Theme'}</span>}
                          {m.theme?.primary && (
                            <span
                              className="inline-block w-3 h-3 rounded-full border border-white/30"
                              style={{ background: m.theme.primary }}
                            />
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {!active && (
                          <button
                            type="button"
                            onClick={() => void handleActivate(m.id)}
                            className="cp-btn px-2.5 py-1 text-[11px] flex items-center gap-1"
                          >
                            <Check size={12} /> {isEs ? 'Usar' : 'Use'}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => void openEditStudio(m.id)}
                          className="px-2 py-1 bg-black border border-stone-700 hover:border-stone-500 text-[11px] cursor-pointer"
                        >
                          {isEs ? 'Editar' : 'Edit'}
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleExport(m.id)}
                          title={isEs ? 'Exportar .caprimod' : 'Export .caprimod'}
                          className="p-1.5 bg-black border border-stone-700 hover:border-[var(--cp-cyan)] text-[var(--cp-cyan)] cursor-pointer"
                        >
                          <Download size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDelete(m.id)}
                          title={isEs ? 'Eliminar mod' : 'Delete mod'}
                          className="p-1.5 bg-black border border-stone-700 hover:border-red-500 text-red-400 cursor-pointer"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </>
        ) : (
          /* Mod Creator / Editor Studio */
          <div className="space-y-4">
            <div className="p-2.5 bg-[var(--cp-surface)] border border-[var(--cp-red-line)] flex items-center justify-between gap-2 text-[12px]">
              <span className="text-[var(--cp-text)]">
                {editingId
                  ? isEs
                    ? `Editando mod "${name || editingId}" — los cambios de color se previsualizan en vivo; tocá Guardar para aplicarlos.`
                    : `Editing "${name || editingId}" — color changes preview live; click Save to keep them.`
                  : isEs
                    ? 'Creando un nuevo mod sobre la base de Capri Original — tocá Guardar para agregarlo a tu lista o Cancelar para volver.'
                    : 'Creating a new mod based on Original Capri — click Save to add it to your list or Cancel to revert.'}
              </span>
            </div>

            {/* Basic identity */}
            <div className="p-3 bg-black/60 border border-[var(--cp-border)] space-y-3">
              <div className="font-bold text-[14px] text-[var(--cp-red)]">
                1. {isEs ? 'Identidad del personaje' : 'Character Identity'}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-[12px] text-[var(--cp-muted)]">{isEs ? 'Nombre del personaje (reemplaza "Capri")' : 'Character Name (replaces "Capri")'}</span>
                  <input
                    value={characterName}
                    onChange={(e) => {
                      setCharacterName(e.target.value)
                      if (!editingId && !name) setName(e.target.value)
                    }}
                    placeholder="Lucy, Rebecca, Cortana..."
                    className="w-full bg-black border border-stone-700 px-2.5 py-1.5 text-white outline-none focus:border-[var(--cp-red)]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-[12px] text-[var(--cp-muted)]">{isEs ? 'Nombre del Mod / Pack' : 'Mod / Pack Name'}</span>
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Lucy Edgerunners Pack"
                    className="w-full bg-black border border-stone-700 px-2.5 py-1.5 text-white outline-none focus:border-[var(--cp-red)]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-[12px] text-[var(--cp-muted)]">{isEs ? 'Palabras de activación (separadas por coma)' : 'Wake Words (comma-separated)'}</span>
                  <input
                    value={wakeWords}
                    onChange={(e) => setWakeWords(e.target.value)}
                    placeholder="lucy, lucyna"
                    className="w-full bg-black border border-stone-700 px-2.5 py-1.5 text-white outline-none focus:border-[var(--cp-red)]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-[12px] text-[var(--cp-muted)]">{isEs ? 'Autor' : 'Author'}</span>
                  <input
                    value={author}
                    onChange={(e) => setAuthor(e.target.value)}
                    placeholder="Your nickname"
                    className="w-full bg-black border border-stone-700 px-2.5 py-1.5 text-white outline-none focus:border-[var(--cp-red)]"
                  />
                </label>
              </div>
              <label className="block space-y-1">
                <span className="text-[12px] text-[var(--cp-muted)]">{isEs ? 'Descripción' : 'Description'}</span>
                <input
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={isEs ? 'Sprites custom + voz + personalidad...' : 'Custom sprites + voice preset + personality...'}
                  className="w-full bg-black border border-stone-700 px-2.5 py-1.5 text-white outline-none focus:border-[var(--cp-red)]"
                />
              </label>
            </div>

            {/* Theme colors */}
            <div className="p-3 bg-black/60 border border-[var(--cp-border)] space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[14px] text-[var(--cp-red)] flex items-center gap-1.5">
                  <Palette size={14} /> 2. {isEs ? 'Colores de la interfaz (base: Capri Original)' : 'Interface Theme Colors (base: Original Capri)'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const def = { ...DEFAULT_THEME_COLORS }
                    setTheme(def)
                    applyModThemeColors(def)
                  }}
                  className="text-[11px] text-[var(--cp-cyan)] hover:text-white flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw size={11} /> {isEs ? 'Restablecer colores originales' : 'Reset original colors'}
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {THEME_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setTheme({ ...p.colors })
                      applyModThemeColors(p.colors)
                    }}
                    className="flex items-center gap-1.5 px-2 py-1 bg-black border border-stone-700 hover:border-white text-[11px] cursor-pointer"
                  >
                    <span className="w-3 h-3 rounded-full" style={{ background: p.colors.primary }} />
                    <span className="w-2 h-2 rounded-full" style={{ background: p.colors.accent }} />
                    <span>{p.name}</span>
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-3 gap-2">
                {COLOR_LABELS.map((c) => (
                  <label key={c.key} className="flex items-center gap-2 bg-black/70 border border-stone-800 px-2 py-1.5 cursor-pointer">
                    <input
                      type="color"
                      value={theme[c.key]}
                      onChange={(e) => updateThemeColor(c.key, e.target.value)}
                      className="w-6 h-6 bg-transparent border-0 cursor-pointer"
                    />
                    <span className="text-[11px] truncate">{isEs ? c.es : c.en}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Sprites — every slot previews original Capri so the user sees exactly what they replace */}
            <div className="p-3 bg-black/60 border border-[var(--cp-border)] space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <span className="font-bold text-[14px] text-[var(--cp-red)] flex items-center gap-1.5">
                  <ImageIcon size={14} /> 3. {isEs ? 'Sprites y animaciones (PNG, GIF, WebP o MP4)' : 'Sprites & Animations (PNG, GIF, WebP or MP4)'}
                </span>
                <span className="text-[11px] font-mono text-[var(--cp-cyan)]">
                  {customSpriteCount}/{SPRITE_SLOTS.length} {isEs ? 'reemplazados' : 'customized'}
                </span>
              </div>
              <p className="text-[12px] text-[var(--cp-muted)]">
                {isEs
                  ? 'Cada casilla muestra el sprite original de Capri como referencia. Reemplazá los que quieras; los que no toques usarán tu sprite de "Parada" (si subiste alguno) o el original.'
                  : 'Each slot shows Capri’s original sprite as reference. Swap whichever ones you want; untouched slots fall back to your Standing sprite (if set) or original Capri.'}
              </p>
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                {SPRITE_SLOTS.map((slot) => {
                  const customSrc = sprites[slot]
                  const fallback = ORIGINAL_SPRITES[slot]
                  const displaySrc = customSrc || fallback.src
                  const isVideo = customSrc ? customSrc.startsWith('data:video/') : !!fallback.isVideo
                  return (
                    <div
                      key={slot}
                      className={`p-2 bg-black/70 border flex flex-col items-center gap-1.5 ${
                        customSrc ? 'border-[var(--cp-cyan)]' : 'border-stone-800'
                      }`}
                    >
                      <div className="flex items-center justify-between w-full gap-1">
                        <span className="text-[11px] text-stone-200 font-semibold truncate">
                          {isEs ? SLOT_LABELS[slot].es : SLOT_LABELS[slot].en}
                        </span>
                        <span
                          className={`text-[9px] px-1 py-0.2 font-mono uppercase shrink-0 ${
                            customSrc ? 'bg-[var(--cp-cyan)] text-black font-bold' : 'bg-stone-800 text-stone-400'
                          }`}
                        >
                          {customSrc ? 'CUSTOM' : 'ORIG'}
                        </span>
                      </div>
                      <div className="w-20 h-20 bg-black border border-stone-800 flex items-center justify-center overflow-hidden">
                        {isVideo ? (
                          <video src={displaySrc} muted autoPlay loop playsInline className="w-full h-full object-contain" />
                        ) : (
                          <img src={displaySrc} alt={slot} className="w-full h-full object-contain" />
                        )}
                      </div>
                      <div className="flex items-center gap-1 w-full">
                        <button
                          type="button"
                          onClick={() => void handlePickSprite(slot)}
                          className="flex-1 py-0.5 bg-[var(--cp-surface)] border border-[var(--cp-border)] hover:border-[var(--cp-cyan)] text-[11px] cursor-pointer"
                        >
                          {customSrc ? (isEs ? 'Cambiar' : 'Swap') : isEs ? 'Reemplazar' : 'Replace'}
                        </button>
                        {customSrc && (
                          <button
                            type="button"
                            title={isEs ? 'Volver al sprite original' : 'Revert to original sprite'}
                            onClick={() =>
                              setSprites((prev) => {
                                const next = { ...prev }
                                delete next[slot]
                                return next
                              })
                            }
                            className="px-1.5 py-0.5 bg-black border border-stone-700 hover:border-red-500 text-red-400 text-[11px] cursor-pointer"
                          >
                            ↺
                          </button>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Personality & Voice */}
            <div className="p-3 bg-black/60 border border-[var(--cp-border)] space-y-3">
              <div className="font-bold text-[14px] text-[var(--cp-red)] flex items-center gap-1.5">
                <Volume2 size={14} /> 4. {isEs ? 'Personalidad y Voz del personaje' : 'Character Personality & Voice'}
              </div>
              <label className="block space-y-1">
                <span className="text-[12px] text-[var(--cp-muted)]">
                  {isEs ? 'Prompt de personalidad (usá {name} para el nombre del usuario)' : 'Personality system prompt (use {name} for the user)'}
                </span>
                <textarea
                  rows={5}
                  value={systemPrompt}
                  onChange={(e) => setSystemPrompt(e.target.value)}
                  className="w-full bg-black border border-stone-700 p-2 text-[12px] text-white outline-none focus:border-[var(--cp-red)] font-mono"
                />
              </label>
              <div className="flex items-center justify-between flex-wrap gap-2 pt-1">
                <label className="flex items-center gap-2 text-[12px] cursor-pointer">
                  <input type="checkbox" checked={includeVoice} onChange={(e) => setIncludeVoice(e.target.checked)} />
                  <span>
                    {isEs
                      ? `Incluir configuración de voz (${capturedVoice?.provider || 'actual'} — nunca exporta API keys)`
                      : `Bundle voice settings (${capturedVoice?.provider || 'current'} — API keys are never exported)`}
                  </span>
                </label>
                <button
                  type="button"
                  onClick={() => void refreshCapturedVoice()}
                  className="px-2.5 py-1 bg-black border border-stone-700 hover:border-[var(--cp-cyan)] text-[11px] text-[var(--cp-cyan)] cursor-pointer"
                >
                  {isEs ? 'Capturar voz actual' : 'Capture current voice'}
                </button>
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={closeStudioAndRevertPreview}
                className="px-3 py-1.5 bg-black border border-stone-700 text-stone-300 hover:text-white cursor-pointer"
              >
                {isEs ? 'Cancelar' : 'Cancel'}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleSave(false)}
                className="cp-cut px-4 py-1.5 bg-[var(--cp-surface)] border border-[var(--cp-cyan)] text-[var(--cp-cyan)] font-bold cursor-pointer"
              >
                {isEs ? 'Guardar y Activar' : 'Save & Activate'}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleSave(true)}
                className="cp-btn px-4 py-1.5 text-[12px]"
              >
                {isEs ? 'Guardar y Exportar .caprimod' : 'Save & Export .caprimod'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
