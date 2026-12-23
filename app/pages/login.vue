<template>
  <div class="grid min-h-[calc(100svh-var(--ui-header-height))] lg:grid-cols-[minmax(0,5fr)_minmax(0,4fr)]">
    <!-- Brand panel: always the deep-sea night palette -->
    <section class="relative isolate flex min-h-64 items-end overflow-hidden bg-abyss-950 px-6 py-10 text-white sm:px-10 lg:items-center lg:px-16">
      <div
        class="absolute inset-0 -z-10"
        aria-hidden="true"
        style="background: radial-gradient(70% 60% at 85% 0%, color-mix(in oklab, var(--color-abyss-500) 35%, transparent), transparent 70%), radial-gradient(60% 60% at 10% 100%, color-mix(in oklab, var(--color-biolume-500) 22%, transparent), transparent 70%)"
      >
        <BiolumeField
          night
          :density="1.3"
        />
      </div>

      <div class="max-w-lg">
        <p class="mb-4 inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.2em] text-biolume-300">
          <span class="size-1.5 rounded-full bg-biolume-400 shadow-[0_0_10px_2px] shadow-biolume-400/70" />
          Inky the Squid
        </p>
        <h1 class="font-serif text-5xl leading-[1.05] sm:text-6xl lg:text-7xl">
          Humboldt <span class="text-biolume-400">Kitchen</span>
        </h1>
        <p class="mt-5 hidden max-w-md text-base text-white/70 sm:block lg:text-lg">
          A household cookbook: recipes to browse, a sous-chef to ask, and a shopping list that builds itself.
        </p>
      </div>
    </section>

    <!-- Sign-in -->
    <section class="flex items-center justify-center px-6 py-12 sm:px-10">
      <div class="w-full max-w-sm space-y-6">
        <div class="space-y-2">
          <h2 class="font-serif text-4xl">
            {{ joiningRole ? 'Welcome in' : 'Sign in' }}
          </h2>
          <p class="text-sm text-muted">
            <template v-if="joiningRole">
              Sign in with GitHub or Google to create your account.
            </template>
            <template v-else>
              Sign in to create and manage recipes.
            </template>
          </p>
        </div>

        <UAlert
          v-if="inviteError"
          color="warning"
          variant="subtle"
          icon="i-lucide-ticket-x"
          title="You need an invite from an admin"
          description="New accounts cannot be created from this page. If you already have an account, sign in below."
        />
        <UAlert
          v-else-if="joiningRole"
          color="primary"
          variant="subtle"
          icon="i-lucide-ticket-check"
          :title="`You will join as ${joiningRole}`"
          description="Your invite is ready. Pick a provider to accept it."
        />

        <div class="space-y-3">
          <UButton
            block
            size="xl"
            class="cursor-pointer"
            @click="signInWithGitHub"
          >
            <UIcon
              name="i-simple-icons-github"
              class="mr-2"
            />
            Continue with GitHub
          </UButton>
          <UButton
            block
            size="xl"
            class="cursor-pointer"
            color="neutral"
            variant="outline"
            @click="signInWithGoogle"
          >
            <UIcon
              name="i-simple-icons-google"
              class="mr-2"
            />
            Continue with Google
          </UButton>
        </div>

        <p
          v-if="!joiningRole"
          class="text-sm text-muted"
        >
          New here? Accounts are by invite only, so ask an admin for a link.
        </p>

        <template v-if="devAuthEnabled">
          <USeparator label="Development login" />
          <div class="space-y-2">
            <UButton
              v-for="persona in devPersonas"
              :key="persona.key"
              block
              :color="persona.color"
              :variant="persona.variant"
              @click="signInAsDev(persona.key)"
            >
              <UIcon
                :name="persona.icon"
                class="mr-2"
              />
              Sign in as {{ persona.label }}
            </UButton>
          </div>
        </template>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import type { DevAuthPersona } from '~~/shared/dev-auth-personas'

const config = useRuntimeConfig()
useSeoMeta({ title: 'Sign in' })

const devAuthEnabled = import.meta.dev && config.public.devAuth

const { loggedIn } = useUserSession()

if (loggedIn.value) {
  await navigateTo('/')
}

const route = useRoute()
const inviteError = computed(() => route.query.error === 'invite_required')

const { data: currentInvite, error: inviteLookupError } = await useFetch<{ role: string }>('/api/invites/current', {
  credentials: 'include'
})

const joiningRole = computed(() => {
  if (inviteLookupError.value || !currentInvite.value) return null
  return currentInvite.value.role
})

const devPersonas: Array<{
  key: DevAuthPersona
  label: string
  icon: string
  color: 'neutral' | 'primary' | 'error'
  variant: 'solid' | 'outline'
}> = [
  {
    key: 'viewer',
    label: 'Viewer',
    icon: 'i-heroicons-eye',
    color: 'neutral',
    variant: 'outline'
  },
  {
    key: 'editor',
    label: 'Editor',
    icon: 'i-heroicons-pencil-square',
    color: 'primary',
    variant: 'solid'
  },
  {
    key: 'admin',
    label: 'Admin',
    icon: 'i-heroicons-shield-check',
    color: 'error',
    variant: 'solid'
  }
]

const signInAsDev = (persona: DevAuthPersona) => {
  window.location.href = `/auth/dev?persona=${persona}`
}

const signInWithGitHub = () => {
  window.location.href = '/auth/github'
}

const signInWithGoogle = () => {
  window.location.href = '/auth/google'
}
</script>
