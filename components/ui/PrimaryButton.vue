<template>
  <button 
    :type="type"
    :disabled="disabled"
    :class="buttonClasses"
    @click="$emit('click')"
  >
    <div class="absolute inset-0 bg-white/20 group-hover:bg-transparent transition-colors duration-300" />
    <span class="relative flex items-center justify-center gap-2">
      <slot />
      <ChevronRight v-if="!disabled" class="w-5 h-5 group-hover:translate-x-1 transition-transform" />
    </span>
  </button>
</template>

<script setup lang="ts">
import { ChevronRight } from 'lucide-vue-next'
import { computed } from 'vue'

interface Props {
  type?: 'button' | 'submit' | 'reset'
  disabled?: boolean
  class?: string
}

const props = withDefaults(defineProps<Props>(), {
  type: 'button',
  disabled: false,
  class: ''
})

defineEmits<{
  click: []
}>()

const buttonClasses = computed(() => [
  'relative group px-8 py-4 bg-gradient-to-r from-cyan-500 via-purple-500 to-pink-500 rounded-full font-bold text-white shadow-lg hover:shadow-cyan-500/50 transition-all duration-300 transform hover:-translate-y-1 overflow-hidden disabled:opacity-70 disabled:cursor-not-allowed',
  props.class
])
</script>
