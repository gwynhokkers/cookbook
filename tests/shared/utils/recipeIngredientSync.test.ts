import { describe, expect, it } from 'vitest'
import { selectValidIngredients } from '../../../app/composables/recipeIngredientSync'

describe('selectValidIngredients', () => {
  it('keeps named rows with a blank amount or unit, so editing cannot drop them', () => {
    const rows = [
      { ingredientName: 'salt', amount: '', unit: '', notes: 'to taste' },
      { ingredientName: 'lime', amount: '8', unit: '' },
      { ingredientName: '  ', amount: '1', unit: 'item' }
    ]

    expect(selectValidIngredients(rows)).toEqual(rows.slice(0, 2))
  })
})
