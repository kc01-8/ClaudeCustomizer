import type { Graph, Unit } from '../types'
import { FORMS, short, sizeText, TITLES } from './graphs'
import type { GraphId } from './graphs'

// The colours a page is drawn with: those of the look that is on, or these.
export const PLAIN = {
  background: '#101317', text: '#e6e8ea', red: '#f0716a', green: '#6fcf7f', yellow: '#e8c15a', blue: '#6fa8f5', magenta: '#d486dc', cyan: '#5fd0d8',
}
export type Colours = typeof PLAIN
// How the look that is on wants graphs drawn; see project-look's Style.
export type Style = { ground: string; fill: string; outlines: boolean }
export const PLAIN_STYLE: Style = { ground: 'raised', fill: 'shaded', outlines: true }
type Hue = Exclude<keyof Colours, 'background' | 'text'>
// Slices take these in order; red and green never touch.
const SLICES: Hue[] = ['red', 'blue', 'green', 'magenta', 'yellow', 'cyan']

export const LEAST = { columns: 84, rows: 22 }
const UP = ' ▁▂▃▄▅▆▇█'
const ACROSS = ' ▏▎▍▌▋▊▉█'
const DOTS = [[1, 8], [2, 16], [4, 32], [64, 128]]

const numberOf = (hex: string) => parseInt(hex.slice(1), 16)
const mix = (from: number, to: number, share: number) =>
  [16, 8, 0].reduce((all, at) => {
    const a = (from >> at) & 255

    return all | (Math.round(a + (((to >> at) & 255) - a) * share) << at)
  }, 0)

const hexOf = (value: number) => `#${value.toString(16).padStart(6, '0')}`

export type Run = { text: string; color: string; ground?: string }
// A grid of cells, each a character, its colour and its ground.
export class Canvas {
  cells: Uint32Array
  constructor(readonly columns: number, readonly rows: number, ink: number, ground: number) {
    this.cells = new Uint32Array(columns * rows * 3)
    for (let at = 0; at < this.cells.length; at += 3) this.cells.set([32, ink, ground], at)
  }
  put(x: number, y: number, character: string | number, ink: number, ground?: number) {
    if (x < 0 || y < 0 || x >= this.columns || y >= this.rows) return
    const at = (y * this.columns + x) * 3
    this.cells[at] = typeof character === 'number' ? character : character.charCodeAt(0)
    this.cells[at + 1] = ink
    if (ground !== undefined) this.cells[at + 2] = ground
  }
  // Letters that are not one cell wide would be refused, so they become a dot.
  write(x: number, y: number, text: string, ink: number) {
    ;[...text].forEach((letter, at) => this.put(x + at, y, /^[ -~\u00a1-\u036f\u0370-\u052f\u2010-\u2027\u2190-\u21ff\u2500-\u25ff]$/.test(letter) && !/\p{M}|\u00ad/u.test(letter) ? letter : '·', ink))
  }
  text() {
    return Array.from({ length: this.rows }, (_, y) =>
      Array.from({ length: this.columns }, (_, x) => String.fromCharCode(this.cells[(y * this.columns + x) * 3] ?? 32)).join(''),
    )
  }
  // Each row as stretches of one colour, for Text to draw; `ground` only where it is not the page's.
  runs(ground: number): Run[][] {
    return Array.from({ length: this.rows }, (_, y) => {
      const row: Run[] = []
      let [ink, behind] = [-1, -1]
      for (let x = 0; x < this.columns; x += 1) {
        const at = (y * this.columns + x) * 3
        const letter = String.fromCharCode(this.cells[at] ?? 32)
        const under = this.cells[at + 2] ?? ground
        const last = row.at(-1)
        // A blank has no colour of its own.
        if (last && under === behind && (letter === ' ' || this.cells[at + 1] === ink)) last.text += letter
        else {
          ;[ink, behind] = [this.cells[at + 1] ?? 0, under]
          row.push({ text: letter, color: hexOf(ink), ...(under === ground ? {} : { ground: hexOf(under) }) })
        }
      }

      return row
    })
  }
}

// A path is told by its end, any other name by its start.
const fitted = (label: string, width: number) =>
  label.length <= width ? label : label.includes('/') ? `…${label.slice(1 - width)}` : `${label.slice(0, Math.max(0, width - 1))}…`

const say = (value: number, unit: Unit) => (unit === 'bytes' ? sizeText(value) : unit === 'percent' ? `${Math.round(value)}%` : short(value))

