<template>
  <div class="min-h-screen bg-slate-950 relative overflow-hidden">
    <!-- Liquid Background -->
    <div class="fixed inset-0 z-0 overflow-hidden pointer-events-none">
      <div class="absolute top-[-10%] left-[-10%] w-[50vw] h-[50vw] bg-cyan-500/20 rounded-full blur-[100px] animate-pulse mix-blend-screen" style="animation-duration: 8s" />
      <div class="absolute bottom-[-10%] right-[-10%] w-[60vw] h-[60vw] bg-purple-600/20 rounded-full blur-[120px] animate-pulse mix-blend-screen" style="animation-duration: 12s" />
      <div class="absolute top-[40%] left-[30%] w-[40vw] h-[40vw] bg-pink-500/10 rounded-full blur-[90px] animate-pulse mix-blend-screen" style="animation-duration: 10s" />
    </div>

    <!-- Header -->
    <header class="relative z-10 bg-slate-900/50 backdrop-blur-md border-b border-slate-800">
      <div class="container mx-auto px-6 py-4 flex justify-between items-center">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 bg-gradient-to-br from-cyan-500 to-purple-600 rounded-lg flex items-center justify-center">
            <Brain class="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 class="text-xl font-bold text-white">White Multimodal AI</h1>
            <p class="text-xs text-slate-400">Inteligência Clínica Psiquiátrica</p>
          </div>
        </div>
        
        <div class="flex items-center gap-4">
          <div class="text-right">
            <p class="text-sm font-medium text-white">{{ authStore.user?.displayName }}</p>
            <p class="text-xs text-slate-400">{{ authStore.user?.specialty }} • {{ authStore.user?.crm }}</p>
          </div>
          <button 
            @click="handleLogout"
            class="p-2 hover:bg-slate-800 rounded-lg transition-colors text-slate-400 hover:text-white"
            title="Sair"
          >
            <LogOut class="w-5 h-5" />
          </button>
        </div>
      </div>
    </header>

    <!-- Main Content -->
    <main class="relative z-10 h-[calc(100vh-73px)]">
      <MedicalSession />
    </main>
  </div>
</template>

<script setup lang="ts">
import { Brain, LogOut } from 'lucide-vue-next'
import { useAuthStore } from '~/stores/auth'
import MedicalSession from '~/components/medical/MedicalSession.vue'

const authStore = useAuthStore()
const router = useRouter()

// Protect route - redirect if not authenticated
onMounted(() => {
  if (!authStore.isAuthenticated) {
    router.push('/')
  }
})

const handleLogout = () => {
  authStore.logout()
  router.push('/')
}
</script>
