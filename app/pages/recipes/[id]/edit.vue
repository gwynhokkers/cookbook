<template>
  <PageShell
    eyebrow="Recipes"
    title="Edit recipe"
    description="Update your recipe."
  >
    <div>
      <div v-if="pending">
        <div class="py-8 text-center text-muted">
          <UIcon
            name="i-lucide-loader-circle"
            class="size-6 animate-spin"
          />
          <p class="mt-2">
            Loading recipe…
          </p>
        </div>
      </div>
      <div v-else-if="error">
        <UAlert
          color="error"
          title="Error"
          :description="error.message || 'Failed to load recipe'"
        />
      </div>
      <RecipeForm
        v-else-if="recipe"
        :recipe="recipe"
        :is-edit="true"
        :submitting="submitting"
        @submit="handleSubmit"
        @cancel="handleCancel"
      />
    </div>
  </PageShell>
</template>

<script setup lang="ts">
definePageMeta({
  middleware: 'editor',
  layout: 'recipes'
})
const { seo } = useAppConfig()

const route = useRoute()
const router = useRouter()
const toast = useToast()
const { submitting, updateRecipe } = useRecipeSave()

// Get the recipe ID from route params
const recipeId = Array.isArray(route.params.id) ? route.params.id[0] : route.params.id

const { data: recipe, pending, error } = await useFetch(`/api/recipes/${recipeId}`, {
  credentials: 'include'
})

if (error.value) {
  throw createError({
    statusCode: error.value.statusCode || 404,
    statusMessage: error.value.statusMessage || 'Recipe not found'
  })
}

const handleSubmit = async (data: any) => {
  try {
    await updateRecipe(recipeId as string, data)

    toast.add({
      title: 'Recipe updated',
      description: 'Your changes were saved successfully.'
    })

    await navigateTo(`/recipes/${recipeId}`)
  } catch (error: any) {
    console.error('Failed to update recipe:', error)
    toast.add({
      color: 'error',
      title: 'Unable to update recipe',
      description: error?.data?.statusMessage || error?.message || 'Please try again in a moment.'
    })
  }
}

const handleCancel = () => {
  router.back()
}

useSeoMeta({
  title: `Edit | ${recipe.value?.title} | ${seo?.siteName}`,
  ogTitle: `Edit | ${recipe.value?.title} | ${seo?.siteName}`,
  description: `Edit ${recipe.value?.title} recipe`,
  ogDescription: `Edit | ${recipe.value?.title} | ${seo?.siteName}`
})

defineOgImage('Kitchen.takumi', {
  eyebrow: seo?.siteName,
  title: `Edit ${recipe.value?.title}`,
  description: `Edit ${recipe.value?.title} recipe`
})
</script>