// Round numbers from 0 to at least the largest value, in `parts` equal steps.
export const scaleOf = (most: number, parts: number, unit: Unit = 'count') => {
  const power = unit === 'bytes' ? 1024 ** Math.max(0, Math.floor(Math.log(Math.max(1, most)) / Math.log(1024))) : 1
  const raw = most / power / parts
  const ten = 10 ** Math.floor(Math.log10(raw > 0 ? raw : 1))
  const round = [1, 2, 2.5, 5, 10].map(one => one * ten).find(one => one >= raw * 0.999999) ?? 10 * ten
  const step = (unit === 'bytes' ? round : Math.max(1, Math.ceil(round))) * power

  return Array.from({ length: parts + 1 }, (_, at) => at * step)
}
const tick = (value: number, unit: Unit) => say(value, unit).replace(/\.0(?=[kMGTK])/, '')

type Item = { label: string; value: number }
// What does not fit is summed into Other; a ranking just ends.
const folded = (items: Item[], most: number, isRanking = false) => {
  if (items.length <= most) return items
  if (isRanking) return items.slice(0, most)
  const kept = items.filter(item => item.label !== 'Other').slice(0, most - 1)
  const total = (some: Item[]) => some.reduce((all, item) => all + item.value, 0)

  return [...kept, { label: 'Other', value: total(items) - total(kept) }]
}

type Area = { x: number; y: number; width: number; height: number }
type Inks = { ink: number; faint: number; line: number; ground: number; hue: number; slices: number[] }

// Guide lines and the foot lie on the top edge of a row (▔), which is where a bar of that height ends.
// The upright axis with its numbers and guide lines, and the line along the foot; returns the room inside.
const axes = (canvas: Canvas, { x, y, width, height }: Area, inks: Inks, most: number, unit: Unit) => {
  const rows = height - 2
  const scale = scaleOf(most, rows >= 12 ? 4 : rows >= 4 ? 2 : 1, unit)
  const top = scale.at(-1) ?? 1
  const names = scale.map(value => tick(value, unit))
  const left = Math.max(...names.map(name => name.length)) + 1
  const plot = { x: x + left + 1, y, width: width - left - 1, height: rows }
  for (let row = 0; row < rows; row += 1) canvas.put(plot.x - 1, y + row, '│', inks.faint)
  for (let column = 0; column < plot.width; column += 1) canvas.put(plot.x + column, y + rows, '▔', inks.faint)
  scale.forEach((value, at) => {
    const row = y + rows - Math.round((value / top) * rows)
    canvas.write(x + left - 1 - (names[at] ?? '').length, row, names[at] ?? '', inks.faint)
    if (at > 0) for (let column = 0; column < plot.width; column += 1) canvas.put(plot.x + column, row, '▔', inks.line)
  })

  return { plot, top }
}

const underneath = (canvas: Canvas, plot: Area, all: string[], inks: Inks) => {
  // Too narrow for every number, only the ends are named.
  const ticks = all.reduce((sum, name) => sum + name.length + 3, 0) > plot.width ? [all[0] ?? '', all.at(-1) ?? ''] : all
  ticks.forEach((name, at) => {
    const spot = Math.round((at / Math.max(1, ticks.length - 1)) * (plot.width - 1))
    const start = Math.min(plot.width - name.length, Math.max(0, spot - Math.floor(name.length / 2)))
    canvas.write(plot.x + start, plot.y + plot.height + 1, name, inks.faint)
  })
}

// A line traced in braille dots, eight to a cell, over a wash of its own colour.
const line = (canvas: Canvas, area: Area, inks: Inks, values: number[], ticks: string[]) => {
  const { plot, top } = axes(canvas, area, inks, Math.max(...values), 'count')
  const [across, down] = [plot.width * 2, plot.height * 4]
  const heights = Array.from({ length: across }, (_, dot) => {
    const at = (dot / (across - 1)) * (values.length - 1)
    const from = values[Math.floor(at)] ?? 0

    return down - 1 - Math.round(((from + ((values[Math.ceil(at)] ?? from) - from) * (at % 1)) / top) * (down - 1))
  })
  const dots = new Map<number, number>()
  heights.forEach((height, dot) => {
    const before = heights[dot - 1] ?? height
    // Two dots thick, and joined to the point before it.
    for (let y = Math.max(0, Math.min(height, before) - 1); y <= Math.max(height, before); y += 1) {
      const cell = Math.floor(y / 4) * plot.width + Math.floor(dot / 2)
      dots.set(cell, (dots.get(cell) ?? 0) | (DOTS[y % 4]?.[dot % 2] ?? 0))
    }
  })
  const wash = mix(inks.ground, inks.hue, 0.2)
  for (let column = 0; column < plot.width; column += 1) {
    const lowest = Math.max(...Array.from({ length: plot.height }, (_, row) => (dots.has(row * plot.width + column) ? row : -1)))
    for (let row = 0; row < plot.height; row += 1) {
      const mark = dots.get(row * plot.width + column)
      if (mark !== undefined) canvas.put(plot.x + column, plot.y + row, 0x2800 + mark, inks.hue)
      else if (row > lowest) canvas.put(plot.x + column, plot.y + row, ' ', inks.hue, wash)
    }
  }
  underneath(canvas, plot, ticks, inks)
}

