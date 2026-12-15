/**
 * Persist behaviour against a real libsql database, so atomicity is exercised
 * rather than mocked. Production D1 uses the same drizzle `batch` call.
 */
import { readdirSync, readFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { Client } from '@libsql/client'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPersistRecipe, updatePersistRecipe } from '~~/server/utils/persistRecipe'
import * as dbModule from '~~/server/db'

vi.mock('~~/server/db', async () => {
  const { createClient } = await import('@libsql/client')
  const { drizzle } = await import('drizzle-orm/libsql')
  const schema = await import('~~/server/db/schema')
  const { tmpdir } = await import('node:os')
  const { join } = await import('node:path')
  const file = join(tmpdir(), `persist-recipe-${process.pid}-${Date.now()}.db`)
  const client = createClient({ url: `file:${file}` })
  return { db: drizzle(client, { schema }), schema, client, file }
})

const { client, file } = dbModule as unknown as { client: Client; file: string }

beforeAll(async () => {
  vi.stubGlobal('createError', (input: { statusCode: number; statusMessage: string }) =>
    Object.assign(new Error(input.statusMessage), input))

  const dir = fileURLToPath(new URL('../../../server/db/migrations/sqlite/', import.meta.url))
  for (const name of readdirSync(dir).filter((n) => n.endsWith('.sql')).sort()) {
    await client.executeMultiple(readFileSync(join(dir, name), 'utf8'))
  }
})

beforeEach(async () => {
  await client.executeMultiple(`
    DROP TRIGGER IF EXISTS fail_third_link;
    DELETE FROM recipe_ingredients;
    DELETE FROM recipes;
    DELETE FROM ingredients;
    DELETE FROM recipes_fts;
  `)
})

afterAll(() => {
  client.close()
  rmSync(file, { force: true })
  vi.unstubAllGlobals()
})

/** Stands in for a Worker dying part-way: the third ingredient link cannot be written. */
async function failOnThirdLink() {
  await client.executeMultiple(`
    CREATE TRIGGER fail_third_link BEFORE INSERT ON recipe_ingredients
    WHEN NEW."order" = '2'
    BEGIN SELECT RAISE(ABORT, 'simulated mid-save failure'); END;
  `)
}

async function count(table: 'recipes' | 'recipe_ingredients' | 'ingredients') {
  const result = await client.execute(`SELECT count(*) AS n FROM ${table}`)
  return Number(result.rows[0]!.n)
}

async function links(recipeId: string) {
  const result = await client.execute({
    sql: `SELECT i.name, ri.amount, ri.unit FROM recipe_ingredients ri
      JOIN ingredients i ON i.id = ri.ingredient_id
      WHERE ri.recipe_id = ? ORDER BY ri."order"`,
    args: [recipeId]
  })
  return result.rows.map((row) => ({ name: row.name, amount: row.amount, unit: row.unit }))
}

const ceviche = {
  title: 'Classic Ceviche',
  source: 'Ceviche — Martin Morales',
  visibility: 'private' as const,
  ingredients: [
    { ingredientName: 'sea bass', amount: 600, unit: 'grams' },
    { ingredientName: 'lime', amount: 8 },
    { ingredientName: 'red onion', amount: 1 },
    { ingredientName: 'salt', notes: 'to taste' }
  ]
}

const importOptions = { skipIfDuplicateSourceTitle: true, invalidateSearchCache: false }

describe('createPersistRecipe', () => {
  it('leaves nothing behind when the save fails part-way, so a re-run succeeds', async () => {
    await failOnThirdLink()

    await expect(createPersistRecipe(ceviche, importOptions)).rejects.toThrow()

    expect(await count('recipes')).toBe(0)
    expect(await count('recipe_ingredients')).toBe(0)
    expect(await count('ingredients')).toBe(0)

    await client.execute('DROP TRIGGER fail_third_link')
    const retry = await createPersistRecipe(ceviche, importOptions)

    expect(retry.skipped).toBe(false)
    expect(await links(retry.id)).toHaveLength(4)
  })

  it('stores blank amounts and units as blank', async () => {
    const result = await createPersistRecipe(ceviche, importOptions)

    expect(await links(result.id)).toEqual([
      { name: 'sea bass', amount: '600', unit: 'grams' },
      { name: 'lime', amount: '8', unit: '' },
      { name: 'red onion', amount: '1', unit: '' },
      { name: 'salt', amount: '', unit: '' }
    ])
  })

  it('reuses one ingredient row for a repeated name', async () => {
    const result = await createPersistRecipe({
      ...ceviche,
      ingredients: [{ ingredientName: 'lime' }, { ingredientName: 'lime', amount: 2 }]
    }, importOptions)

    expect(await links(result.id)).toHaveLength(2)
    expect(await count('ingredients')).toBe(1)
  })

  it('reports the stored and requested ingredient counts when skipping a duplicate', async () => {
    const first = await createPersistRecipe(
      { ...ceviche, ingredients: ceviche.ingredients.slice(0, 2) },
      importOptions
    )

    const again = await createPersistRecipe(ceviche, importOptions)

    expect(again).toMatchObject({
      skipped: true,
      id: first.id,
      ingredientCount: 2,
      expectedIngredientCount: 4
    })
    expect(await count('recipe_ingredients')).toBe(2)
  })
})

describe('updatePersistRecipe', () => {
  it('keeps the previous recipe and ingredients when the save fails part-way', async () => {
    const created = await createPersistRecipe(ceviche, importOptions)
    const before = await links(created.id)
    await failOnThirdLink()

    await expect(updatePersistRecipe(created.id, {
      title: 'Changed',
      ingredients: [
        { ingredientName: 'tuna' },
        { ingredientName: 'soy' },
        { ingredientName: 'ginger' }
      ]
    }, { invalidateSearchCache: false })).rejects.toThrow()

    expect(await links(created.id)).toEqual(before)
    const row = await client.execute('SELECT title FROM recipes')
    expect(row.rows[0]!.title).toBe('Classic Ceviche')
    expect(await count('ingredients')).toBe(4)
  })

  it('replaces the ingredient list, including clearing it', async () => {
    const created = await createPersistRecipe(ceviche, importOptions)

    const replaced = await updatePersistRecipe(created.id, {
      ingredients: [{ ingredientName: 'tuna', amount: '200', unit: 'grams' }]
    }, { invalidateSearchCache: false })

    expect(replaced.ingredientCount).toBe(1)
    expect(await links(created.id)).toEqual([{ name: 'tuna', amount: '200', unit: 'grams' }])

    await updatePersistRecipe(created.id, { ingredients: [] }, { invalidateSearchCache: false })
    expect(await links(created.id)).toEqual([])
  })
})
