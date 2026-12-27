import { expect, test } from 'claude-code/testing'

// One cell: a full block, orange on dark blue.
const CELLS = 'iCUAAACI/wAzIhEA'
const DATA = { columns: 1, rows: 1, cells: CELLS, path: '/data/images/img-1.png' }

test('a picture draws in the terminal, with a button for the full size', async $ => {
  const tree = await $.ui.render({
    plugin: 'inline-images',
    component: 'picture',
    surface: 'terminal',
    requestId: 'row:1',
    props: { text: 'Image, 1200×800', data: DATA },
  } as never)

  const drawn = JSON.stringify(tree)
  expect(drawn).toContain('Raster')
  expect(drawn).toContain('1200×800')
  expect(drawn).toContain('Open full size')
})

test('a prompt with no image adds no picture', async ($, on) => {
  const rows: string[] = []
  on('process.run', () => ({
    value: { exitCode: 0, stdout: JSON.stringify({ ...DATA, width: 2, height: 2 }), stderr: '' },
  }) as never)
  on('prompt.submit', (_, e) => ({ text: e.text }))
  on('session.append', (_, e) => {
    rows.push(String((e.message as { name?: string }).name ?? e.door))
    return { message: e.message, uuid: 'u' } as never
  })
  await $.prompt.submit({ text: 'no image' } as never)
  expect(rows.includes('inline-images.picture')).toBe(false)
})