const upright = (canvas: Canvas, area: Area, inks: Inks, given: number[], names: string[] | undefined, ticks: string[], unit: Unit) => {
  // Bars need a cell and a gap each: where they do not fit, neighbours in time are added up.
  const room = area.width - 7
  const by = names ? 1 : ([1, 2, 3, 4, 6, 7, 8, 12, 14].find(one => given.length % one === 0 && (given.length / one) * 2 <= room) ?? given.length)
  const values = Array.from({ length: given.length / by }, (_, at) => given.slice(at * by, (at + 1) * by).reduce((all, value) => all + value, 0))
  const { plot, top } = axes(canvas, area, inks, Math.max(...values), unit)
  const slot = plot.width / values.length
  const thick = Math.max(1, Math.min(8, Math.floor(slot) - 1))
  values.forEach((value, at) => {
    const start = plot.x + Math.floor(at * slot + (slot - thick) / 2)
    const eighths = value <= 0 ? 0 : Math.max(1, Math.round((value / top) * plot.height * 8))
    for (let row = 0; row * 8 < eighths; row += 1)
      for (let column = 0; column < thick; column += 1)
        canvas.put(start + column, plot.y + plot.height - 1 - row, UP[Math.min(8, eighths - row * 8)] ?? '█', inks.hue)
    if (names) {
      const name = (names[at] ?? '').slice(0, Math.max(1, Math.floor(slot)))
      canvas.write(plot.x + Math.floor(at * slot + (slot - name.length) / 2), plot.y + plot.height + 1, name, inks.faint)
    }
  })
  if (!names) underneath(canvas, plot, ticks, inks)
}

const lying = (canvas: Canvas, { x, y, width, height }: Area, inks: Inks, graph: Extract<Graph, { kind: 'bars' }>) => {
  const rows = height - 2
  const items = folded(graph.items, rows, graph.isRanking)
  const labels = Math.min(Math.floor(width * 0.42), Math.max(...items.map(item => item.label.length)))
  const tips = Math.max(...items.map(item => say(item.value, graph.unit).length))
  const plot = { x: x + labels + 2, y, width: width - labels - tips - 3, height: rows }
  const most = Math.max(...items.map(item => item.value))
  const scale = graph.most === undefined ? scaleOf(most, 2, graph.unit) : [0, graph.most / 2, graph.most]
  const top = scale.at(-1) ?? 1
  const step = Math.max(1, Math.min(4, Math.floor(rows / items.length)))
  const thick = Math.max(1, Math.ceil(step / 2))
  const first = Math.floor((rows - items.length * step + step - thick) / 2)
  for (let row = 0; row < rows; row += 1) canvas.put(plot.x - 1, y + row, '│', inks.faint)
  for (let column = 0; column < plot.width; column += 1) canvas.put(plot.x + column, y + rows, '▔', inks.faint)
  underneath(canvas, plot, scale.map(value => tick(value, graph.unit)), inks)
  items.forEach(({ label, value }, at) => {
    const row = y + first + at * step
    canvas.write(x, row, fitted(label, labels).padStart(labels), inks.ink)
    const eighths = value <= 0 ? 0 : Math.max(1, Math.round((value / top) * plot.width * 8))
    // Bars on neighbouring rows are drawn a little lower than a row, so that they stay apart.
    if (step === 1) for (let column = 0; column < Math.round(eighths / 8) || (column === 0 && eighths > 0); column += 1) canvas.put(plot.x + column, row, '▆', inks.hue)
    else
      for (let line = 0; line < thick; line += 1)
        for (let column = 0; column * 8 < eighths; column += 1)
          canvas.put(plot.x + column, row + line, ACROSS[Math.min(8, eighths - column * 8)] ?? '█', inks.hue)
    canvas.write(plot.x + Math.ceil(eighths / 8) + 1, row, say(value, graph.unit), inks.ink)
  })
}

