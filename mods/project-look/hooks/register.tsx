// project-look: part of Claude Customizer by kc01-8, MIT licence. https://github.com/kc01-8/ClaudeCustomizer
import { atom, read, update } from 'claude-code'
import type { Child, EngineInterface, Register } from 'claude-code'

import type { Style } from '../types'
import { customName, DIALS, isNamed, OPTIONS, savedFrom, switched, turned, withSaved } from './editor'
import type { Change } from './editor'
import { AMOUNTS, faded, mix, MOTIONS, problemWithEffect, upgraded } from './effect'
import type { Effect } from './effect'
import { LASTS } from './glow'
import type { Glow } from './glow'
import { heatOf, isCommit, isPush } from './heat'
import { milestone } from './milestone'
import type { Tally } from './milestone'
import { lookNow, sceneNow } from './living'
import type { Now } from './living'
import type { Streak } from './campfire'
import { codesFor, NAMES, PLAIN_STYLE, problemWith, RESET, shadesOf } from './look'
import type { Look } from './look'
import { CAT, STAR } from './nyan'
import { testsIn, wordsOf } from './outcome'
import { choicesOf, currentOf, isSame, ownLookOf, stepFrom } from './picker'
import { SCENES } from './scenes'
import { PARTS, THEMES } from './themes'
import { weatherAfter } from './weather'
import type { Weather } from './weather'

const PANE = 'project-look'
const PLAIN_GROUND = '#232627'
const picker = atom({ plugin: 'project-look', key: 'picker' } as const, null)
const shades = atom({ plugin: 'project-look', key: 'shades' } as const, null)

const publish = ($: EngineInterface, look: Look | undefined) =>
  update($, shades, () => (look === undefined ? null : shadesOf(look)))

const print = async ($: EngineInterface, codes: string) => {
  const ran = await $.process.run(['python3', '-I', `${$.plugin.root}/hooks/tty.py`], { stdin: codes })
  if (ran.exitCode !== 0) throw new Error(ran.stderr.trim())
}

const keptEffect = async ($: EngineInterface, folder: string) => {
  const kept = (await $.store.get(`effect:${folder}`)) as Record<string, unknown> | undefined
  const now = kept && upgraded(kept)

  return now && problemWithEffect(now) === undefined ? (now as unknown as Effect) : undefined
}

// The folder Claude was started in, the effect drawn now, and the ground its colours are muted toward.
let cwd = ''
let effect: Effect | undefined
let ground = PLAIN_GROUND
// The scene of the theme that is on, drawn in place of the folder's own effect.
let scene: Effect | undefined
let isStill = false

// The look that is on as the person chose it, and the codes last printed for it. On screen it may be warmed by the heat
// or, for a living theme, lit by the time of day or the tests; that is never remembered as the look.
let base: Look | null = null
let painted = ''
const live: Now = { at: new Date(0), heat: 0, growth: 0, weather: 'fair', streak: { days: 0, isToday: false } }
// Whether colours and glows follow the work: /look dynamic.
let isDynamic = true
let glow: { kind: Glow; id: number } | undefined
let seen: { commit: string; push: string; key: string; tally: Tally } | undefined
// Claude asked something at the end of its turn and waits for the answer.
let isAsking = false
// A question or a permission box is open.
let isBoxOpen = false
let isWorking = false
// The ground as last printed, tinted or not.
let lit = ''
let timer: { cancel: () => void } | undefined
let flyer: { cancel: () => void } | undefined
const CHECK_EVERY = 20_000
const LIGHT_STEP = 5 * 60_000

// Nyan Cat flies as real pictures where the terminal takes them: nyan.py, held open while its scene shows.
let canFly = false
let wanted: 'front' | 'back' | undefined
let flown: typeof wanted
let cat: Child | undefined
let flying: Promise<void> | undefined
// Called by a timer: what a drawing starts is aborted when the drawing is done again.
const fly = ($: EngineInterface) => {
  if (wanted === flown) return
  flying ??= (async () => {
    const next = wanted
    if (next && !cat) {
      const env = await $.process.hookEnv()
      cat = (await $.process.open({ argv: ['python3', '-I', `${$.plugin.root}/hooks/nyan.py`, 'fly'], env })).token
      await $.process.send({ token: cat, text: `${JSON.stringify({ cat: CAT, star: STAR })}\n` })
    }
    if (cat && next) await $.process.send({ token: cat, text: `${next}\n` })
    else if (cat) {
      const token = cat
      cat = undefined
      // It takes its pictures away and ends by itself.
      await $.process.end({ token })
      while (!('exit' in (await $.process.read({ token })))) continue
    }
    flown = next
  })()
    .catch(async error => {
      // Characters will do.
      const token = cat
      canFly = false
      cat = flown = wanted = undefined
      $.ui.log(String(error), { to: 'debug' })
      $.ui.invalidate('ui.render')
      if (token) await $.process.end({ token }).catch(() => undefined)
    })
    .finally(() => {
      flying = undefined
    })
}

