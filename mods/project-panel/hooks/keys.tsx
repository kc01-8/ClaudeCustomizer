import type { ClientModule } from 'claude-code'

// The hint line while the panel fills the window: only a module like this one hears the arrow keys there.
const Keys: ClientModule<{ hint: string }, true> = ({ hint }, surface) => {
  const { Text } = surface.elements
  if (surface.state === undefined) {
    surface.setState(true)
    surface.onKey(event => surface.post({ key: event.key }))
  }

  return (
    <Text dimColor wrap="truncate-end">
      {hint}
    </Text>
  )
}

export default Keys
