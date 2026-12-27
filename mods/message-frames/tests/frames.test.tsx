import { expect, test } from 'claude-code/testing'

import { isQuestion, isSubstantial } from '../hooks/kind'

test('long or many-part replies are framed early, short notes are not', async () => {
  expect(isSubstantial('Checking the file.')).toBe(false)
  expect(isSubstantial('Done.\n\nIt works.')).toBe(true)
  expect(isQuestion('Shall I go on?')).toBe(true)
  expect(isQuestion('Why? Because.')).toBe(false)
})

test('a short reply is framed once it turns out to be the answer', async ($, on) => {
  on('ui.invalidate', () => ({ value: undefined }) as never)
  on('turn.complete', (_, e) => ({ text: e.answer }) as never)
  const draw = async () => {
    const ui = await $.ui.mount({
      plugin: 'message-frames', component: 'AssistantMessage', surface: 'terminal',
      props: { text: 'All fixed.', isFirstOfReply: true },
    })
    const drawn = JSON.stringify(await ui.drawn())
    await ui.unmount()
    return drawn
  }
  expect(await draw()).not.toContain('borderStyle')
  await $.turn.complete({ answer: 'All fixed.', durationMs: 1, isAborted: false, turnId: 't', reason: 'answer' } as never)
  expect(await draw()).toContain('borderStyle')
})
