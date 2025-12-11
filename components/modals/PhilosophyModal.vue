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
              Nossa Filosofia
            </h2>
            <p class="text-slate-400">Tecnologia que amplifica a empatia.</p>
          </div>
          
          <div class="p-8 overflow-y-auto leading-relaxed text-slate-300 text-lg space-y-6">
            <p>
              Diante desse desafio, emerge uma nova e paradoxal filosofia, na qual a tecnologia mais avançada — a inteligência artificial — não serve para substituir, mas para amplificar a empatia. A tese central é que a IA pode restaurar o vínculo humano, redefinindo-o como a métrica principal de sucesso. Esta abordagem inverte a narrativa distópica e propõe um futuro onde a tecnologia remove barreiras em vez de criá-las.
            </p>
            <p>
              Esta nova filosofia se propõe a resolver o problema central da prática clínica moderna: a erosão da conexão humana causada pelas ferramentas que deveriam, ironicamente, nos aproximar.
            </p>
            <p>
              O princípio fundamental desta nova era é articulado em uma afirmação audaciosa e contraintuitiva:
            </p>
            <div class="bg-slate-800/50 p-6 rounded-xl border-l-4 border-cyan-500 my-6">
              <p class="font-medium text-white italic mb-2">
                "Quanto mais IA, mais humano fica o cuidado."
              </p>
              <p class="text-sm text-cyan-400">— Gabriel Capanema</p>
            </div>
            <p>
              Essa revolução tecnológica não veio de engenheiros, big techs ou laboratórios de robótica. Veio de um psiquiatra.
            </p>
            <div class="bg-slate-800/50 p-6 rounded-xl border-l-4 border-purple-500 my-6">
              <p class="font-medium text-white italic mb-2">
                "Ninguém melhor do que um psiquiatra para ensinar uma IA a cuidar das pessoas."
              </p>
              <p class="text-sm text-purple-400">— Tullio Fontana</p>
            </div>
            <p>
              Assim como a medicina, A tecnologia não é um fim em si mesma, mas um meio para uma compreensão mais profunda da experiência humana.
            </p>
            <p>
              Uma filosofia tão contraintuitiva, no entanto, seria mera retórica sem uma execução impecável.
            </p>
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
