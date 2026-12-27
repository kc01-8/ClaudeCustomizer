// Whether a shell command ran tests, and how they went. The same file is in project-look and companion: change both.
const RUNNER =
  /(?:^|[;&|(\n]\s*|\bdo\s+|\b(?:time|timeout \S+|npx|bunx|env|uv run|poetry run|python3? -m)\s+)(?:(?:npm|pnpm|yarn|bun|cargo|go|dotnet|mix|swift|deno|make|gradle|\.\/gradlew|mvn|claude plugin|flutter|zig|rake|composer|sbt|node)\s+(?:run\s+|--)?(?:test|check)\b|(?:pytest|jest|vitest|rspec|phpunit|ctest|tox|nox|mocha)\b)/
const FAILED = /(?:^|[^\d.])[1-9]\d* (?:tests? )?(?:failed|fail|failures?|failing|errors?)\b|\bFAILED\b|\bfailures?[:=] ?[1-9]|^FAIL\b|^not ok\b/m
const PASSED = /[1-9]\d* (?:tests? )?(?:passed|pass|passing)\b|\btest result: ok\b|^ok\s|^PASS\b|BUILD SUCCESS|\bPassed!|^OK\b/m

// Undefined when it ran none, or does not say.
export const testsIn = (command: string, output: string, isError: boolean): 'passed' | 'failed' | undefined => {
  // Words in quotes are only talked about.
  if (!RUNNER.test(command.replace(/'[^']*'|"[^"]*"/g, '_'))) return undefined
  if (isError || FAILED.test(output)) return 'failed'

  return PASSED.test(output) ? 'passed' : undefined
}

// All the words in a tool's result.
export const wordsOf = (ran: { text?: unknown; result?: unknown }): string => {
  const { stdout, stderr } = (typeof ran.result === 'object' && ran.result !== null ? ran.result : {}) as Record<string, unknown>

  return [ran.text, ran.result, stdout, stderr].filter(one => typeof one === 'string').join('\n')
}
