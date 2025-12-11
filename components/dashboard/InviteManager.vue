<template>
  <div class="bg-slate-900 border border-slate-700 rounded-2xl p-6">
    <h3 class="text-xl font-bold text-white mb-4">🎟️ Seus Convites Beta</h3>
    
    <!-- Quota Display -->
    <div class="bg-gradient-to-r from-cyan-500/10 to-purple-500/10 border border-cyan-500/30 rounded-lg p-4 mb-6">
      <div class="flex items-center justify-between">
        <div>
          <p class="text-sm text-slate-400">Convites Disponíveis</p>
          <p class="text-3xl font-bold text-white">{{ availableInvites }}</p>
        </div>
        <div class="text-right">
          <p class="text-sm text-slate-400">Aceitos</p>
          <p class="text-2xl font-bold text-cyan-400">{{ stats?.invites_accepted || 0 }}</p>
        </div>
        <div class="text-right">
          <p class="text-sm text-slate-400">Usando App</p>
          <p class="text-2xl font-bold text-purple-400">{{ stats?.invites_used_platform || 0 }}</p>
        </div>
      </div>
      
      <!-- Gamification Progress -->
      <div v-if="stats && stats.invites_used_platform > 0" class="mt-4 pt-4 border-t border-slate-700">
        <div class="flex items-center justify-between mb-2">
          <p class="text-xs text-slate-400">Progresso para próxima recompensa</p>
          <p class="text-xs text-purple-300 font-bold">{{ usageProgress }}/2 usos</p>
        </div>
        <div class="w-full bg-slate-800 rounded-full h-2">
          <div 
            class="bg-gradient-to-r from-cyan-500 to-purple-500 h-2 rounded-full transition-all duration-500"
            :style="{ width: `${(usageProgress / 2) * 100}%` }"
          ></div>
        </div>
        <p class="text-xs text-slate-500 mt-1">Ganhe +2 convites quando 2 convidados usarem a plataforma!</p>
      </div>
    </div>
    
    <!-- Generate Invite Button -->
    <button 
      @click="handleGenerateInvite"
      :disabled="availableInvites <= 0 || loading"
      class="w-full bg-gradient-to-r from-cyan-500 to-purple-500 text-white font-bold py-3 rounded-lg hover:shadow-lg hover:shadow-purple-500/25 transition-all disabled:opacity-50 disabled:cursor-not-allowed mb-6 flex items-center justify-center gap-2"
    >
      <Plus v-if="!loading" class="w-5 h-5" />
      <div v-if="loading" class="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
      <span v-if="!loading">Gerar Novo Convite</span>
      <span v-else>Gerando...</span>
    </button>
    
    <!-- No invites available message -->
    <div v-if="availableInvites <= 0" class="bg-amber-500/10 border border-amber-500/30 rounded-lg p-3 mb-4">
      <p class="text-xs text-amber-300">
        Você usou todos os seus convites. Convide pessoas que vão usar a plataforma para ganhar mais!
      </p>
    </div>
    
    <!-- Invite List -->
    <div v-if="invites.length > 0" class="space-y-3">
      <h4 class="text-sm font-bold text-slate-400 uppercase mb-2">Seus Convites</h4>
      <div 
        v-for="invite in invites" 
        :key="invite.id"
        class="bg-slate-950 border border-slate-700 rounded-lg p-4 hover:border-slate-600 transition-colors"
      >
        <div class="flex items-center justify-between">
          <div class="flex-1">
            <div class="flex items-center gap-2 mb-1">
              <p class="font-mono text-lg font-bold text-cyan-400">{{ invite.code }}</p>
              <span 
                v-if="invite.status === 'used'" 
                class="px-2 py-0.5 bg-green-500/20 text-green-400 text-xs rounded-full"
              >
                Usado
              </span>
              <span 
                v-else-if="isExpired(invite.expires_at)" 
                class="px-2 py-0.5 bg-red-500/20 text-red-400 text-xs rounded-full"
              >
                Expirado
              </span>
              <span 
                v-else 
                class="px-2 py-0.5 bg-purple-500/20 text-purple-400 text-xs rounded-full"
              >
                Disponível
              </span>
            </div>
            <p class="text-xs text-slate-500">
              <span v-if="invite.status === 'used' && invite.used_by_profile">
                Usado por {{ invite.used_by_profile.display_name }}
              </span>
              <span v-else-if="invite.invited_email">
                Enviado para {{ invite.invited_email }}
              </span>
              <span v-else-if="invite.expires_at">
                Expira em {{ formatDate(invite.expires_at) }}
              </span>
              <span v-else>
                Sem expiração
              </span>
            </p>
          </div>
          <button 
            v-if="invite.status === 'pending' && !isExpired(invite.expires_at)"
            @click="handleCopyInvite(invite.code)"
            class="text-purple-400 hover:text-purple-300 transition-colors flex items-center gap-1 text-sm"
          >
            <Copy class="w-4 h-4" />
            Copiar
          </button>
        </div>
      </div>
    </div>
    
    <!-- Empty state -->
    <div v-else class="text-center py-8">
      <p class="text-slate-500 text-sm">Você ainda não gerou nenhum convite.</p>
    </div>
    
    <!-- Toast notification -->
    <Transition name="fade">
      <div 
        v-if="showToast" 
        class="fixed bottom-4 right-4 bg-green-500 text-white px-4 py-3 rounded-lg shadow-lg flex items-center gap-2"
      >
        <Check class="w-5 h-5" />
        <span>{{ toastMessage }}</span>
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { Plus, Copy, Check } from 'lucide-vue-next'

const { generateInvite, getMyInvites, getInviteStats, copyInviteLink } = useInvites()

const invites = ref<any[]>([])
const stats = ref<any>(null)
const loading = ref(false)
const showToast = ref(false)
const toastMessage = ref('')

const availableInvites = computed(() => {
  if (!stats.value) return 0
  return stats.value.invite_quota - stats.value.invites_sent
})

const usageProgress = computed(() => {
  if (!stats.value) return 0
  return stats.value.invites_used_platform % 2
})

const loadData = async () => {
  try {
    const [invitesData, statsData] = await Promise.all([
      getMyInvites(),
      getInviteStats()
    ])
    invites.value = invitesData
    stats.value = statsData
  } catch (error) {
    console.error('Erro ao carregar dados:', error)
  }
}

const handleGenerateInvite = async () => {
  loading.value = true
  try {
    await generateInvite()
    await loadData()
    showToastMessage('Convite gerado com sucesso!')
  } catch (error: any) {
    console.error('Erro ao gerar convite:', error)
    showToastMessage('Erro ao gerar convite: ' + error.message)
  } finally {
    loading.value = false
  }
}

const handleCopyInvite = (code: string) => {
  const success = copyInviteLink(code)
  if (success) {
    showToastMessage('Link copiado para a área de transferência!')
  } else {
    showToastMessage('Erro ao copiar link')
  }
}

const showToastMessage = (message: string) => {
  toastMessage.value = message
  showToast.value = true
  setTimeout(() => {
    showToast.value = false
  }, 3000)
}

const isExpired = (expiresAt: string | null) => {
  if (!expiresAt) return false
  return new Date(expiresAt) < new Date()
}

const formatDate = (dateStr: string) => {
  const date = new Date(dateStr)
  return date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

onMounted(() => {
  loadData()
})
</script>

<style scoped>
.fade-enter-active, .fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from, .fade-leave-to {
  opacity: 0;
}
</style>
