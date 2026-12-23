<template>
  <PageShell
    narrow
    eyebrow="Invite"
    :title="copy.title"
    :description="copy.description"
  >
    <UButton
      to="/login"
      size="lg"
      icon="i-lucide-log-in"
    >
      Sign in
    </UButton>
  </PageShell>
</template>

<script setup lang="ts">
import { unavailableCopy } from '~~/shared/utils/inviteCopy'

const route = useRoute()
const reason = typeof route.query.reason === 'string' ? route.query.reason : null
const copy = unavailableCopy(reason)
</script>
