<template>
  <div class="antialiased text-slate-200 selection:bg-cyan-500/30 selection:text-cyan-200 bg-slate-950 min-h-screen flex flex-col relative overflow-hidden">
    <LiquidBackground />
    <NuxtPage />
  </div>
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import { useAuthStore } from '~/stores/auth'

const authStore = useAuthStore()

// Initialize auth on app mount
onMounted(() => {
  authStore.initAuth()
})
</script>
