<script setup lang="ts">
defineProps<{
  compact?: boolean
}>()

const {
  sessions,
  activeSessionId,
  sessionsLoading,
  searchQuery,
  createSession,
  selectSession,
  deleteSession,
  ensureReady
} = useHumphryChat()

onMounted(() => {
  ensureReady().catch(() => {
    /* toast handled in chat errors */
  })
})

async function onNewChat() {
  await createSession()
}

async function onDeleteSession(sessionId: string, event: Event) {
  event.stopPropagation()
  if (!confirm('Delete this chat session?')) {
    return
  }
  await deleteSession(sessionId)
}
</script>

<template>
  <div
    :class="
      compact
        ? 'flex h-full min-h-0 flex-col gap-2'
        : 'flex h-[min(70vh,42rem)] flex-col gap-3'
    "
  >
    <div class="no-print flex shrink-0 flex-col gap-2">
      <div class="flex items-center gap-2">
        <UInput
          v-model="searchQuery"
          icon="i-lucide-search"
          placeholder="Search chats…"
          size="sm"
          class="flex-1"
        />
        <UButton
          icon="i-lucide-plus"
          size="sm"
          variant="soft"
          aria-label="New chat"
          @click="onNewChat"
        />
      </div>

      <div class="flex gap-1 overflow-x-auto pb-1">
        <div
          v-if="sessionsLoading && !sessions.length"
          class="px-2 text-xs text-muted"
        >
          Loading chats…
        </div>
        <button
          v-for="session in sessions"
          :key="session.id"
          type="button"
          class="group inline-flex max-w-[14rem] items-center gap-1 rounded-full border px-3 py-1 text-left text-xs transition"
          :class="
            session.id === activeSessionId
              ? 'border-primary bg-primary/10 text-highlighted'
              : 'border-default text-muted hover:bg-elevated'
          "
          @click="selectSession(session.id)"
        >
          <span class="truncate">{{ session.title }}</span>
          <span
            class="rounded-full p-0.5 opacity-60 hover:bg-error/20 hover:text-error hover:opacity-100"
            role="button"
            tabindex="0"
            aria-label="Delete chat"
            @click="onDeleteSession(session.id, $event)"
            @keydown.enter.prevent="onDeleteSession(session.id, $event)"
          >
            <UIcon
              name="i-lucide-x"
              class="size-3"
            />
          </span>
        </button>
      </div>
    </div>

    <HumphryConversation
      class="min-h-0 flex-1"
      :compact="compact"
    />
  </div>
</template>
