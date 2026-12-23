<script setup lang="ts">
import { refDebounced } from '@vueuse/core'
import {
  DIET_TAGS,
  type DietTag
} from '~~/shared/utils/dietTags'
import {
  parseRecipeSearchFilters,
  serializeRecipeSearchFilters,
  type RecipeSearchFilters,
  type TimeFilter
} from '~~/shared/utils/recipeSearchFilters'
import type { PaginatedRecipeSearchResults } from '~~/shared/utils/recipeSearchTypes'
import { emptyPaginatedSearchResults } from '~~/shared/utils/recipeSearchTypes'

const props = defineProps<{
  filters: RecipeSearchFilters
}>()

const emit = defineEmits<{
  'update:filters': [filters: RecipeSearchFilters]
}>()

const sourceQuery = ref('')
const debouncedSourceQuery = refDebounced(sourceQuery, 200)

const { data: tagOptions } = await useFetch<{ tags: string[] }>('/api/recipes/tags', {
  default: () => ({ tags: [] })
})

const { data: sourceOptions, refresh: refreshSources } = await useFetch<{ sources: string[] }>(
  () => `/api/recipes/sources?q=${encodeURIComponent(debouncedSourceQuery.value.trim())}`,
  { watch: [debouncedSourceQuery], default: () => ({ sources: [] }) }
)

watch(debouncedSourceQuery, () => refreshSources())

const timeOptions: Array<{ label: string, value: TimeFilter | '' }> = [
  { label: 'Any time', value: '' },
  { label: 'Under 30 min', value: 'under-30' },
  { label: '30–60 min', value: '30-60' },
  { label: 'Over 60 min', value: 'over-60' }
]

function dietLabel(diet: DietTag) {
  return diet.charAt(0).toUpperCase() + diet.slice(1)
}

function patchFilters(patch: Partial<RecipeSearchFilters>) {
  emit('update:filters', { ...props.filters, ...patch })
}

function toggleTag(tag: string, checked: boolean) {
  const tags = checked
    ? [...props.filters.tags.filter(t => t !== tag), tag]
    : props.filters.tags.filter(t => t !== tag)
  patchFilters({ tags })
}

function toggleSource(source: string) {
  if (props.filters.sources.includes(source)) {
    patchFilters({ sources: props.filters.sources.filter(s => s !== source) })
  } else {
    patchFilters({ sources: [...props.filters.sources, source] })
  }
}

function toggleDiet(diet: DietTag, checked: boolean) {
  const dietTags = checked
    ? [...props.filters.diet.filter(d => d !== diet), diet]
    : props.filters.diet.filter(d => d !== diet)
  patchFilters({ diet: dietTags })
}

function setTime(value: TimeFilter | '') {
  patchFilters({ time: value || null })
}

const selectedTime = computed({
  get: () => props.filters.time || '',
  set: (value: TimeFilter | '') => setTime(value)
})
</script>

<template>
  <div class="space-y-7">
    <section>
      <h3 class="mb-3 text-xs font-medium uppercase tracking-wider text-muted">
        Tags
      </h3>
      <div
        v-if="(tagOptions?.tags || []).length"
        class="flex max-h-44 flex-wrap gap-1.5 overflow-y-auto"
      >
        <UButton
          v-for="tag in tagOptions?.tags || []"
          :key="tag"
          size="xs"
          class="rounded-full"
          :color="filters.tags.includes(tag) ? 'primary' : 'neutral'"
          :variant="filters.tags.includes(tag) ? 'subtle' : 'outline'"
          :aria-pressed="filters.tags.includes(tag)"
          @click="toggleTag(tag, !filters.tags.includes(tag))"
        >
          {{ tag }}
        </UButton>
      </div>
      <p
        v-else
        class="text-sm text-muted"
      >
        No tags yet.
      </p>
    </section>

    <USeparator />

    <section>
      <h3 class="mb-3 text-xs font-medium uppercase tracking-wider text-muted">
        Source
      </h3>
      <UInput
        v-model="sourceQuery"
        placeholder="Search books and sites"
        icon="i-lucide-book-open"
        size="sm"
        class="mb-2 w-full"
      />
      <ul
        v-if="(sourceOptions?.sources || []).length"
        class="max-h-44 space-y-0.5 overflow-y-auto"
      >
        <li
          v-for="source in sourceOptions?.sources || []"
          :key="source"
        >
          <button
            type="button"
            class="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm transition-colors hover:bg-elevated"
            :class="filters.sources.includes(source) ? 'bg-primary/10 text-highlighted' : 'text-muted'"
            :aria-pressed="filters.sources.includes(source)"
            :title="source"
            @click="toggleSource(source)"
          >
            <UIcon
              :name="filters.sources.includes(source) ? 'i-lucide-check' : 'i-lucide-book'"
              class="size-3.5 shrink-0"
            />
            <span class="truncate">{{ source.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '') }}</span>
          </button>
        </li>
      </ul>
      <p
        v-else
        class="px-1 text-sm text-muted"
      >
        Type to search sources.
      </p>
    </section>

    <USeparator />

    <section>
      <h3 class="mb-3 text-xs font-medium uppercase tracking-wider text-muted">
        Diet
      </h3>
      <div class="flex flex-col gap-2">
        <label
          v-for="diet in DIET_TAGS"
          :key="diet"
          class="inline-flex items-center gap-2 text-sm"
        >
          <UCheckbox
            :model-value="filters.diet.includes(diet)"
            @update:model-value="(checked) => toggleDiet(diet, Boolean(checked))"
          />
          {{ dietLabel(diet) }}
        </label>
      </div>
    </section>

    <USeparator />

    <section>
      <h3 class="mb-3 text-xs font-medium uppercase tracking-wider text-muted">
        Time
      </h3>
      <URadioGroup
        v-model="selectedTime"
        :items="timeOptions"
      />
    </section>
  </div>
</template>
