<script setup lang="ts">
/**
 * Standard page frame: constrained container, serif title, optional eyebrow,
 * description and actions. Use it for every top-level page so headings,
 * gutters and rhythm stay identical across the app.
 */
defineProps<{
  title: string
  eyebrow?: string
  description?: string
  /** Reading-width pages such as forms. */
  narrow?: boolean
}>()
</script>

<template>
  <UContainer
    class="py-10 sm:py-14"
    :class="narrow ? 'max-w-4xl' : ''"
  >
    <header class="mb-8 flex flex-wrap items-end justify-between gap-4 sm:mb-10">
      <div class="min-w-0 space-y-2">
        <p
          v-if="eyebrow"
          class="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.2em] text-biolume-700 dark:text-biolume-300"
        >
          <span class="size-1.5 rounded-full bg-biolume-500 shadow-[0_0_10px_2px] shadow-biolume-500/50" />
          {{ eyebrow }}
        </p>
        <h1 class="font-serif text-4xl leading-tight text-highlighted sm:text-5xl">
          {{ title }}
        </h1>
        <p
          v-if="description"
          class="max-w-2xl text-base text-muted"
        >
          {{ description }}
        </p>
      </div>
      <div
        v-if="$slots.actions"
        class="flex flex-wrap items-center gap-2"
      >
        <slot name="actions" />
      </div>
    </header>

    <slot />
  </UContainer>
</template>
