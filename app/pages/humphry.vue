<script setup lang="ts">
definePageMeta({
  middleware: 'auth'
})

useSeoMeta({
  title: 'Humphry — Humboldt Kitchen',
  ogTitle: 'Humphry — Humboldt Kitchen',
  description:
    'Ask Humphry for recipe suggestions from the Humboldt Kitchen collection.'
})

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

const sidebarOpen = ref(false)

const activeTitle = computed(
  () => sessions.value.find(s => s.id === activeSessionId.value)?.title || 'New chat'
)

onMounted(() => {
  ensureReady().catch(() => {
    /* toast handled in chat errors */
  })
})

async function onNewChat() {
  await createSession()
  sidebarOpen.value = false
}

async function onSelect(id: string) {
  await selectSession(id)
  sidebarOpen.value = false
}

async function onDelete(id: string) {
  if (!confirm('Delete this chat session?')) {
    return
  }
  await deleteSession(id)
}
</script>

<template>
  <UDashboardGroup
    storage-key="humphry-dashboard"
    class="relative! inset-auto! h-[calc(100svh-var(--ui-header-height))]"
  >
    <UDashboardSidebar
      v-model:open="sidebarOpen"
      resizable
      :default-size="22"
      :min-size="16"
      :max-size="32"
      :ui="{ root: 'min-h-0 h-full', header: 'h-auto flex-col items-stretch gap-3 py-4', body: 'gap-1' }"
    >
      <template #header>
        <div class="flex items-center gap-2">
          <span class="grid size-8 place-items-center rounded-lg bg-primary/10 text-primary ring ring-primary/20">
            <UIcon
              name="i-lucide-chef-hat"
              class="size-4.5"
            />
          </span>
          <div class="leading-tight">
            <p class="font-serif text-xl">
              Humphry
            </p>
            <p class="text-xs text-muted">
              Your sous-chef
            </p>
          </div>
        </div>

        <UButton
          block
          color="primary"
          variant="soft"
          icon="i-lucide-square-pen"
          @click="onNewChat"
        >
          New chat
        </UButton>

        <UInput
          v-model="searchQuery"
          icon="i-lucide-search"
          placeholder="Search chats"
          aria-label="Search chats"
        />
      </template>

      <template #default>
        <p
          v-if="sessionsLoading && !sessions.length"
          class="px-2 py-3 text-sm text-muted"
        >
          Loading chats…
        </p>
        <p
          v-else-if="!sessions.length"
          class="px-2 py-3 text-sm text-muted"
        >
          {{ searchQuery ? "No chats match that search." : "No chats yet." }}
        </p>

        <ul
          v-else
          class="space-y-0.5"
        >
          <li
            v-for="session in sessions"
            :key="session.id"
            class="group relative"
          >
            <button
              type="button"
              class="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:outline-primary"
              :class="
                session.id === activeSessionId
                  ? 'bg-primary/10 text-highlighted'
                  : 'text-muted hover:bg-elevated/70 hover:text-default'
              "
              :aria-current="session.id === activeSessionId ? 'true' : undefined"
              @click="onSelect(session.id)"
            >
              <UIcon
                name="i-lucide-message-circle"
                class="size-4 shrink-0"
                :class="session.id === activeSessionId ? 'text-primary' : 'opacity-60'"
              />
              <span class="truncate pr-6">{{ session.title }}</span>
            </button>
            <UButton
              icon="i-lucide-trash-2"
              size="xs"
              color="error"
              variant="ghost"
              aria-label="Delete chat"
              class="absolute right-1 top-1/2 -translate-y-1/2 opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100 max-lg:opacity-100"
              @click="onDelete(session.id)"
            />
          </li>
        </ul>
      </template>
    </UDashboardSidebar>

    <UDashboardPanel
      id="humphry-chat"
      :ui="{ root: 'min-h-0 h-full', body: 'p-0 sm:p-0 overflow-hidden gap-0' }"
    >
      <template #header>
        <UDashboardNavbar :title="activeTitle">
          <template #right>
            <UBadge
              color="primary"
              variant="subtle"
              icon="i-lucide-sparkles"
            >
              Recipes from the collection
            </UBadge>
          </template>
        </UDashboardNavbar>
      </template>

      <template #body>
        <HumphryConversation class="mx-auto h-full w-full max-w-3xl px-4 pb-4 sm:px-6" />
      </template>
    </UDashboardPanel>
  </UDashboardGroup>
</template>
