<template>
  <div class="fixed inset-0 z-0 overflow-hidden bg-slate-950 pointer-events-none">
    <div 
      class="absolute top-[-10%] left-[-10%] w-[50vw] h-[50vw] bg-cyan-500/20 rounded-full blur-[100px] animate-pulse mix-blend-screen" 
      style="animation-duration: 8s"
    />
    <div 
      class="absolute bottom-[-10%] right-[-10%] w-[60vw] h-[60vw] bg-purple-600/20 rounded-full blur-[120px] animate-pulse mix-blend-screen" 
      style="animation-duration: 12s"
    />
    <div 
      class="absolute top-[40%] left-[30%] w-[40vw] h-[40vw] bg-pink-500/10 rounded-full blur-[90px] animate-pulse mix-blend-screen" 
      style="animation-duration: 10s"
    />
    <div class="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 brightness-100 contrast-150" />
  </div>
</template>

<script setup lang="ts">
</script>
