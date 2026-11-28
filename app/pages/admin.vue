<template>
  <section class="mx-auto max-w-5xl space-y-step-lg" aria-labelledby="dashboard-title">
    <header>
      <h1 id="dashboard-title" class="text-title font-bold text-pen-base-default">Capability Test Dashboard</h1>
      <p class="mt-step-xs text-body text-pen-muted-default">A consistent home for independent Nuxt capability testing.</p>
    </header>
    <div class="grid gap-step-md md:grid-cols-2">
      <article v-for="capability in capabilities" :key="capability.path" class="rounded-card border border-edge-base-default bg-fill-base-default p-step-md">
        <h2 class="flex items-center gap-step-sm text-heading font-bold text-pen-base-default"><img :src="capability.logo" alt="" class="size-8 shrink-0 rounded-control object-contain" />{{ capability.name }}</h2>
        <p class="my-step-sm text-body text-pen-muted-default">{{ capability.description }}</p>
        <NuxtLink :to="capability.path" class="inline-block rounded-control border border-edge-primary-default bg-fill-primary-default px-step-sm py-step-xs font-medium text-pen-primary-default hover:bg-fill-primary-hover hover:text-pen-primary-hover focus-visible:outline-focus focus-visible:outline-edge-primary-focus">Open {{ capability.name }}</NuxtLink>
      </article>
    </div>
  </section>
</template>

<script setup lang="ts">
const capabilities = useTestCapabilities()
</script>