const wornIn = async ($: EngineInterface) => currentOf((await $.store.get(`look:${cwd}`)) as Look | undefined)

// Colours the tab as the look is at this moment, printing only what changed.
// The whole ground takes a tint while Claude works or waits: the underlay reaches only blank cells, so a frame would be broken.
const NEEDED = '#ffc83c'
const tint = async ($: EngineInterface) => {
  const look = base && lookNow(base, live)
  if (!look) return
  const wanted = !isDynamic || isStill ? ground : isBoxOpen || isAsking ? mix(NEEDED, ground, 0.12) : isWorking ? mix(look.cyan, ground, 0.08) : ground
  const next = problemWith({ ...look, background: wanted }) === undefined ? wanted : ground
  if (next === lit) return
  lit = next
  await print($, `\x1b]11;${lit}\x07`)
}
const paintNow = async ($: EngineInterface) => {
  live.at = new Date(Math.floor((await $.clock.now()) / LIGHT_STEP) * LIGHT_STEP)
  // While the picker is open the themes show their own colours.
  const isWarm = isDynamic && (await read($, picker)) === null
  const look = base && lookNow(base, isWarm ? live : { ...live, heat: 0 })
  const codes = look ? codesFor(look) : RESET
  const next = sceneNow(base?.scene, live)
  const isSceneSame = JSON.stringify(next) === JSON.stringify(scene)
  if (!isSceneSame) scene = next
  const isSame = codes === painted
  if (!isSame) {
    painted = codes
    ground = look?.background ?? PLAIN_GROUND
    lit = ground
    await print($, codes)
    await publish($, look ?? undefined)
  }
  await tint($)
  if (!isSame || !isSceneSame) $.ui.invalidate('ui.render')
}

// One at a time, so that a check of the folder and a choice in the picker never print over each other.
let painter: Promise<void> = Promise.resolve()
const paint = ($: EngineInterface) => {
  const mine = painter.then(() => paintNow($))
  painter = mine.catch(() => undefined)

  return mine
}

// Colours the tab without remembering it; no look gives the person's own colours back.
const show = async ($: EngineInterface, look: Look | null) => {
  base = look
  painted = ''
  await paint($)
}

const play = ($: EngineInterface, kind: Glow) => {
  const id = (glow?.id ?? 0) + 1
  glow = { kind, id }
  $.ui.invalidate('ui.render')
  $.clock.after(LASTS[kind] * 100 + 500, () => {
    if (glow?.id !== id) return
    glow = undefined
    $.ui.invalidate('ui.render')
  })
}

// Looks at the folder's git work: how much is uncommitted, how much was ever done, and what is new since last time.
const lookAtWork = async ($: EngineInterface) => {
  if ((await $.store.get('off')) === true) return
  const ran = await $.process.run(['python3', '-I', `${$.plugin.root}/hooks/pulse.py`, cwd, ...(seen ? [seen.key] : [])])
  const line = ran.stdout.trim()
  if (line.startsWith('{')) {
    const work = JSON.parse(line) as { commit: string; push: string; changed: string; untracked: number; done: number; open: number; key: string; commits?: number; streak?: Streak }
    live.heat = heatOf(work.changed, work.untracked)
    if (work.streak) live.streak = work.streak
    const tally = { commits: work.commits ?? seen?.tally.commits ?? 0, days: live.streak.days, open: work.open, done: work.done }
    live.growth = tally.commits + tally.done * 3
    const isCommitted = isCommit(seen?.commit, work.commit)
    const reached = milestone(seen?.tally, tally, isCommitted)
    const kind = reached ? 'fireworks' : isPush(seen?.push, work.push) ? 'push' : isCommitted ? 'commit' : undefined
    seen = { commit: work.commit, push: work.push, key: work.key, tally }
    if (reached && isDynamic) $.ui.toast(reached, { timeoutMs: 9000 })
    if (kind && isDynamic && !isStill) play($, kind)
  }
  await paint($)
}
// One look at a time; asked for during one, another follows it.
let looking: Promise<void> | undefined
let isAskedAgain = false
const check = ($: EngineInterface): Promise<void> => {
  if (looking) {
    isAskedAgain = true
    return looking
  }
  looking = lookAtWork($)
    .catch(error => $.ui.log(String(error), { to: 'debug' }))
    .then(() => {
      looking = undefined
      if (!isAskedAgain) return
      isAskedAgain = false
      return check($)
    })

  return looking
}

