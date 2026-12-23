import { generateText } from 'ai'
import type { H3Event } from 'h3'
import { getWorkersAi } from './workersAi'

const GENERATED_TITLE_MAX = 60
const TITLE_TIMEOUT_MS = 5000

/** Tidy a model-written title: single line, no quotes or trailing punctuation. */
export function cleanGeneratedTitle(raw: string): string | null {
  const firstLine = raw.split('\n').map(line => line.trim()).find(Boolean) || ''
  const cleaned = firstLine
    .replace(/^(title|chat title)\s*:\s*/i, '')
    .replace(/^["'“”‘’`*#\s]+|["'“”‘’`*\s]+$/g, '')
    .replace(/[.!?:;,\s]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim()

  if (!cleaned) {
    return null
  }

  return cleaned.length > GENERATED_TITLE_MAX
    ? `${cleaned.slice(0, GENERATED_TITLE_MAX - 1).trimEnd()}…`
    : cleaned
}

/**
 * Ask the model for a short title once the first exchange is complete.
 * Returns null on any failure or timeout so callers keep the provisional title.
 */
export async function generateHumphrySessionTitle(
  event: H3Event,
  userText: string,
  assistantText: string
): Promise<string | null> {
  try {
    const config = useRuntimeConfig(event)
    const model = getWorkersAi(event).languageModel(String(config.humphryModel))

    const run = generateText({
      model,
      system: 'You name chat conversations. Reply with only a title of 2 to 6 words in sentence case, describing what the person wants. No quotes, no trailing punctuation, no emoji.',
      prompt: `Person: ${userText.slice(0, 500)}\n\nAssistant: ${assistantText.slice(0, 600)}\n\nTitle:`,
      maxOutputTokens: 24
    })

    const timeout = new Promise<null>(resolve => setTimeout(() => resolve(null), TITLE_TIMEOUT_MS))
    const result = await Promise.race([run, timeout])
    return result ? cleanGeneratedTitle(result.text || '') : null
  } catch (error) {
    console.warn('[humphry/title] could not generate a title:', error instanceof Error ? error.message : error)
    return null
  }
}
