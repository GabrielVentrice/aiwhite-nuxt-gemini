<template>
  <div>
    <!-- Floating Button -->
    <button 
      @click="isOpen = true" 
      :class="`fixed bottom-6 right-6 p-4 rounded-full shadow-2xl z-50 transition-all hover:scale-110 flex items-center gap-2 ${isOpen ? 'opacity-0 pointer-events-none' : 'bg-medical-600 text-white'}`"
    >
      <Bot :size="28" />
    </button>

    <!-- Chat Panel -->
    <div :class="`fixed top-0 right-0 h-full w-[400px] bg-white shadow-2xl transform transition-transform duration-300 z-50 border-l border-slate-200 flex flex-col ${isOpen ? 'translate-x-0' : 'translate-x-full'}`">
      <!-- Header -->
      <div class="p-4 bg-medical-600 text-white flex justify-between items-center shrink-0">
         <div class="flex items-center gap-3">
            <div class="bg-white/20 p-2 rounded-lg">
              <Stethoscope :size="24" />
            </div>
            <div>
              <h3 class="font-bold">Dr. Copilot IA</h3>
              <p class="text-xs text-medical-100">Consultor Clínico</p>
            </div>
         </div>
         <button @click="isOpen = false" class="hover:bg-white/20 p-1 rounded">
           <X :size="24" />
         </button>
      </div>

      <!-- Messages -->
      <div ref="chatEndRef" class="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50">
         <div v-for="msg in messages" :key="msg.id" :class="`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`">
           <div :class="`max-w-[85%] rounded-lg p-3 text-sm shadow-sm ${msg.role === 'user' ? 'bg-medical-600 text-white' : 'bg-white text-slate-800 border border-slate-200'}`">
             <p class="whitespace-pre-wrap leading-relaxed">{{ msg.text }}</p>
           </div>
         </div>
         <div v-if="isLoading" class="flex justify-start">
           <div class="bg-white border border-slate-200 rounded-lg p-3 text-sm">
             <div class="flex gap-1">
               <div class="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style="animation-delay: 0s"></div>
               <div class="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style="animation-delay: 0.2s"></div>
               <div class="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style="animation-delay: 0.4s"></div>
             </div>
           </div>
         </div>
      </div>

      <!-- Input -->
      <form @submit.prevent="handleSendMessage" class="p-4 bg-white border-t border-slate-200 shrink-0 relative">
          <input 
            v-model="chatInput"
            type="text" 
            placeholder="Discuta o caso..." 
            class="w-full bg-slate-100 border border-slate-300 rounded-full pl-4 pr-12 py-3 focus:outline-none focus:ring-2 focus:ring-medical-500 text-sm" 
            :disabled="isLoading" 
          />
          <button 
            type="submit" 
            :disabled="!chatInput.trim() || isLoading" 
            class="absolute right-6 top-6 text-medical-600 hover:text-medical-800 disabled:opacity-50"
          >
            <Send :size="18" />
          </button>
      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, nextTick, onMounted } from 'vue'
import { Bot, Stethoscope, X, Send } from 'lucide-vue-next'
import { createCopilotSession } from '~/services/geminiService'
import type { Chat } from '@google/genai'

const props = defineProps<{
  reportData: AnamneseResponse | null
  patientNotes: string
}>()

const isOpen = ref(false)
const chatInput = ref('')
const isLoading = ref(false)
const messages = ref<ChatMessage[]>([])
const chatEndRef = ref<HTMLDivElement | null>(null)
let copilotSession: Chat | null = null

onMounted(() => {
  try {
    copilotSession = createCopilotSession()
    messages.value.push({
      id: 'welcome',
      role: 'model',
      text: 'Olá, Doutor(a). Sou seu Copilot Clínico. Posso auxiliar com hipóteses diagnósticas, farmacologia (doses/interações) e planejamento terapêutico. Como posso ajudar neste caso?',
      timestamp: new Date()
    })
  } catch (e) {
    console.error("Failed to init copilot", e)
  }
})

// Auto-scroll to bottom when new messages arrive
watch(() => messages.value.length, async () => {
  await nextTick()
  if (chatEndRef.value) {
    chatEndRef.value.scrollIntoView({ behavior: 'smooth' })
  }
})

// Send context to copilot when report is generated
watch(() => props.reportData, (newData) => {
  if (newData && copilotSession) {
    const contextMsg = `CONTEXTO ATUAL: Paciente Notas: ${props.patientNotes}. Queixa: ${newData.anamnese_estruturada.queixa_principal}. HD: ${newData.diagnosticos_sugeridos.map(d => d.hipotese).join(', ')}.`
    
    // Send context silently (don't show in chat)
    copilotSession.sendMessage({ message: contextMsg }).catch(err => {
      console.error('Failed to send context to copilot', err)
    })
  }
})

const handleSendMessage = async () => {
  if (!chatInput.value.trim() || !copilotSession || isLoading.value) return

  const userMsg: ChatMessage = { 
    id: Date.now().toString(), 
    role: 'user', 
    text: chatInput.value, 
    timestamp: new Date() 
  }
  
  messages.value.push(userMsg)
  chatInput.value = ""
  isLoading.value = true

  try {
    const result = await copilotSession.sendMessage({ message: userMsg.text })
    const botMsg: ChatMessage = { 
      id: (Date.now() + 1).toString(), 
      role: 'model', 
      text: result.text || "Erro ao processar resposta.", 
      timestamp: new Date() 
    }
    messages.value.push(botMsg)
  } catch (error) {
    console.error('Copilot error:', error)
    messages.value.push({ 
      id: Date.now().toString(), 
      role: 'model', 
      text: "Erro ao conectar com o copiloto. Tente novamente.", 
      timestamp: new Date() 
    })
  } finally {
    isLoading.value = false
  }
}
</script>
