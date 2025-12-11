<template>
  <Teleport to="body">
    <Transition name="fade">
      <div 
        v-if="isOpen" 
        class="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/90 backdrop-blur-md"
        @click="$emit('close')"
      >
        <button 
          class="absolute top-6 right-6 text-slate-400 hover:text-white transition-colors"
          @click="$emit('close')"
        >
          <X class="w-8 h-8" />
        </button>

        <div 
          class="w-full max-w-5xl aspect-video bg-slate-900 rounded-2xl overflow-hidden shadow-2xl border border-slate-800 relative"
          @click.stop
        >
          <div class="w-full h-full flex items-center justify-center text-slate-500 bg-slate-800">
            (Vídeo Demo Placeholder)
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
