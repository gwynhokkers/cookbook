<script setup lang="ts">
import { getToolName, isTextUIPart, isToolUIPart, type UIMessage } from 'ai'
import { isPartStreaming, isToolStreaming } from '@nuxt/ui/utils/ai'
import { createReusableTemplate } from '@vueuse/core'
import shiki from '@comark/nuxt/plugins/shiki'
import type { HumphryRecipeSummary } from '~~/shared/utils/humphryTypes'

const props = defineProps<{
  compact?: boolean
}>()

const input = ref('')
const [DefinePrompt, ReusePrompt] = createReusableTemplate()

const suggestions = [
  { icon: 'i-lucide-timer', label: 'A quick weeknight dinner', text: 'What can I cook for a quick weeknight dinner?' },
  { icon: 'i-lucide-leaf', label: 'Something vegetarian', text: 'Suggest a vegetarian recipe from the collection.' },
  { icon: 'i-lucide-shopping-basket', label: 'Plan a shopping list', text: 'Help me build a shopping list for the week.' }
]
const { messages, status, error, sendMessage, regenerate, stop, activeSessionId } = useHumphryChat()

// A fresh chat holds only the local greeting; show the welcome state until something is sent.
const isEmpty = computed(() =>
  messages.value.length <= 1 && (!messages.value[0] || messages.value[0].id === 'humphry-greeting')
)

function askSuggestion(text: string) {
  if (!activeSessionId.value) return
  sendMessage({ text })
}

function onSubmit() {
  const text = input.value.trim()
  if (!text || !activeSessionId.value) {
    return
  }

  sendMessage({ text })
  input.value = ''
}

function extractRecipesFromMessage(message: UIMessage): HumphryRecipeSummary[] {
  const recipes: HumphryRecipeSummary[] = []
  const seen = new Set<string>()

  for (const part of message.parts) {
    if (!isToolUIPart(part) || part.state !== 'output-available') {
      continue
    }

    const output = part.output as { recipes?: unknown } | undefined
    const list = Array.isArray(output?.recipes) ? output.recipes : []

    for (const entry of list) {
      if (!entry || typeof entry !== 'object') {
        continue
      }
      const recipe = entry as Partial<HumphryRecipeSummary>
      if (recipe.id && !seen.has(recipe.id)) {
        seen.add(recipe.id)
        recipes.push({
          id: recipe.id,
          title: recipe.title || 'Untitled',
          description: recipe.description ?? null,
          imageUrl: recipe.imageUrl ?? null,
          tags: recipe.tags || []
        })
      }
    }
  }

  return recipes
}

const markdownClass = '*:first:mt-0 *:last:mb-0'
</script>

<template>
  <div class="h-full min-h-0">
    <DefinePrompt>
      <UChatPrompt
        v-model="input"
        variant="subtle"
        placeholder="Ask Humphry what to cook or build a shopping list…"
        :error="error"
        :ui="{ root: 'rounded-xl shadow-sm' }"
        @submit="onSubmit"
      >
        <template #footer>
          <p class="hidden text-xs text-muted sm:block">
            Enter to send, Shift + Enter for a new line
          </p>
          <UChatPromptSubmit
            class="ml-auto"
            :status="status"
            @stop="stop()"
            @reload="regenerate()"
          />
        </template>
      </UChatPrompt>
    </DefinePrompt>

    <div
      v-if="isEmpty"
      class="flex h-full flex-col items-center justify-center gap-8 py-8 text-center"
    >
      <div class="min-w-0 max-w-full space-y-3 overflow-x-hidden">
        <span class="mx-auto grid size-12 place-items-center rounded-2xl bg-primary/10 text-primary ring ring-primary/20">
          <UIcon
            name="i-lucide-chef-hat"
            class="size-6"
          />
        </span>
        <h2
          class="font-serif"
          :class="props.compact ? 'text-3xl' : 'text-4xl sm:text-5xl'"
        >
          What shall we cook?
        </h2>
        <p class="mx-auto max-w-md text-muted">
          Ask Humphry for ideas from the Humboldt Kitchen collection, or have a shopping list built for you.
        </p>
      </div>

      <ReusePrompt class="w-full max-w-2xl text-left" />

      <div class="flex flex-wrap justify-center gap-2">
        <UButton
          v-for="suggestion in suggestions"
          :key="suggestion.label"
          :icon="suggestion.icon"
          color="neutral"
          variant="outline"
          size="sm"
          @click="askSuggestion(suggestion.text)"
        >
          {{ suggestion.label }}
        </UButton>
      </div>
    </div>

    <div
      v-else
      class="flex h-full min-h-0 flex-col"
    >
      <div class="min-h-0 flex-1 overflow-y-auto overflow-x-hidden">
        <UChatMessages
          :messages="messages"
          :status="status"
          :should-auto-scroll="true"
          :compact="compact"
          :assistant="{
            icon: 'i-lucide-chef-hat',
            label: 'Humphry',
            variant: 'naked'
          }"
          :user="{ side: 'right', variant: 'soft' }"
          class="min-h-0 flex-1"
        >
          <template #content="{ message }">
            <div class="space-y-3">
              <template
                v-for="(part, index) in message.parts"
                :key="`${message.id}-${part.type}-${index}`"
              >
                <UChatTool
                  v-if="isToolUIPart(part)"
                  :text="getToolName(part).replaceAll('_', ' ')"
                  :streaming="isToolStreaming(part)"
                />

                <template v-else-if="isTextUIPart(part)">
                  <Markdown
                    v-if="message.role === 'assistant'"
                    :value="part.text"
                    :streaming="isPartStreaming(part)"
                    :plugins="[shiki()]"
                    :class="markdownClass"
                  />
                  <p
                    v-else-if="message.role === 'user'"
                    class="whitespace-pre-wrap"
                  >
                    {{ part.text }}
                  </p>
                </template>
              </template>

              <HumphryRecipeCards
                v-if="message.role === 'assistant'"
                :recipes="extractRecipesFromMessage(message)"
              />
            </div>
          </template>
        </UChatMessages>
      </div>

      <div class="shrink-0 pb-1 pt-2">
        <ReusePrompt />
      </div>
    </div>
  </div>
</template>
