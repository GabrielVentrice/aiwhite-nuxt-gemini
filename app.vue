<template>
  <div class="min-h-screen">
    <LiquidBackground />
    
    <div class="relative z-10">
      <!-- Navigation -->
      <nav class="fixed top-0 left-0 right-0 z-50 bg-slate-950/80 backdrop-blur-md border-b border-slate-800">
        <div class="container mx-auto px-6 py-4 flex justify-between items-center">
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 bg-gradient-to-br from-cyan-500 to-purple-600 rounded-lg flex items-center justify-center">
              <Brain class="w-6 h-6 text-white" />
            </div>
            <span class="text-xl font-bold text-white">AI (White Multimodal</span>
          </div>
          
          <div class="hidden md:flex items-center gap-6">
            <a href="#features" class="text-slate-300 hover:text-white transition-colors">Recursos</a>
            <a href="#pricing" class="text-slate-300 hover:text-white transition-colors">Preços</a>
            <button 
              class="text-slate-300 hover:text-white transition-colors"
              @click="isAboutOpen = true"
            >
              Sobre
            </button>
            <NuxtLink to="/login" class="text-slate-300 hover:text-white transition-colors">
              Login
            </NuxtLink>
            <PrimaryButton @click="() => navigateTo('/register')" class="!px-6 !py-2">
              Começar Agora
            </PrimaryButton>
          </div>
        </div>
      </nav>

      <!-- Hero Section -->
      <section class="pt-32 pb-20 px-6">
        <div class="container mx-auto text-center">
          <h1 class="text-5xl md:text-7xl font-bold text-white mb-6 leading-tight">
            Psiquiatria com
            <span class="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-purple-500 to-pink-500">
              IA Multimodal
            </span>
          </h1>
          
          <p class="text-xl md:text-2xl text-slate-300 mb-12 max-w-3xl mx-auto leading-relaxed">
            Análise inteligente de consultas psiquiátricas com áudio, vídeo e texto. 
            Gere prontuários completos automaticamente e restaure o vínculo médico-paciente.
          </p>

          <div class="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <PrimaryButton @click="() => navigateTo('/register')" class="!px-10 !py-5 !text-lg">
              <Rocket class="w-6 h-6" />
              Iniciar Teste Gratuito
            </PrimaryButton>
            <button 
              class="px-10 py-5 bg-white/10 hover:bg-white/20 backdrop-blur-sm text-white rounded-full font-bold transition-all duration-300 flex items-center gap-2"
              @click="isVideoOpen = true"
            >
              <PlayCircle class="w-6 h-6" />
              Ver Demo
            </button>
          </div>

          <div class="mt-12 flex justify-center gap-8 text-slate-400 text-sm">
            <div class="flex items-center gap-2">
              <CheckCircle2 class="w-5 h-5 text-green-400" />
              <span>Sem cartão de crédito</span>
            </div>
            <div class="flex items-center gap-2">
              <CheckCircle2 class="w-5 h-5 text-green-400" />
              <span>14 dias grátis</span>
            </div>
            <div class="flex items-center gap-2">
              <CheckCircle2 class="w-5 h-5 text-green-400" />
              <span>Cancele quando quiser</span>
            </div>
          </div>
        </div>
      </section>

      <!-- Features Section -->
      <section id="features" class="py-20 px-6">
        <div class="container mx-auto">
          <div class="text-center mb-16">
            <h2 class="text-4xl md:text-5xl font-bold text-white mb-4">
              Recursos Revolucionários
            </h2>
            <p class="text-xl text-slate-400">
              Tecnologia de ponta para transformar sua prática clínica
            </p>
          </div>

          <div class="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            <div 
              v-for="feature in features" 
              :key="feature.title"
              class="bg-slate-900/50 backdrop-blur-sm border border-slate-800 rounded-2xl p-8 hover:border-purple-500/50 transition-all duration-300 hover:-translate-y-2"
            >
              <div class="w-14 h-14 bg-gradient-to-br from-cyan-500 to-purple-600 rounded-xl flex items-center justify-center mb-6">
                <component :is="feature.icon" class="w-7 h-7 text-white" />
              </div>
              <h3 class="text-2xl font-bold text-white mb-3">{{ feature.title }}</h3>
              <p class="text-slate-400 leading-relaxed">{{ feature.description }}</p>
            </div>
          </div>
        </div>
      </section>

      <!-- CTA Section -->
      <section class="py-20 px-6">
        <div class="container mx-auto">
          <div class="bg-gradient-to-r from-cyan-500 via-purple-500 to-pink-500 rounded-3xl p-12 text-center">
            <h2 class="text-4xl md:text-5xl font-bold text-white mb-6">
              Pronto para Revolucionar sua Prática?
            </h2>
            <p class="text-xl text-white/90 mb-8 max-w-2xl mx-auto">
              Junte-se a centenas de profissionais que já transformaram sua forma de atender
            </p>
            <PrimaryButton 
              @click="() => navigateTo('/register')" 
              class="!bg-white !text-purple-600 hover:!bg-slate-100"
            >
              Começar Agora Gratuitamente
            </PrimaryButton>
          </div>
        </div>
      </section>

      <!-- Footer -->
      <footer class="py-12 px-6 border-t border-slate-800">
        <div class="container mx-auto text-center text-slate-400">
          <p>&copy; 2025 WhiteMultimodal AI. Todos os direitos reservados.</p>
        </div>
      </footer>
    </div>

    <!-- Modals -->
    <VideoModal :is-open="isVideoOpen" @close="isVideoOpen = false" />
    <AboutModal :is-open="isAboutOpen" @close="isAboutOpen = false" />
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { 
  Brain, 
  Rocket, 
  PlayCircle, 
  CheckCircle2,
  Video,
  Mic,
  FileText,
  Zap,
  ShieldCheck,
  BrainCircuit
} from 'lucide-vue-next'

const isVideoOpen = ref(false)
const isAboutOpen = ref(false)

const features = [
  {
    icon: Video,
    title: 'Análise Multimodal',
    description: 'Captura e análise simultânea de áudio, vídeo e texto para uma compreensão completa da consulta.'
  },
  {
    icon: BrainCircuit,
    title: 'IA Gemini 2.5',
    description: 'Powered by Google Gemini, a IA mais avançada para análise médica e geração de prontuários.'
  },
  {
    icon: FileText,
    title: 'Prontuários Automáticos',
    description: 'Geração automática de prontuários estruturados seguindo padrões médicos e CID-10.'
  },
  {
    icon: Mic,
    title: 'Biometria Vocal',
    description: 'Análise psicoacústica para detectar padrões emocionais e sinais de alerta.'
  },
  {
    icon: Zap,
    title: 'Copilot Clínico',
    description: 'Assistente IA em tempo real para hipóteses diagnósticas e sugestões terapêuticas.'
  },
  {
    icon: ShieldCheck,
    title: 'Segurança Total',
    description: 'Dados criptografados e conformidade com LGPD e regulamentações médicas.'
  }
]

// Import global styles
import '@/assets/css/main.css'
</script>