const savedThemes = async ($: EngineInterface) => savedFrom(await $.store.get('saved'))

const ownLook = async ($: EngineInterface) =>
  ownLookOf(await $.store.get(`own:${cwd}`), await wornIn($), await savedThemes($))

// Colours the tab and remembers the look for the folder. Turns looks back on, and with them the folder's effect.
const wear = async ($: EngineInterface, look: Look) => {
  await show($, look)
  // A look made for the project is set aside, so that a theme never loses it.
  const saved = await savedThemes($)
  const own = ownLookOf(look, undefined, saved) ?? (await ownLook($))
  if (own) await $.store.set(`own:${cwd}`, own)
  await $.store.set(`look:${cwd}`, look)
  await update($, picker, now => now && { kept: look, shown: look, own: own ?? null, saved, editing: null })
  if ((await $.store.get('off')) === true) {
    await $.store.delete('off')
    if ((await $.store.get('still')) !== true) effect = await keptEffect($, cwd)
    $.ui.invalidate('ui.render')
  }
}

// Previews run one after another, and one already passed over is skipped.
let painting: Promise<unknown> = Promise.resolve()
const tryOn = async ($: EngineInterface, look: Look | null) => {
  const now = await read($, picker)
  if (now === null || isSame(now.shown, look)) return
  await update($, picker, was => was && { ...was, shown: look })
  painting = painting
    .then(async () => {
      const latest = await read($, picker)
      if (latest && isSame(latest.shown, look)) await show($, look)
    })
    .catch(error => $.ui.log(String(error), { to: 'debug' }))
  await painting
}

// Ends the picker; a look that was only tried comes off again.
const leavePicker = async ($: EngineInterface) => {
  const now = await read($, picker)
  if (now === null) return
  await update($, picker, () => null)
  await painting
  if (!isSame(now.kept, now.shown)) await show($, now.kept)
  else await paint($)
}

// Rows of the theme list outside fullscreen mode.
const SHORT = 8
const NEEDS_FULLSCREEN = 'Moving scenes need fullscreen mode: type /tui fullscreen.'
const sceneHint = (look: Look, isFullscreen: boolean | undefined) => (look.scene && isFullscreen === false && !isStill ? ` ${NEEDS_FULLSCREEN}` : '')

const openPicker = async ($: EngineInterface) => {
  if ((await read($, picker)) === null) {
    const last = await wornIn($)
    const isOn = (await $.store.get('off')) !== true && last !== undefined && problemWith(last) === undefined
    const worn = isOn ? last : null
    const own = (await ownLook($)) ?? null
    const saved = await savedThemes($)
    await update($, picker, () => ({ kept: worn, shown: worn, own, saved, editing: null }))
  }
  await $.ui.open({ id: PANE, title: 'Looks', focus: true, closeOnEscape: true })
}

// Puts the focus bar on a row: when the pane swaps lists it would stay at the same height, on another row.
const pointAt = ($: EngineInterface, key: string) =>
  $.ui.focus({ requestId: PANE, key }).catch(error => $.ui.log(String(error), { to: 'debug' }))

const pointAtShown = async ($: EngineInterface) => {
  const now = await read($, picker)
  const choice = choicesOf(now?.own, now?.saved).find(one => isSame(one.look, now?.shown))
  await pointAt($, `try:${choice?.key ?? 'none'}`)
}

const startEditing = async ($: EngineInterface) => {
  await update($, picker, now => (now?.shown ? { ...now, editing: { base: now.shown, isAtEnd: false } } : now))
  await pointAt($, 'lighter')
}

const turn = async ($: EngineInterface, how: Change) => {
  const now = await read($, picker)
  if (!now?.editing || !now.shown) return
  const next = turned(now.shown, how)
  await update($, picker, was => was?.editing ? { ...was, editing: { ...was.editing, isAtEnd: next === undefined } } : was)
  if (next) await tryOn($, next)
}

const switchOption = async ($: EngineInterface, key: keyof Style) => {
  const now = await read($, picker)
  if (now?.editing && now.shown) await tryOn($, switched(now.shown, key))
}

