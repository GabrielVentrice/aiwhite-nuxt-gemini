<template>
  <div class="bg-white rounded-lg border shadow-sm overflow-hidden mb-6" :class="`border-${color}-200`">
    <button 
      @click="$emit('toggle')" 
      :class="`w-full flex items-center justify-between p-4 transition-colors ${isExpanded ? `bg-${color}-50` : 'hover:bg-slate-50'}`"
    >
      <div class="flex items-center gap-3">
        <div :class="`bg-${color}-600 text-white p-2 rounded-lg`">
          <component :is="getIcon()" :size="20" />
        </div>
        <h4 class="font-bold text-slate-800">{{ title }}</h4>
      </div>
      <ChevronUp v-if="isExpanded" :size="20" class="text-slate-400" />
      <ChevronDown v-else :size="20" class="text-slate-400" />
    </button>
    <div v-if="isExpanded" :class="`p-4 border-t bg-white border-${color}-100`">
      <slot />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ChevronUp, ChevronDown, Cpu, Lightbulb, Waves, AlertTriangle, Stethoscope } from 'lucide-vue-next'

const props = defineProps<{
  title: string
  icon: string
  color: string
  isExpanded: boolean
}>()

defineEmits<{
  toggle: []
}>()

const getIcon = () => {
  const icons: Record<string, any> = {
    cpu: Cpu,
    lightbulb: Lightbulb,
    waves: Waves,
    alert: AlertTriangle,
    stethoscope: Stethoscope
  }
  return icons[props.icon] || Cpu
}
</script>
