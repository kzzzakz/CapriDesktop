import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { test } from 'node:test'
import ts from 'typescript'

function load(file) {
  const source = readFileSync(new URL(`../${file}`, import.meta.url), 'utf8')
  const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } })
  const lib = {}
  runInNewContext(outputText, { exports: lib })
  return lib
}

const {
  validateModPackage,
  themeToCssVars,
  sanitizeModId,
  DEFAULT_THEME_COLORS
} = load('src/shared/character-mod.ts')

test('validateModPackage accepts a valid .caprimod and strips any accidental API keys', () => {
  const res = validateModPackage({
    formatVersion: 1,
    name: 'Lucy Netrunner',
    characterName: 'Lucy',
    wakeWords: ['lucy', 'lucyna'],
    author: 'Valen',
    description: 'Edgerunners pack',
    tags: ['Cyberpunk', 'Anime'],
    systemPrompt: 'You are Lucy, a netrunner from Night City.',
    theme: { primary: '#22d3ee', bg: '#050b10', accent: 'not-a-color' },
    voice: {
      provider: 'fish-audio',
      fish_reference_id: 'ref-123',
      api_key: 'sk-SECRET-SHOULD-BE-STRIPPED',
      pitch: '+10Hz'
    },
    sprites: {
      standing: 'data:image/png;base64,iVBORw0KGgo=',
      walking: 'javascript:alert(1)'
    }
  })

  assert.equal(res.ok, true)
  assert.equal(res.mod.id, 'lucy-netrunner')
  assert.equal(res.mod.characterName, 'Lucy')
  assert.deepEqual(res.mod.wakeWords, ['lucy', 'lucyna'])
  assert.equal(res.mod.sprites.standing, 'data:image/png;base64,iVBORw0KGgo=')
  assert.equal(res.mod.sprites.walking, undefined, 'unsafe sprite URL is rejected')
  assert.equal(res.mod.theme.primary, '#22d3ee')
  assert.equal(res.mod.theme.accent, undefined, 'invalid hex color is ignored')
  assert.equal(res.mod.voice.fish_reference_id, 'ref-123')
  assert.equal('api_key' in res.mod.voice, false, 'API keys are never accepted in mods')
})

test('validateModPackage rejects missing names', () => {
  const res = validateModPackage({ sprites: {} })
  assert.equal(res.ok, false)
})

test('themeToCssVars maps hex colors into CSS variables with derived alpha borders', () => {
  const vars = themeToCssVars({ primary: '#22d3ee' })
  assert.equal(vars['--cp-red'], '#22d3ee')
  assert.equal(vars['--cp-red-line'], 'rgba(34, 211, 238, 0.28)')
  assert.equal(vars['--cp-bg'], DEFAULT_THEME_COLORS.bg)
})

test('sanitizeModId produces safe filesystem slugs', () => {
  assert.equal(sanitizeModId('Miku Hatsune (2026)!!'), 'miku-hatsune-2026')
  assert.equal(sanitizeModId('../../../etc/passwd'), 'etc-passwd')
})
