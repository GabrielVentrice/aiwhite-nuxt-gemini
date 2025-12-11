<template>
  <Teleport to="body">
    <Transition name="fade">
      <div 
        v-if="isOpen" 
        class="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/90 backdrop-blur-lg"
        @click="$emit('close')"
      >
        <button 
          class="absolute top-6 right-6 text-slate-400 hover:text-white transition-colors p-2 hover:bg-white/10 rounded-full"
          @click="$emit('close')"
        >
          <X class="w-8 h-8" />
        </button>

        <div 
          class="w-full max-w-3xl bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
          @click.stop
        >
          <div class="p-8 border-b border-slate-800 bg-gradient-to-r from-slate-900 to-slate-800">
            <h2 class="text-3xl font-bold text-white mb-2">O Resultado</h2>
            <p class="text-slate-400">Para que serve toda essa complexidade?</p>
          </div>
          
          <div class="p-8 overflow-y-auto leading-relaxed text-slate-300 text-lg space-y-6">
            <p>
              A resposta redefine o propósito da tecnologia na saúde mental: para que a consulta possa voltar a ser simples. Ao delegar a coleta de dados, a análise de padrões e a burocracia para a IA, o médico finalmente recupera sua capacidade de oferecer o que realmente importa: escuta, presença e vínculo.
            </p>
            <p>
              A WhiteMultimodal AI opera como um Ecossistema de Copilotagem. Lembra-se das tarefas burocráticas que consomem até 60% da consulta?
            </p>
            <p>
              A IA de Documentação Clínica as automatiza, devolvendo esse tempo precioso ao cuidado. É como se o médico tivesse ao seu lado cinco residentes brilhantes e incansáveis, trabalhando silenciosamente para revelar o quadro completo do paciente. O objetivo nunca é o diagnóstico automático, mas sim o apoio inteligente à decisão clínica.
            </p>
            
            <div class="bg-slate-800/50 p-6 rounded-xl border-l-4 border-cyan-500 my-6">
              <h4 class="font-bold text-white mb-4">Uma nova era no cuidado:</h4>
              <ul class="space-y-3">
                <li class="flex gap-2">
                  <span class="text-cyan-400">•</span>
                  <span>O médico não luta mais contra a tela. A tecnologia trabalha para ele, não contra ele.</span>
                </li>
                <li class="flex gap-2">
                  <span class="text-cyan-400">•</span>
                  <span>A consulta recupera sua profundidade semiótica e analítica. A análise é ampliada, capturando o que antes era perdido.</span>
                </li>
                <li class="flex gap-2">
                  <span class="text-cyan-400">•</span>
                  <span>O cuidado se torna mais personalizado e empático. Com uma visão completa, o médico pode oferecer um tratamento verdadeiramente individualizado.</span>
                </li>
                <li class="flex gap-2">
                  <span class="text-cyan-400">•</span>
                  <span>O vínculo humano volta a ser a principal métrica de sucesso. O ser humano retorna, definitivamente, ao centro de tudo.</span>
                </li>
              </ul>
            </div>

            <div class="text-center pt-4">
              <p class="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-purple-500 font-bold text-xl">
                Faça parte dessa revolução!
              </p>
            </div>
          </div>
          
          <div class="p-6 border-t border-slate-800 bg-slate-900 flex justify-end">
            <button 
              class="px-6 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg transition-colors font-medium"
              @click="$emit('close')"
            >
              Fechar
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { X } from 'lucide-vue-next'

interface Props {
  isOpen: boolean
}

defineProps<Props>()

defineEmits<{
  close: []
}>()
</script>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
