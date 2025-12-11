<template>
  <div class="mb-4">
    <span class="font-bold text-slate-900">{{ label }}: </span>
    <span class="text-slate-800 whitespace-pre-wrap">{{ content || "Não informado." }}</span>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  label: string
  content: string | undefined
}>()
</script>