const cancelEditing = async ($: EngineInterface) => {
  const base = (await read($, picker))?.editing?.base
  if (base) await tryOn($, base)
  await update($, picker, now => now && { ...now, editing: null })
  await pointAtShown($)
}

// Adds the changed look to the person's themes, for every folder, and wears it in this one.
const saveEditing = async ($: EngineInterface) => {
  const now = await read($, picker)
  if (!now?.editing || !now.shown) return
  if (isSame(now.shown, now.editing.base)) return cancelEditing($)
  const look = { ...now.shown, name: customName(now.shown.name) }
  await $.store.set('saved', withSaved(await savedThemes($), look))
  await wear($, look)
  await pointAtShown($)
}

// Takes the look off in this folder; the project's own look stays in the list.
const wearNone = async ($: EngineInterface) => {
  const own = await ownLook($)
  if (own) await $.store.set(`own:${cwd}`, own)
  await $.store.delete(`look:${cwd}`)
  await show($, null)
  await update($, picker, now => now && { ...now, kept: null, shown: null, editing: null })
}

const relight = ($: EngineInterface) => {
  painter = painter.then(() => tint($)).catch(() => undefined)
}
const setBoxOpen = ($: EngineInterface, isOpen: boolean) => {
  if (isOpen === isBoxOpen) return
  isBoxOpen = isOpen
  relight($)
}

const setDynamic = async ($: EngineInterface, isOn: boolean) => {
  isDynamic = isOn
  if (isOn) await $.store.delete('still-colours')
  else await $.store.set('still-colours', true)
  await paint($)
  $.ui.invalidate('ui.render')
}

const burstColours = () => {
  const { yellow, green, cyan, blue, magenta, red } = base ?? (THEMES.midnight as Look)

  return [cyan, green, yellow, magenta, blue, red]
}

const colour = (description: string) => ({ type: 'string', pattern: '^#[0-9a-fA-F]{6}$', description })

