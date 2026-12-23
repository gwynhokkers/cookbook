import { describe, expect, it } from 'vitest'
import { cleanGeneratedTitle } from '../../../server/utils/humphryTitle'

describe('cleanGeneratedTitle', () => {
  it('strips quotes, labels and trailing punctuation', () => {
    expect(cleanGeneratedTitle('Title: "South Indian fish curry."')).toBe('South Indian fish curry')
  })

  it('keeps only the first non-empty line', () => {
    expect(cleanGeneratedTitle('\nQuick weeknight dinner\nSure, here you go')).toBe('Quick weeknight dinner')
  })

  it('truncates very long titles', () => {
    const result = cleanGeneratedTitle('word '.repeat(40))
    expect(result?.length).toBeLessThanOrEqual(60)
    expect(result?.endsWith('…')).toBe(true)
  })

  it('returns null when nothing usable is left', () => {
    expect(cleanGeneratedTitle('  "" \n')).toBeNull()
  })
})
