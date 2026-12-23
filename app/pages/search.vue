<template>
  <PageShell
    eyebrow="Search"
    :title="isFavoritesScope ? 'Your favourites' : 'Find a recipe'"
    :description="isFavoritesScope
      ? 'Filter and search within the recipes you have saved.'
      : 'Search by name or ingredient, or narrow things down by tag, source, diet and time.'"
  >
    <div class="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center">
      <UInput
        v-model="queryInput"
        icon="i-lucide-search"
        :placeholder="isFavoritesScope ? 'Search your favourites' : 'Search recipes'"
        aria-label="Search recipes"
        size="xl"
        class="flex-1"
        :ui="{ base: 'rounded-xl' }"
        autofocus
      />
      <div class="flex items-center gap-2">
        <UTabs
          :model-value="isFavoritesScope ? 'favorites' : 'all'"
          :items="scopeItems"
          :content="false"
          variant="pill"
          color="neutral"
          size="md"
          @update:model-value="(v) => setScope(v === 'favorites' ? 'favorites' : 'all')"
        />
        <UButton
          class="lg:hidden"
          icon="i-lucide-sliders-horizontal"
          variant="outline"
          color="neutral"
          :label="activeChips.length ? `Filters (${activeChips.length})` : 'Filters'"
          @click="filtersOpen = true"
        />
      </div>
    </div>

    <div class="grid gap-10 lg:grid-cols-[16rem_minmax(0,1fr)]">
      <aside class="hidden lg:block">
        <div class="sticky top-24">
          <RecipeSearchFilters
            :filters="filters"
            @update:filters="(f) => replaceQuery({ filters: f, page: 1 })"
          />
        </div>
      </aside>

      <section
        class="min-w-0 space-y-5"
        aria-live="polite"
      >
        <p
          v-if="queryInput.trim().length === 1"
          class="text-sm text-muted"
        >
          Type at least 2 characters to search. Showing filtered or recent results below.
        </p>

        <div class="flex flex-wrap items-center gap-2">
          <p class="mr-2 text-sm text-muted">
            <template v-if="pending">
              Searching…
            </template>
            <template v-else>
              <span class="font-medium text-highlighted">{{ total }}</span>
              result{{ total === 1 ? '' : 's' }}
              <span v-if="totalPages > 1"> · page {{ page }} of {{ totalPages }}</span>
            </template>
          </p>

          <UButton
            v-for="chip in activeChips"
            :key="chip.key"
            color="primary"
            variant="subtle"
            size="xs"
            trailing-icon="i-lucide-x"
            :aria-label="`Remove filter ${chip.label}`"
            class="max-w-56 rounded-full"
            @click="chip.remove()"
          >
            <span class="truncate">{{ chip.label }}</span>
          </UButton>
          <UButton
            v-if="activeChips.length"
            variant="link"
            color="neutral"
            size="xs"
            @click="clearAll"
          >
            Clear all
          </UButton>
        </div>

        <UPageGrid v-if="pending && !items.length">
          <div
            v-for="n in 6"
            :key="n"
            class="space-y-3 rounded-xl border border-default p-4"
          >
            <USkeleton class="aspect-video w-full" />
            <USkeleton class="h-4 w-2/3" />
            <USkeleton class="h-3 w-full" />
          </div>
        </UPageGrid>

        <UEmpty
          v-else-if="error"
          icon="i-lucide-triangle-alert"
          title="Search failed"
          description="Try again, or browse using the filters."
        />

        <UEmpty
          v-else-if="items.length === 0"
          icon="i-lucide-chef-hat"
          :title="emptyMessage"
          :actions="activeChips.length || effectiveQuery ? [{ label: 'Clear search and filters', color: 'neutral', variant: 'outline', onClick: clearAll }] : []"
        />

        <UPageGrid
          v-else
          :class="{ 'opacity-60 transition-opacity': pending }"
        >
          <div
            v-for="recipe in items"
            :key="recipe.id"
            class="space-y-1.5"
          >
            <RecipeCard
              :recipe="recipe"
              :show-favorite="true"
            />
            <p
              v-if="recipe.matchedOn?.length && effectiveQuery"
              class="px-1 text-xs text-muted"
            >
              Matched: {{ formatSearchMatches(recipe.matchedOn) }}
            </p>
          </div>
        </UPageGrid>

        <div
          v-if="totalPages > 1"
          class="flex justify-center pt-4"
        >
          <UPagination
            :page="page"
            :items-per-page="SEARCH_PAGE_SIZE"
            :total="total"
            :to="pageLink"
          />
        </div>
      </section>
    </div>

    <USlideover
      v-model:open="filtersOpen"
      title="Filters"
    >
      <template #body>
        <RecipeSearchFilters
          :filters="filters"
          @update:filters="(f) => replaceQuery({ filters: f, page: 1 })"
        />
      </template>
    </USlideover>
  </PageShell>
