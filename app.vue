<template>
  <div class="min-h-screen font-sans text-slate-200 selection:bg-purple-500/30">
    <LiquidBackground />
    <NuxtPage />
  </div>
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import { useAuthStore } from '~/stores/auth'
import LiquidBackground from '~/components/ui/LiquidBackground.vue'

const authStore = useAuthStore()

// Initialize auth on app mount
onMounted(() => {
  authStore.initAuth()
})

// Import global styles
import '@/assets/css/main.css'
</script>