export const register: Register = on => {
  // False in a run with no window of its own, which may sit inside another session's tab.
  let isMine = false

  on('session.start', async ($, e, next) => {
    // The folder Claude was started in: the working folder moves with each `cd`.
    cwd = (await $.process.hookEnv().catch(() => undefined))?.CLAUDE_PROJECT_DIR ?? e.cwd
    if (e.surface === 'terminal' && e.isInteractive) {
      isMine = true
      await $.command.register({
        name: 'look',
        description: `Terminal colours and effects: /look opens the theme picker; or /look next, prev, delete <saved theme>, ${Object.keys(THEMES).join(', ')}, off, on, reset, effects off, effects on, dynamic off, dynamic on, fireworks`,
      })
      await $.tool.register({
        name: 'set_look',
        title: 'Set look',
        isDeferred: false,
        description:
          'Recolours the terminal tab to suit the project being worked on. Call it once, unasked, when it is ' +
          'clear what the project is and no look is set for it, and again when the work moves to a different ' +
          'project or a clearly different kind of work, or when the person asks. Do not call it for small ' +
          'changes of task. Take the colours from what the project is about, its setting, its own art or brand ' +
          'colours. The background must be very dark; text and the six colours must read clearly on it. Keep ' +
          'red, green and yellow recognisable, as they mean error, success and warning. It is remembered for ' +
          'the folder. Mention a change in a few words at most.',
        inputSchema: {
          type: 'object',
          properties: {
            name: { type: 'string', maxLength: 40, description: 'A short name for the look' },
            background: colour('Very dark, tinted to the theme'),
            text: colour('Main text, light'),
            ...Object.fromEntries(NAMES.map(name => [name, colour(`The theme's ${name}`)])),
          },
          required: ['name', 'background', 'text', ...NAMES],
          additionalProperties: false,
        },
      })
      await $.tool.register({
        name: 'set_effect',
        title: 'Set effect',
        isDeferred: false,
        description:
          'Shows a small animated scene in the blank parts of the terminal, behind the text. Invent one that could ' +
          'only belong to this project and this work: think what lives, moves or glows in its world, then draw it ' +
          'as tiny sprites that animate. Avoid the obvious (plain dots, generic sparkles, matrix rain) unless it ' +
          'truly fits. Combine up to 3 layers that tell one story, such as quiet dust, a few characteristic ' +
          'things, and one rare surprise. Ideas of the kind wanted: a moth circling embers for a forge; fish ' +
          'and rising bubbles for water work; ><> turning to <>< ; a tiny beetle crossing while hunting bugs; ' +
          'cogs that turn, | / - \\ , for a build; runes that kindle and fade with a wandering wisp for magic. ' +
          'Animate by giving a sprite several frames, all the same size. Motions: fall, rise, drift (right), ' +
          'drift-left, twinkle (fades in and out in place), wander (roams), swirl (circles), dart (a rare quick ' +
          'streak). It must stay quiet: colours are muted for you, and most layers want few or one. Call it, ' +
          'unasked, once the project is clear and none is set, and again with a new scene when the activity ' +
          'changes in kind, not for each small step. Use an empty layers list to stop it. It shows only in ' +
          'fullscreen mode, and is remembered for the folder. Do not remark on it beyond a few words.',
        inputSchema: {
          type: 'object',
          properties: {
            name: { type: 'string', maxLength: 40, description: 'A short name, such as Moths at the forge' },
            layers: {
              type: 'array',
              maxItems: 3,
              items: {
                type: 'object',
                properties: {
                  motion: { type: 'string', enum: [...MOTIONS] },
                  sprites: {
                    type: 'array',
                    maxItems: 5,
                    description:
                      'Each sprite is a list of 1 to 6 frames. A frame is up to 3 rows, split by newlines, of up to ' +
                      '9 narrow characters: ASCII, box and block shapes, braille, runes, · • ✦ ✧. No emoji.',
                    items: { type: 'array', maxItems: 6, items: { type: 'string' } },
                  },
                  colors: { type: 'array', maxItems: 3, items: { type: 'string' }, description: 'Like #ff8800' },
                  amount: { type: 'string', enum: Object.keys(AMOUNTS) },
                },
                required: ['motion', 'sprites', 'colors', 'amount'],
                additionalProperties: false,
              },
            },
          },
          required: ['name', 'layers'],
          additionalProperties: false,
        },
      })
      const saved = await wornIn($)
      const isOff = (await $.store.get('off')) === true
      isDynamic = (await $.store.get('still-colours')) !== true
      live.weather = ((await $.store.get(`weather:${cwd}`)) as Weather | undefined) ?? 'fair'
      base = !isOff && saved && problemWith(saved) === undefined ? saved : null
      seen = undefined
      painted = ''
      if (base) await paint($).catch(error => $.ui.log(String(error), { to: 'debug' }))
      else {
        painted = RESET
        scene = undefined
        ground = PLAIN_GROUND
        await publish($, undefined)
      }
      const kept = await keptEffect($, cwd)
      isStill = (await $.store.get('still')) === true
      const able = await $.process
        .hookEnv()
        .then(env => $.process.run(['python3', '-I', `${$.plugin.root}/hooks/nyan.py`, 'which'], { env }))
        .catch(() => undefined)
      canFly = able?.stdout.trim() === 'kitty'
      effect = isOff || isStill ? undefined : kept
      $.ui.invalidate('ui.render')
      timer?.cancel()
      timer = $.clock.every(CHECK_EVERY, () => check($))
      flyer?.cancel()
      flyer = $.clock.every(200, () => fly($))
      void check($)
    }

    return next(e)
  })

  on('tool.run', { tool: 'mcp__project-look__set_look' }, async ($, e) => {
    if ((await $.store.get('off')) === true)
      return { deny: 'The person turned looks off with /look off. Leave the colours alone.' }
    const input = e as unknown as Record<string, unknown>
    const problem = problemWith(input)
    if (problem !== undefined) return { deny: problem }
    const look = Object.fromEntries(
      ['name', 'background', 'text', ...NAMES].map(key => [key, input[key]]),
    ) as Look
    await wear($, look)

    return { result: `The terminal now has the look "${look.name}".` }
  })

  on('tool.run', { tool: 'mcp__project-look__set_effect' }, async ($, e) => {
    if ((await $.store.get('off')) === true || (await $.store.get('still')) === true)
      return { deny: 'The person turned effects off. Leave the screen still.' }
    const input = e as unknown as Record<string, unknown>
    if (Array.isArray(input.layers) && input.layers.length === 0) {
      effect = undefined
      await $.store.delete(`effect:${cwd}`)
      $.ui.invalidate('ui.render')

      return { result: 'The effect is stopped.' }
    }
    const asked = upgraded(input)
    const problem = problemWithEffect(asked)
    if (problem !== undefined) return { deny: problem }
    const { name, layers } = asked as unknown as Effect
    effect = {
      name,
      layers: layers.map(({ motion, sprites, colors, amount }) => ({ motion, sprites, colors, amount })),
    }
    await $.store.set(`effect:${cwd}`, effect)
    $.ui.invalidate('ui.render')

    return {
      result: scene
        ? `The effect "${name}" is kept, but the theme the person chose shows its own scene.`
        : `The effect "${name}" is on. It shows in fullscreen mode only.`,
    }
  })

  // Waiting for the person, and no longer: a box opened, the tool it was about started, a call ended, a turn began or ended.
  on('ui.render', { component: ['Ask', 'AskUserQuestion'] }, ($, e, next) => {
    if (isMine) setBoxOpen($, true)

    return next(e)
  })
  on('tool.run', ($, e, next) => {
    if (e.tool !== 'AskUserQuestion') setBoxOpen($, false)

    return next(e)
  })
  on('tool.call', async ($, e, next) => {
    const ran = await next(e)
    setBoxOpen($, false)

    return ran
  })
  on('turn.start', ($, e, next) => {
    if (isMine && e.agentId === undefined) {
      isAsking = false
      isWorking = true
      relight($)
    }

    return next(e)
  })
  on('turn.complete', async ($, e, next) => {
    const result = await next(e)
    if (isMine && e.agentId === undefined) {
      isBoxOpen = false
      isWorking = false
      isAsking = !e.isAborted && /\?[*_)"']*$/.test(e.answer.trim())
      relight($)
    }

    return result
  })

  // A command may have committed, changed files or run the tests.
  on('tool.call', { tool: 'Bash' }, async ($, e, next) => {
    const ran = await next(e)
    if (!isMine || e.agentId !== undefined) return ran
    const command = (e as unknown as { command?: unknown }).command
    const tests = ran.deny === undefined && typeof command === 'string' ? testsIn(command, wordsOf(ran), ran.isError === true) : undefined
    if (tests) {
      live.weather = weatherAfter(live.weather, tests)
      await $.store.set(`weather:${cwd}`, live.weather)
    }
    void check($)

    return ran
  })

  on('ui.render', { component: 'Underlay' }, async ($, e, next) => {
    const shown = isStill ? undefined : (scene ?? effect)
    // The graphs page, which project-panel draws when it is there.
    const page = shown
      ? ((await read($, { plugin: 'project-panel', key: 'full' } as never).catch(() => undefined)) as { value?: unknown } | undefined)
      : undefined
    let isFlying = false
    if (canFly && e.surface === 'terminal') {
      const isCat = shown !== undefined && shown === SCENES.nyan
      // In front of the graphs page; under the words of the conversation.
      wanted = isCat ? (page?.value ? 'front' : 'back') : undefined
      isFlying = isCat
    }
    const drawn = isFlying ? undefined : shown
    if ((!drawn && !glow) || e.surface !== 'terminal') return next(e)
    const { Box, Client } = $.ui.resolve(e)
    const size = { width: e.props.columns, height: e.props.rows }
    const whole = { position: 'absolute', left: 0, top: 0, ...size } as const

    return (
      <Box {...size}>
        {/* A glow takes the scene's place for the moments it lasts. */}
        {glow ? (
          <Box key="glow" {...whole}>
            <Client key={`burst:${glow.id}`} module="./burst.tsx" props={{ glow: glow.kind, ground, colors: burstColours() }} width={size.width} height={size.height} />
          </Box>
        ) : (
          drawn && (
            <Box key="scene" {...whole}>
              <Client key="motes" module="./motes.tsx" props={{ effect: page?.value ? faded(drawn, ground, 0.4) : drawn, ground }} width={size.width} height={size.height} />
            </Box>
          )
        )}
      </Box>
    )
  })

  on('command.run', { command: 'look' }, async ($, e) => {
    const asked = e.args.trim()
    if (asked === '') {
      await openPicker($)

      return { text: `Theme picker opened.${e.presentation?.isFullscreen === false ? ` ${NEEDS_FULLSCREEN}` : ''}` }
    }
    if (asked === 'next' || asked === 'prev') {
      const worn = await wornIn($)
      const look = stepFrom(choicesOf(await ownLook($), await savedThemes($)), worn, asked === 'next' ? 1 : -1)
      if (look === undefined) return { text: 'There are no themes.' }
      await wear($, look)

      return { text: `${look.name} is on, and remembered for this folder.${sceneHint(look, e.presentation?.isFullscreen)}` }
    }
    if (asked === 'effects off' || asked === 'effects on') {
      const isOn = asked === 'effects on'
      isStill = !isOn
      if (isOn) await $.store.delete('still')
      else await $.store.set('still', true)
      const isAllOff = (await $.store.get('off')) === true
      relight($)
      effect = isOn && !isAllOff ? await keptEffect($, cwd) : undefined
      $.ui.invalidate('ui.render')

      return { text: isOn ? 'Effects are on.' : 'Effects are off. The colours stay.' }
    }
    if (asked === 'fireworks') {
      if (isStill || (await $.store.get('off')) === true) return { text: 'Effects are off. /look effects on turns them back on.' }
      if (e.presentation?.isFullscreen === false) return { text: NEEDS_FULLSCREEN }
      play($, 'fireworks')

      return { text: 'Fireworks!' }
    }
    if (asked === 'dynamic' || asked === 'dynamic on' || asked === 'dynamic off') {
      await setDynamic($, asked === 'dynamic' ? !isDynamic : asked === 'dynamic on')

      return { text: isDynamic ? 'Colours and glows follow your work: commits, pushes, milestones, uncommitted changes, and Claude working or waiting for you.' : 'Colours and glows no longer follow your work.' }
    }
    if (asked === 'on') {
      await $.store.delete('off')
      if ((await $.store.get('still')) !== true) {
        effect = await keptEffect($, cwd)
        $.ui.invalidate('ui.render')
      }
      const saved = await wornIn($)
      if (saved) await show($, saved)
      await update($, picker, now => now && { ...now, kept: saved ?? null, shown: saved ?? null, editing: null })

      return { text: 'Looks are on. Claude may colour this tab to suit the project.' }
    }
    if (asked === 'off' || asked === 'reset') {
      effect = undefined
      await show($, null)
      await update($, picker, now => now && { ...now, kept: null, shown: null, editing: null, own: asked === 'off' ? now.own : null })
      if (asked === 'off') await $.store.set('off', true)
      else {
        await $.store.delete(`look:${cwd}`)
        await $.store.delete(`own:${cwd}`)
        await $.store.delete(`effect:${cwd}`)
      }

      return {
        text:
          asked === 'off'
            ? 'Looks are off, and your own colours are back. Turn them on with /look on.'
            : "Your own colours are back, and this folder's look is forgotten.",
      }
    }

    const saved = await savedThemes($)
    if (asked.startsWith('delete ')) {
      const name = asked.slice('delete '.length).trim()
      const gone = saved.find(look => isNamed(look, name))
      if (gone === undefined) return { text: `You have no saved theme called "${name}". /look themes lists them.` }
      const rest = saved.filter(look => look !== gone)
      await $.store.set('saved', rest)
      await update($, picker, now => now && { ...now, saved: rest })

      return { text: `The saved theme ${gone.name} is deleted. A folder that wears it keeps its colours.` }
    }
    const theme = Object.hasOwn(THEMES, asked) ? THEMES[asked] : [...Object.values(THEMES), ...saved].find(look => isNamed(look, asked))
    if (theme !== undefined) {
      await wear($, theme)

      return { text: `The ${theme.name} theme is on, and remembered for this folder.${sceneHint(theme, e.presentation?.isFullscreen)}` }
    }
    if (asked === 'themes') {
      const yours = saved.length > 0 ? ` Saved by you: ${saved.map(look => look.name).join(', ')}.` : ''

      return { text: `Themes: ${Object.keys(THEMES).join(', ')}.${yours} Put one on with /look <theme>.` }
    }

    return { text: 'Use /look to open the theme picker, /look next, /look prev, /look themes to list the themes, /look <theme>, /look delete <saved theme>, /look off, /look on, /look reset, /look effects off, /look effects on, /look dynamic off, /look dynamic on or /look fireworks. Or ask Claude for the look you want.' }
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box, Button, Text } = $.ui.resolve(e)
    const now = await read($, picker)
    if (now === null) return <Text dimColor>Type /look to choose a theme.</Text>
    const { kept, shown, own, saved, editing } = now
    const backing = shown
      ? { backgroundColor: shadesOf(lookNow(shown, { ...live, heat: 0 })).panel, minHeight: e.props.scroll.bodyRows, width: '100%' as const }
      : {}
    if (editing && shown)
      return (
        <Box flexDirection="column" {...backing}>
          <Text bold>Customize {editing.base.name}</Text>
          {DIALS.map(({ label, less, more }) => (
            <Box key={label} marginTop={1} gap={1}>
              <Text>{label.padEnd(10)}</Text>
              <Button key={less} onPress={() => turn($, less)}>{less}</Button>
              <Button key={more} onPress={() => turn($, more)}>{more}</Button>
            </Box>
          ))}
          <Box marginTop={1} flexDirection="column">
            <Text dimColor>Graphs and side panel</Text>
            {OPTIONS.map(({ key, label, say }) => (
              <Box key={label} gap={1}>
                <Text>{label.padEnd(10)}</Text>
                <Button key={key} onPress={() => switchOption($, key)}>{say(shown.style ?? PLAIN_STYLE)}</Button>
              </Box>
            ))}
          </Box>
          <Box marginTop={1}>
            <Text>{NAMES.map(name => <Text color={shown[name]}>████</Text>)}</Text>
          </Box>
          <Box marginTop={1} gap={1}>
            <Button key="save" variant="primary" onPress={() => saveEditing($)}>Save</Button>
            <Button key="cancel" onPress={() => cancelEditing($)}>Cancel</Button>
          </Box>
          <Text dimColor wrap="wrap">
            {editing.isAtEnd ? 'That is as far as it goes.' : `Saves as "${customName(editing.base.name)}".`}
          </Text>
        </Box>
      )

    const choices = choicesOf(own, saved)
    // Outside fullscreen mode the pane is short, and the arrow keys would scroll a longer list instead of moving through it.
    const isShort = e.viewport?.isFullscreen === false
    const at = choices.findIndex(one => isSame(one.look, shown)) + 1
    const first = isShort ? Math.max(0, Math.min(at - 3, choices.length + 1 - SHORT)) : 0
    const listed = isShort ? choices.slice(Math.max(0, first - 1), first + SHORT - 1) : choices

    return (
      <Box flexDirection="column" {...backing}>
        <Text dimColor wrap="wrap">↑↓ preview   Enter choose   Esc close{isShort ? `   ${at} of ${choices.length}` : ''}</Text>
        <Box {...(isShort ? {} : { marginTop: 1 })} flexDirection="column">
          {first === 0 && (
            <Button
              key="try:none"
              plain
              label="No theme"
              {...(shown === null ? { autoFocus: true as const } : {})}
              onPress={() => wearNone($)}
            >
              <Box>
                <Text wrap="truncate-end">{kept === null ? '✓ ' : '  '}No theme</Text>
              </Box>
            </Button>
          )}
          {listed.flatMap(({ key, look }, at, all) => [
            ...(!isShort && (PARTS[key] || (at >= Object.keys(THEMES).length && all[at - 1]?.key === Object.keys(THEMES).at(-1)))
              ? [<Text dimColor>{PARTS[key] ?? 'Yours'}</Text>]
              : []),
            <Button
              key={`try:${key}`}
              plain
              label={look.name}
              {...(isSame(look, shown) ? { autoFocus: true as const } : {})}
              onPress={() => wear($, look)}
            >
              <Box backgroundColor={look.background}>
                <Text color={look.text} wrap="truncate-end">
                  {isSame(look, kept) ? '✓ ' : '  '}
                  {look.name.slice(0, 18).padEnd(19)}
                  {NAMES.map(name => (
                    <Text color={look[name]}>██</Text>
                  ))}
                </Text>
              </Box>
            </Button>,
          ])}
        </Box>
        {shown && (
          <Box marginTop={1}>
            <Button key="customize" hotkey="c" onPress={() => startEditing($)}>
              {`Customize ${shown.name} (c)`}
            </Button>
          </Box>
        )}
        <Box>
          <Button key="dynamic" hotkey="d" onPress={() => setDynamic($, !isDynamic)}>
            {`React to my work: ${isDynamic ? 'on' : 'off'} (d)`}
          </Button>
        </Box>
      </Box>
    )
  })

  // Moving through the list tries each look on.
  on('ui.focus', { requestId: PANE }, async ($, e, next) => {
    const moved = await next(e)
    const now = await read($, picker)
    const choice = choicesOf(now?.own, now?.saved).find(one => `try:${one.key}` === e.element)
    if (now === null || now.editing || e.origin.kind !== 'person' || moved.deny !== undefined) return moved
    if (choice) await tryOn($, choice.look)
    else if (e.element === 'try:none') await tryOn($, null)

    return moved
  })

  on('ui.close', async ($, e, next) => {
    const closed = await next(e)
    if (e.id === PANE) await leavePicker($).catch(error => $.ui.log(String(error), { to: 'debug' }))

    return closed
  })

  // The colours belong to the tab, so give them back when Claude leaves it.
  on('session.end', async ($, e, next) => {
    if (isMine && e.reason !== 'clear') await print($, RESET).catch(() => undefined)

    return next(e)
  })
}
