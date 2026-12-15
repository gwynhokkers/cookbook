import {
  normalizeParsedIngredient,
  type ParsedSpoonacularIngredient
} from '~~/shared/utils/formatIngredient'

export interface FormIngredient {
  lineText?: string
  amount: string | number
  unit: string
  ingredientName: string
  ingredientId?: string
  spoonacularIngredientId?: number
  spoonacularData?: Record<string, unknown>
  notes?: string
}

/**
 * Keep every row with a name. Amount and unit may be blank ("salt, to taste"), and saving
 * replaces all of a recipe's ingredients, so dropping such a row would delete it.
 */
export function selectValidIngredients(ingredients: FormIngredient[]): FormIngredient[] {
  return (ingredients || []).filter(ing => Boolean(ing?.ingredientName?.trim()))
}

/**
 * Safety net: for any row that has a natural-language line but no Spoonacular nutrition
 * yet (e.g. picked from autocomplete, or never debounced-parsed), run one batched parse so
 * the saved ingredient gets a Spoonacular id + nutrition. Mutates the rows in place.
 */
export async function enrichIngredientsViaParse(ingredients: FormIngredient[]): Promise<void> {
  const toParse = ingredients.filter(ing => Boolean((ing.lineText || '').trim()) && !ing.spoonacularData)
  if (toParse.length === 0) return

  let parsed: ParsedSpoonacularIngredient[] = []
  try {
    parsed = await $fetch<ParsedSpoonacularIngredient[]>('/api/spoonacular/ingredients/parse', {
      method: 'POST',
      body: { ingredients: toParse.map(ing => (ing.lineText || '').trim()) }
    })
  } catch (error) {
    console.error('Failed to parse ingredients on save:', error)
    return
  }

  if (!Array.isArray(parsed)) return

  const byOriginal = new Map<string, ParsedSpoonacularIngredient>()
  for (const item of parsed) {
    const key = String(item.original || '').trim().toLowerCase()
    if (key && !byOriginal.has(key)) byOriginal.set(key, item)
  }

  toParse.forEach((ing, index) => {
    const line = (ing.lineText || '').trim().toLowerCase()
    const match = byOriginal.get(line) || parsed[index]
    if (!match || !match.id) return
    const normalized = normalizeParsedIngredient(match)
    if (!ing.spoonacularIngredientId) ing.spoonacularIngredientId = normalized.spoonacularIngredientId
    if (!ing.spoonacularData) ing.spoonacularData = normalized.spoonacularData
  })
}