// A cell holds two square points, one above the other, each blended from sixteen samples so that the edge is smooth.
const pie = (canvas: Canvas, { x, y, width, height }: Area, inks: Inks, graph: Extract<Graph, { kind: 'bars' }>) => {
  const items = folded(graph.items.filter(item => item.value > 0), Math.min(6, height))
  const total = items.reduce((all, item) => all + item.value, 0)
  if (total === 0) return canvas.write(x, y, 'Nothing to count yet.', inks.faint)
  const inkOf = (at: number) => (items[at]?.label === 'Other' ? inks.faint : (inks.slices[at] ?? inks.faint))
  const radius = Math.min(height, Math.floor(width * (width < 40 ? 0.2 : 0.24)))
  const ends: number[] = []
  for (const { value } of items) ends.push((ends.at(-1) ?? 0) + value / total)
  const point = (column: number, row: number) => {
    const sums = [0, 0, 0]
    for (let one = 0; one < 16; one += 1) {
      const across = column + ((one % 4) + 0.5) / 4 - radius
      const down = row + (Math.floor(one / 4) + 0.5) / 4 - radius
      const turn = (Math.atan2(across, -down) / (2 * Math.PI) + 1) % 1
      const found = ends.findIndex(end => turn < end)
      const ink = Math.hypot(across, down) > radius ? inks.ground : inkOf(found < 0 ? items.length - 1 : found)
      ;[16, 8, 0].forEach((shift, at) => (sums[at] = (sums[at] ?? 0) + ((ink >> shift) & 255)))
    }

    return sums.reduce((all, value) => all * 256 + Math.round(value / 16), 0)
  }
  const start = y + Math.floor((height - radius) / 2)
  for (let row = 0; row < radius; row += 1)
    for (let column = 0; column < radius * 2; column += 1) canvas.put(x + 1 + column, start + row, '▀', point(column, row * 2), point(column, row * 2 + 1))
  const swatch = width < 40 ? '█' : '██'
  const left = x + radius * 2 + (width < 40 ? 2 : 4)
  const room = x + width - left
  const step = items.length * 2 - 1 <= height ? 2 : 1
  const first = y + Math.floor((height - ((items.length - 1) * step + 1)) / 2)
  items.forEach(({ label, value }, at) => {
    const share = (value / total) * 100
    const tip = share < 1 ? '<1%' : `${Math.round(share)}%`
    canvas.write(left, first + at * step, swatch, inkOf(at))
    canvas.write(left + swatch.length + 1, first + at * step, fitted(label, room - swatch.length - tip.length - 2), inks.ink)
    canvas.write(x + width - tip.length, first + at * step, tip, inks.ink)
  })
}

const card = (canvas: Canvas, { x, y, width, height }: Area, inks: Inks, title: string, id: GraphId, graph: Graph | undefined, hasOutlines: boolean) => {
  if (hasOutlines) for (let column = 1; column < width - 1; column += 1) for (const row of [y, y + height - 1]) canvas.put(x + column, row, '─', inks.line)
  if (hasOutlines) for (let row = 1; row < height - 1; row += 1) for (const column of [x, x + width - 1]) canvas.put(column, y + row, '│', inks.line)
  if (hasOutlines) ['╭', '╮', '╰', '╯'].forEach((corner, at) => canvas.put(x + (at % 2) * (width - 1), y + (at > 1 ? height - 1 : 0), corner, inks.line))
  canvas.write(x + 2, y, ` ${fitted(title, width - 6)} `, inks.ink)
  const inside = { x: x + 2, y: y + 1, width: width - 4, height: height - 2 }
  if (graph === undefined || graph.kind === 'none') return canvas.write(inside.x, inside.y, fitted(graph?.note ?? 'Counting…', inside.width), inks.faint)
  if (title.length + graph.note.length + 9 <= width) canvas.write(x + width - graph.note.length - 4, y, ` ${graph.note} `, inks.faint)
  const { form } = FORMS[id]
  if (graph.kind === 'columns')
    return form === 'line' ? line(canvas, inside, inks, graph.values, graph.ticks) : upright(canvas, inside, inks, graph.values, undefined, graph.ticks, 'count')
  if (form === 'pie') return pie(canvas, inside, inks, graph)
  if (form === 'upright') return upright(canvas, inside, inks, graph.items.map(item => item.value), graph.items.map(item => item.label), [], graph.unit)
  lying(canvas, inside, inks, graph)
}

// How the room is shared: three columns and three rows of cards under one heading row, with nothing left over.
export const cutsOf = (all: number) => [0, 1, 2].map(at => Math.floor((all * (at + 1)) / 3) - Math.floor((all * at) / 3))

// One graph in its frame; `place` is the number that swaps it.
export const cardOf = (place: number, id: GraphId, graph: Graph | undefined, colours: Colours, width: number, height: number, hasOutlines = true) => {
  const [ground, ink] = [numberOf(colours.background), numberOf(colours.text)]
  const canvas = new Canvas(width, height, ink, ground)
  const inks = {
    ink, ground, faint: mix(ground, ink, 0.6), line: mix(ground, ink, 0.22),
    hue: numberOf(colours[FORMS[id].hue]), slices: SLICES.map(name => numberOf(colours[name])),
  }
  card(canvas, { x: 0, y: 0, width, height }, inks, `${place} ${TITLES[id]}`, id, graph, hasOutlines)

  return canvas
}
