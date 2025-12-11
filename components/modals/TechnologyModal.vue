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
          class="w-full max-w-4xl bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
          @click.stop
        >
          <div class="p-8 border-b border-slate-800 bg-gradient-to-r from-slate-900 to-slate-800">
            <h2 class="text-3xl font-bold text-white mb-2">WhiteMultimodal AI</h2>
            <p class="text-lg text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-purple-500 font-semibold">
              O Primeiro Sistema de Inteligência Clínica que Vê, Ouve e Compreende.
            </p>
          </div>
          
          <div class="p-8 overflow-y-auto leading-relaxed text-slate-300 space-y-8">
            <div class="text-center mb-8">
              <p class="text-xl font-medium text-white">A base, um ecossistema inteligente.</p>
              <p class="text-slate-400">Cinco IAs, Um Único Propósito</p>
            </div>

            <div class="grid gap-6">
              <div class="flex gap-4 p-4 bg-slate-800/50 rounded-xl border border-slate-700 hover:border-cyan-500/50 transition-colors">
                <div class="w-10 h-10 bg-cyan-900/30 rounded-lg flex items-center justify-center text-cyan-400 shrink-0 font-bold">1</div>
                <div>
                  <h3 class="text-lg font-bold text-white mb-1">IA de Visão Clínica</h3>
                  <p class="text-sm text-slate-400">Lê microexpressões faciais, variações afetivas, energia psicomotora e sinais comportamentais sutis que muitas vezes passam despercebidos pelo vídeo comum.</p>
                </div>
              </div>

              <div class="flex gap-4 p-4 bg-slate-800/50 rounded-xl border border-slate-700 hover:border-purple-500/50 transition-colors">
                <div class="w-10 h-10 bg-purple-900/30 rounded-lg flex items-center justify-center text-purple-400 shrink-0 font-bold">2</div>
                <div>
                  <h3 class="text-lg font-bold text-white mb-1">IA de Voz e Prosódia</h3>
                  <p class="text-sm text-slate-400">Analisa ritmo, entonação e tensão vocal — componentes essenciais para a compreensão de quadros de depressão, ansiedade ou mania.</p>
                </div>
              </div>

              <div class="flex gap-4 p-4 bg-slate-800/50 rounded-xl border border-slate-700 hover:border-pink-500/50 transition-colors">
                <div class="w-10 h-10 bg-pink-900/30 rounded-lg flex items-center justify-center text-pink-400 shrink-0 font-bold">3</div>
                <div>
                  <h3 class="text-lg font-bold text-white mb-1">IA Semântica e Narrativa Humana</h3>
                  <p class="text-sm text-slate-400">Compreende o discurso do paciente, identificando padrões, contradições, temas recorrentes e marcadores linguísticos de sofrimento psíquico.</p>
                </div>
              </div>

              <div class="flex gap-4 p-4 bg-slate-800/50 rounded-xl border border-slate-700 hover:border-blue-500/50 transition-colors">
                <div class="w-10 h-10 bg-blue-900/30 rounded-lg flex items-center justify-center text-blue-400 shrink-0 font-bold">4</div>
                <div>
                  <h3 class="text-lg font-bold text-white mb-1">IA de Documentação Clínica</h3>
                  <p class="text-sm text-slate-400">Gera relatórios, prescrições e evoluções de forma automatizada, permitindo que o médico foque 100% no paciente, e não no teclado.</p>
                </div>
              </div>

              <div class="flex gap-4 p-4 bg-slate-800/50 rounded-xl border border-slate-700 hover:border-emerald-500/50 transition-colors">
                <div class="w-10 h-10 bg-emerald-900/30 rounded-lg flex items-center justify-center text-emerald-400 shrink-0 font-bold">5</div>
                <div>
                  <h3 class="text-lg font-bold text-white mb-1">IA de Insight e Apoio Decisório</h3>
                  <p class="text-sm text-slate-400">Integra os sinais multimodais para oferecer uma visão mais ampla, sugerindo perguntas pertinentes e destacando pontos de atenção que merecem investigação.</p>
                </div>
              </div>
            </div>

            <div class="text-center py-6 border-t border-slate-800 mt-6">
              <p class="text-white font-semibold mb-4">Nunca um diagnóstico automático. Sempre um apoio inteligente.</p>
              <p class="text-slate-400 text-sm">
                Ao conectar esses pontos, a tecnologia não apenas restaura o que foi perdido, mas cria uma nova capacidade de percepção clínica, com benefícios tangíveis e quantificável para profissionais, pacientes e para o ecossistema de saúde como um todo.
              </p>
              <p class="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-purple-500 font-bold text-lg mt-6">
                A tecnologia evoluiu. Agora, ela finalmente entende o que é ser humano.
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
