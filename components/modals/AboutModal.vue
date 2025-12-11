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
            <h2 class="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-purple-500 mb-2">
              Sobre a WhiteMultimodal AI
            </h2>
            <p class="text-slate-400">Restaurando a alma do cuidado em saúde mental.</p>
          </div>
          
          <div class="p-8 overflow-y-auto leading-relaxed text-slate-300 text-lg space-y-6">
            <p>
              Fundada em 2025, a empresa nasceu de um encontro improvável entre um médico psiquiatra e um especialista em tecnologia da informação, inicialmente numa relação médico–paciente. Com o tempo, descobriram não apenas afinidade de visão, mas habilidades diferentes e complementares, capazes de gerar uma solução inovadora para a saúde mental.
            </p>
            <p>
              A parceria entre os fundadores mostra que a conexão humana da psiquiatria pode ultrapassar o consultório e se transformar em inovação real. A combinação entre escuta clínica e pensamento tecnológico deu origem a um princípio simples: <span class="text-white font-semibold">quando a relação humana é forte, ela pode gerar transformação.</span>
            </p>
            <p>
              Na época, a pandemia silenciosa de transtornos mentais, o aumento do burnout e a deterioração do vínculo médico-paciente, somados à explosão da telemedicina e das IAs tradicionais, criaram um cenário em que a presença humana se perdeu: consultas rápidas, telas que achatam afetos, médicos ocupados digitando e pacientes que não se sentem realmente ouvidos.
            </p>
            <p>
              Não bastava buscar uma resposta — era preciso uma revolução.
            </p>
            <p>
              A solução não seria evitar a tecnologia, mas recriá-la com um propósito humano, capaz de restaurar exatamente aquilo que ela havia apagado.
            </p>
            <div class="bg-slate-800/50 p-6 rounded-xl border-l-4 border-purple-500 my-6">
              <p class="font-medium text-white italic">
                "Nossa história começou como consulta.<br>
                Transformou-se em parceria.<br>
                E hoje se tornou um movimento global para restaurar a alma do cuidado em saúde mental."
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
