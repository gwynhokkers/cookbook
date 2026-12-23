<script setup lang="ts">
import type { NuxtError } from '#app'

const props = defineProps<{
  error: NuxtError
}>()

const { loggedIn } = useUserSession()

const copy = computed(() => {
  switch (props.error.statusCode) {
    case 401:
      return {
        eyebrow: 'Sign-in required',
        title: 'This table is set for members',
        description: 'You need to sign in to see this page. If you were invited, your link will bring you straight in.',
        icon: 'i-lucide-lock-keyhole'
      }
    case 403:
      return {
        eyebrow: 'Off the menu',
        title: 'Your role cannot open this page',
        description: loggedIn.value
          ? 'Your account does not have access here. Ask an admin if you think it should.'
          : 'Sign in with an account that has access, or ask an admin for an invite.',
        icon: 'i-lucide-shield-alert'
      }
    case 404:
      return {
        eyebrow: 'Page not found',
        title: 'Nothing simmering here',
        description: 'The page may have moved, or the recipe was taken off the hob. Try a search instead.',
        icon: 'i-lucide-chef-hat'
      }
    default:
      return {
        eyebrow: 'Something went wrong',
        title: 'The kitchen hit a snag',
        description: 'That was our fault, not yours. Give it another go in a moment.',
        icon: 'i-lucide-flame'
      }
  }
})

const needsSignIn = computed(() => !loggedIn.value && [401, 403].includes(props.error.statusCode))

const showDebug = import.meta.dev && Boolean(props.error.stack)

useSeoMeta({
  title: () => copy.value.eyebrow,
  description: () => copy.value.description,
  robots: 'noindex'
})

useHead({
  htmlAttrs: { lang: 'en' }
})

function goHome() {
  clearError({ redirect: '/' })
}

function goSearch() {
  clearError({ redirect: '/search' })
}

function goLogin() {
  clearError({ redirect: '/login' })
}
</script>

<template>
  <UApp>
    <AppHeader />

    <UMain>
      <main class="relative isolate flex min-h-[calc(100svh-var(--ui-header-height))] items-center overflow-hidden">
        <div
          class="absolute inset-0 -z-10"
          aria-hidden="true"
          style="background: radial-gradient(55% 60% at 80% 0%, color-mix(in oklab, var(--color-abyss-500) 14%, transparent), transparent 70%), radial-gradient(50% 60% at 10% 100%, color-mix(in oklab, var(--color-biolume-500) 12%, transparent), transparent 70%)"
        >
          <BiolumeField :density="0.8" />
        </div>

        <div class="mx-auto w-full max-w-5xl px-6 py-16 sm:px-10">
          <p class="mb-6 inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.2em] text-biolume-700 dark:text-biolume-300">
            <UIcon
              :name="copy.icon"
              class="size-4"
            />
            {{ copy.eyebrow }}
            <span class="text-muted">· {{ error.statusCode }}</span>
          </p>

          <h1 class="max-w-2xl font-serif text-5xl leading-[1.05] sm:text-6xl lg:text-7xl">
            {{ copy.title }}
          </h1>
          <p class="mt-6 max-w-xl text-lg text-muted">
            {{ copy.description }}
          </p>

          <div class="mt-10 flex flex-wrap gap-3">
            <UButton
              v-if="needsSignIn"
              size="lg"
              icon="i-lucide-log-in"
              @click="goLogin"
            >
              Sign in
            </UButton>
            <UButton
              size="lg"
              :color="needsSignIn ? 'neutral' : 'primary'"
              :variant="needsSignIn ? 'outline' : 'subtle'"
              icon="i-lucide-house"
              @click="goHome"
            >
              Back to the kitchen
            </UButton>
            <UButton
              v-if="error.statusCode === 404"
              size="lg"
              color="neutral"
              variant="ghost"
              icon="i-lucide-search"
              @click="goSearch"
            >
              Search recipes
            </UButton>
          </div>

          <details
            v-if="showDebug"
            class="mt-12 max-w-3xl rounded-lg border border-default bg-elevated/60 p-4 text-sm"
          >
            <summary class="cursor-pointer text-muted">
              Developer details
            </summary>
            <p class="mt-3 font-medium">
              {{ error.message }}
            </p>
            <pre class="mt-2 max-h-72 overflow-auto whitespace-pre-wrap text-xs text-muted">{{ error.stack }}</pre>
          </details>
        </div>
      </main>
    </UMain>

    <AppFooter />
  </UApp>
</template>