</template>

<script setup lang="ts">
import { formatSearchMatches } from '~~/shared/utils/recipeSearchTypes'
import { useRecipeSearchPage } from '~/composables/useRecipeSearchPage'

const route = useRoute()
const { loggedIn } = useUserSession()

const isFavoritesScope = computed(() => scope.value === 'favorites')

if (route.query.scope === 'favorites' && !loggedIn.value) {
  await navigateTo(`/login?redirect=${encodeURIComponent(route.fullPath)}`)
}

const filtersOpen = ref(false)

const scopeItems = [
  { label: 'All recipes', value: 'all' },
  { label: 'Favourites', value: 'favorites', icon: 'i-lucide-heart' }
]

const {
  scope,
  filters,
  page,
  queryInput,
  effectiveQuery,
  pending,
  error,
  items,
  total,
  totalPages,
  replaceQuery,
  pageLink,
  clearAll,
  SEARCH_PAGE_SIZE
} = useRecipeSearchPage()

function setScope(nextScope: 'all' | 'favorites') {
  if (nextScope === 'favorites' && !loggedIn.value) {
    navigateTo(`/login?redirect=${encodeURIComponent('/search?scope=favorites')}`)
    return
  }
  replaceQuery({ scope: nextScope, page: 1 })
}

const activeChips = computed(() => {
  const chips: Array<{ key: string, label: string, remove: () => void }> = []

  for (const tag of filters.value.tags) {
    chips.push({
      key: `tag-${tag}`,
      label: tag,
      remove: () => replaceQuery({
        filters: { ...filters.value, tags: filters.value.tags.filter(t => t !== tag) },
        page: 1
      })
    })
  }

  for (const source of filters.value.sources) {
    chips.push({
      key: `source-${source}`,
      label: source,
      remove: () => replaceQuery({
        filters: { ...filters.value, sources: filters.value.sources.filter(s => s !== source) },
        page: 1
      })
    })
  }

  for (const diet of filters.value.diet) {
    chips.push({
      key: `diet-${diet}`,
      label: diet,
      remove: () => replaceQuery({
        filters: { ...filters.value, diet: filters.value.diet.filter(d => d !== diet) },
        page: 1
      })
    })
  }

  if (filters.value.time) {
    const timeLabels: Record<string, string> = {
      'under-30': 'Under 30 min',
      '30-60': '30–60 min',
      'over-60': 'Over 60 min'
    }
    chips.push({
      key: `time-${filters.value.time}`,
      label: timeLabels[filters.value.time] || filters.value.time,
      remove: () => replaceQuery({
        filters: { ...filters.value, time: null },
        page: 1
      })
    })
  }

  return chips
})

const emptyMessage = computed(() => {
  if (isFavoritesScope.value) {
    return effectiveQuery.value
      ? `No favourites match "${effectiveQuery.value}".`
      : 'No favourites match your filters.'
  }
  if (effectiveQuery.value) {
    return `No recipes found for "${effectiveQuery.value}".`
  }
  if (activeChips.value.length) {
    return 'No recipes match these filters.'
  }
  return 'No recipes yet.'
})

useSeoMeta({
  title: isFavoritesScope.value ? 'Your favourites' : 'Find a recipe',
  robots: 'noindex, nofollow'
})
</script>
