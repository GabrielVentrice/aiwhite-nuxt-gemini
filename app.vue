<template>
  <div class="min-h-screen font-sans text-slate-200 selection:bg-purple-500/30">
    <LiquidBackground />

    <!-- NAVBAR -->
    <nav class="fixed w-full z-50 top-0 left-0 border-b border-white/5 bg-slate-950/80 backdrop-blur-xl">
      <div class="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
        <div class="flex items-center gap-2">
          <Brain class="w-8 h-8 text-transparent bg-clip-text bg-gradient-to-tr from-cyan-400 to-purple-500" />
          <span class="text-2xl font-bold tracking-tight">
            <span class="text-white">AI</span> <span class="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-violet-500">(White Multimodal</span>
          </span>
        </div>

        <!-- MENU CENTRALIZADO -->
        <div class="hidden lg:flex items-center gap-8">
          <button @click="aboutOpen = true" class="text-sm font-medium text-slate-400 hover:text-white transition-colors cursor-pointer bg-transparent border-none">A Empresa</button>
          <button @click="philosophyOpen = true" class="text-sm font-medium text-slate-400 hover:text-white transition-colors cursor-pointer bg-transparent border-none">Filosofia</button>
          <button @click="techOpen = true" class="text-sm font-medium text-slate-400 hover:text-white transition-colors cursor-pointer bg-transparent border-none">Tecnologia</button>
          <button @click="resultOpen = true" class="text-sm font-medium text-slate-400 hover:text-white transition-colors cursor-pointer bg-transparent border-none">Resultado</button>
        </div>

        <div class="flex items-center gap-4">
          <button @click="openAuth('login')" class="text-sm font-medium text-slate-300 hover:text-white transition-colors">
            Entrar
          </button>
          <button @click="openAuth('register')" class="hidden md:block px-5 py-2 rounded-full bg-white/10 hover:bg-white/20 text-white text-sm font-medium transition-all border border-white/5">
            Criar Conta
          </button>
        </div>
      </div>
    </nav>

    <!-- HERO SECTION -->
    <section id="tech" class="relative pt-40 pb-20 px-6 z-10 text-center max-w-5xl mx-auto">
      <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-green-500/10 border border-green-500/20 text-green-400 text-xs font-semibold uppercase tracking-wider mb-8 animate-fade-in-down">
        <span class="w-2 h-2 rounded-full bg-green-400 animate-pulse"></span>
        Revolução no Atendimento Psiquiátrico
      </div>

      <h1 class="text-5xl md:text-7xl font-bold text-white mb-6 tracking-tight leading-tight">
        Quando a tecnologia escuta, <br class="hidden md:block"/>
        <span class="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-purple-400 to-pink-400">o cuidado volta a ter alma.</span>
      </h1>

      <p class="text-xl md:text-2xl font-semibold text-white/90 mb-4 max-w-3xl mx-auto">
        O primeiro sistema de inteligência clínica que vê, ouve e compreende o humano.
      </p>
        
      <p class="text-lg text-slate-400 max-w-2xl mx-auto mb-10 leading-relaxed">
        Atualmente, o médico escreve mais e ouve menos. A AI (White Multimodal é a ponte entre a empatia e a engenharia, devolvendo o seu tempo de estar com o paciente.
      </p>

      <div class="flex flex-col md:flex-row items-center justify-center gap-4">
        <PrimaryButton @click="openAuth('register')">
          Testar o Futuro Agora
        </PrimaryButton>
        <button 
          @click="isVideoOpen = true"
          class="flex items-center gap-2 px-6 py-4 rounded-full text-slate-300 hover:text-white transition-colors"
        >
          <PlayCircle class="w-5 h-5" /> Ver Ecossistema
        </button>
      </div>
    </section>

    <!-- SEÇÃO: O PROBLEMA (HISTÓRIA) -->
    <section id="history" class="py-20 px-6 relative z-10 bg-slate-900/30">
      <div class="max-w-4xl mx-auto text-center">
        <h2 class="text-3xl font-bold text-white mb-4">A Barreira Invisível</h2>
        <div class="flex flex-col md:flex-row items-center justify-center gap-8 mt-10">
          <div class="relative w-40 h-40 flex items-center justify-center">
            <div class="absolute inset-0 rounded-full border-4 border-slate-700"></div>
            <div class="absolute inset-0 rounded-full border-4 border-purple-500 border-t-transparent animate-spin" style="animation-duration: 3s"></div>
            <span class="text-4xl font-bold text-white">60%</span>
          </div>
          <div class="text-left max-w-lg">
            <p class="text-xl text-slate-300 mb-2 font-medium">Do tempo da consulta é perdido em burocracia.</p>
            <p class="text-slate-400 text-sm mb-4">O objetivo aqui é que a tecnologia seja uma ponte e não uma barreira. Quando a tecnologia sai do centro, o humano volta para ele.</p>
            <p class="text-cyan-400 font-semibold italic text-lg">
              "A união de tecnologia e ciência capaz de libertar o médico do teclado e resgatar a empatia na relação médico-paciente."
            </p>
          </div>
        </div>
      </div>
    </section>

    <!-- SEÇÃO: O ECOSSISTEMA WHITE MULTIMODAL (VISUAL FLOWCHARTS) -->
    <section id="ecosystem" class="py-24 px-6 relative z-10 border-t border-white/5 bg-slate-900">
      <div class="max-w-6xl mx-auto">
        <div class="text-center mb-20">
          <h2 class="text-4xl md:text-5xl font-bold text-white mb-6">Ver e ouvir o que a tela esconde.</h2>
          <p class="text-slate-400 max-w-2xl mx-auto text-lg">
            A AI (White Multimodal usa uma arquitetura multimodal que analisa sinais para gerar um rascunho estruturado do Exame do Estado Mental.
          </p>
        </div>

        <!-- DIAGRAMA 1: ARQUITETURA MULTIMODAL -->
        <div class="flex flex-col md:flex-row items-center justify-center gap-8 md:gap-16 mb-32">
          <!-- Inputs Column -->
          <div class="flex flex-col gap-8 w-full md:w-auto">
            <!-- Video -->
            <div class="flex items-center gap-4 bg-slate-800/50 p-4 rounded-xl border border-slate-700">
              <div class="w-12 h-12 flex items-center justify-center bg-slate-700 rounded-lg text-white">
                <Video :size="24" />
              </div>
              <div>
                <h4 class="text-white font-bold">Vídeo</h4>
                <p class="text-slate-400 text-sm">Expressão facial, postura, motricidade.</p>
              </div>
            </div>
            <!-- Audio -->
            <div class="flex items-center gap-4 bg-slate-800/50 p-4 rounded-xl border border-slate-700">
              <div class="w-12 h-12 flex items-center justify-center bg-slate-700 rounded-lg text-white">
                <Waves :size="24" />
              </div>
              <div>
                <h4 class="text-white font-bold">Áudio</h4>
                <p class="text-slate-400 text-sm">Tom, ritmo, fluência, prosódia.</p>
              </div>
            </div>
            <!-- Text -->
            <div class="flex items-center gap-4 bg-slate-800/50 p-4 rounded-xl border border-slate-700">
              <div class="w-12 h-12 flex items-center justify-center bg-slate-700 rounded-lg text-white">
                <FileText :size="24" />
              </div>
              <div>
                <h4 class="text-white font-bold">Texto</h4>
                <p class="text-slate-400 text-sm">Conteúdo da fala, temas, coerência.</p>
              </div>
            </div>
          </div>

          <!-- Arrows Visual (Hidden on mobile) -->
          <div class="hidden md:flex flex-col gap-6 justify-center items-center opacity-50">
            <div class="w-16 h-[2px] bg-gradient-to-r from-slate-600 to-slate-400 rotate-45 transform translate-y-8"></div>
            <div class="w-24 h-[2px] bg-gradient-to-r from-slate-600 to-slate-400"></div>
            <div class="w-16 h-[2px] bg-gradient-to-r from-slate-600 to-slate-400 -rotate-45 transform -translate-y-8"></div>
          </div>

          <!-- Central Engine -->
          <div class="relative">
            <div class="absolute inset-0 bg-purple-500/20 blur-3xl rounded-full"></div>
            <div class="w-48 h-48 bg-slate-800 rounded-full border-2 border-purple-500/50 flex flex-col items-center justify-center relative z-10 shadow-2xl shadow-purple-900/50">
              <Brain :size="64" class="text-purple-400 mb-2" />
              <span class="text-white font-bold text-center px-4">WhiteMultimodal Clinical Engine</span>
            </div>
          </div>
        </div>

        <!-- DIVIDER -->
        <div class="w-full h-px bg-gradient-to-r from-transparent via-slate-700 to-transparent mb-24"></div>

        <!-- DIAGRAMA 2: FLUXO DE VALOR -->
        <div class="text-center mb-16">
          <h2 class="text-3xl md:text-4xl font-bold text-white mb-4">A tecnologia sai do centro.<br/>O humano volta para ele.</h2>
        </div>

        <div class="flex flex-col md:flex-row items-center justify-center gap-4 relative">
          <!-- Step 1 -->
          <div class="flex flex-col items-center text-center max-w-[200px] z-10">
            <div class="w-20 h-20 bg-white text-slate-900 rounded-2xl flex items-center justify-center mb-6 shadow-xl">
              <Users :size="32" />
            </div>
            <p class="text-white font-medium mb-2">O médico foca no diálogo.</p>
          </div>

          <!-- Arrow 1 -->
          <div class="hidden md:flex items-center justify-center w-32">
            <div class="h-[2px] w-full bg-slate-700"></div>
            <ChevronRight class="text-slate-500 -ml-2" />
          </div>
          <div class="md:hidden h-12 w-[2px] bg-slate-700 my-2"></div>

          <!-- Step 2 -->
          <div class="flex flex-col items-center text-center max-w-[200px] z-10">
            <div class="w-20 h-20 bg-white text-slate-900 rounded-2xl flex items-center justify-center mb-6 shadow-xl">
              <Waves :size="32" />
            </div>
            <p class="text-white font-medium mb-2">A IA escuta, transcreve e organiza.</p>
          </div>

          <!-- Arrow 2 -->
          <div class="hidden md:flex items-center justify-center w-32">
            <div class="h-[2px] w-full bg-slate-700"></div>
            <ChevronRight class="text-slate-500 -ml-2" />
          </div>
          <div class="md:hidden h-12 w-[2px] bg-slate-700 my-2"></div>

          <!-- Step 3 -->
          <div class="flex flex-col items-center text-center max-w-[200px] z-10">
            <div class="w-20 h-20 bg-white text-slate-900 rounded-2xl flex items-center justify-center mb-6 shadow-xl relative">
              <FileText :size="32" />
              <Sparkles :size="20" class="absolute -top-2 -right-2 text-purple-500 fill-purple-500 animate-pulse" />
            </div>
            <p class="text-white font-medium mb-2">A conversa fluida vira documentação inteligente.</p>
          </div>
        </div>

      </div>
    </section>

    <!-- SEÇÃO: VOCÊ NÃO ESTÁ SOZINHO (VISÃO) -->
    <section id="vision" class="py-24 px-6 relative z-10 text-center">
      <div class="absolute inset-0 bg-gradient-to-b from-transparent via-purple-900/10 to-transparent pointer-events-none" />
      <div class="max-w-4xl mx-auto">
        <div class="w-20 h-20 bg-gradient-to-tr from-cyan-500 to-purple-500 rounded-full flex items-center justify-center mx-auto mb-8 shadow-lg shadow-purple-500/30">
          <Users class="w-10 h-10 text-white" />
        </div>
        <h2 class="text-4xl md:text-5xl font-bold text-white mb-6">Colaborativo, não substitutivo.</h2>
        <p class="text-xl text-slate-300 leading-relaxed max-w-2xl mx-auto mb-8">
          Para que a tecnologia saia do centro, e o cuidado com o humano volte para ele.
        </p>
        <div class="bg-white/5 border border-white/10 p-6 rounded-2xl max-w-3xl mx-auto">
          <p class="text-lg italic text-purple-200">
            "Entendemos que o futuro da psiquiatria será colaborativo: tecnologia, médicos e pacientes caminhando juntos."
          </p>
        </div>
      </div>
    </section>

    <!-- SEÇÃO: PRICING (ASSINATURA) -->
    <section id="pricing" class="py-24 px-6 relative z-10 bg-slate-900/30 border-y border-white/5">
      <div class="max-w-6xl mx-auto">
        <div class="text-center mb-16">
          <h2 class="text-3xl font-bold text-white mb-4">Escolha o plano ideal para a sua carreira</h2>
          <p class="text-slate-400">Invista na sua prática clínica e tenha mais tempo para o que importa.</p>
        </div>

        <div class="grid md:grid-cols-3 gap-8 items-center">
          <!-- Plano Mensal - R$ 699 -->
          <div class="bg-slate-900/50 p-8 rounded-3xl border border-white/5 backdrop-blur-sm hover:border-slate-700 transition-colors">
            <h3 class="text-xl font-bold text-slate-300 mb-2">Mensal</h3>
            <div class="flex items-end gap-1 mb-6">
              <span class="text-3xl font-bold text-white">R$ 699</span>
              <span class="text-slate-500">/mês</span>
            </div>
            <ul class="space-y-4 mb-8 text-sm text-slate-400">
              <li class="flex gap-3"><Check class="w-5 h-5 text-cyan-500" /> Acesso total à IA Multimodal</li>
              <li class="flex gap-3"><Check class="w-5 h-5 text-cyan-500" /> Transcrições ilimitadas</li>
              <li class="flex gap-3"><Check class="w-5 h-5 text-cyan-500" /> Suporte por e-mail</li>
            </ul>
            <button class="w-full py-3 rounded-xl border border-white/10 text-white font-bold hover:bg-white/5 transition-colors">
              Assinar Mensal
            </button>
          </div>

          <!-- Plano Semestral - R$ 599 -->
          <div class="bg-slate-900/50 p-8 rounded-3xl border border-white/5 backdrop-blur-sm hover:border-slate-700 transition-colors order-2 md:order-2">
            <h3 class="text-xl font-bold text-slate-300 mb-2">Semestral</h3>
            <div class="flex items-end gap-1 mb-6">
              <span class="text-3xl font-bold text-white">R$ 599</span>
              <span class="text-slate-500">/mês</span>
            </div>
            <ul class="space-y-4 mb-8 text-sm text-slate-400">
              <li class="flex gap-3"><Check class="w-5 h-5 text-cyan-500" /> Acesso total à IA Multimodal</li>
              <li class="flex gap-3"><Check class="w-5 h-5 text-cyan-500" /> Transcrições ilimitadas</li>
              <li class="flex gap-3"><Check class="w-5 h-5 text-cyan-500" /> Suporte padrão</li>
            </ul>
            <button class="w-full py-3 rounded-xl border border-white/10 text-white font-bold hover:bg-white/5 transition-colors">
              Assinar Semestral
            </button>
          </div>

          <!-- Plano Anual - R$ 499 (DESTAQUE) -->
          <div class="relative bg-gradient-to-b from-slate-800 to-slate-900 p-8 rounded-3xl border border-purple-500/50 shadow-2xl shadow-purple-500/10 scale-105 z-10 order-1 md:order-3 md:-ml-4">
            <div class="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-gradient-to-r from-purple-500 to-pink-500 text-white px-4 py-1 rounded-full text-xs font-bold uppercase tracking-wide">
              Melhor Valor
            </div>
            <h3 class="text-xl font-bold text-white mb-2">Anual</h3>
            <div class="flex items-end gap-1 mb-2">
              <span class="text-4xl font-bold text-white">R$ 499</span>
              <span class="text-slate-400 text-sm">/mês</span>
            </div>
            <p class="text-xs text-purple-300 mb-6">Cobrado anualmente (Economize R$ 2.400/ano)</p>
            
            <ul class="space-y-4 mb-8 text-sm text-slate-300">
              <li class="flex gap-3"><Star class="w-5 h-5 text-yellow-400 fill-yellow-400" /> <strong>7 Dias Grátis</strong> (Sem compromisso)</li>
              <li class="flex gap-3"><Check class="w-5 h-5 text-purple-400" /> Tudo do plano mensal</li>
              <li class="flex gap-3"><Check class="w-5 h-5 text-purple-400" /> Insights avançados de biomarcadores</li>
              <li class="flex gap-3"><Check class="w-5 h-5 text-purple-400" /> Suporte prioritário 24/7</li>
            </ul>
            <PrimaryButton @click="openAuth('register')" class="w-full">
              Testar 7 Dias Grátis
            </PrimaryButton>
          </div>

        </div>
      </div>
    </section>

    <!-- CTA FINAL -->
    <section class="py-24 px-6 text-center z-10 relative">
      <div class="max-w-4xl mx-auto bg-gradient-to-b from-slate-900 to-slate-950 p-12 rounded-3xl border border-white/10 shadow-2xl">
        <h2 class="text-3xl md:text-4xl font-bold text-white mb-6">
          Crie sua conta e tenha acesso à única inteligência clínica que <span class="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-purple-400">vê, ouve e compreende</span> o paciente psiquiátrico.
        </h2>
        <p class="text-slate-400 mb-10 text-lg">
          Utilize a plataforma por <strong>7 dias grátis</strong>. Cancele quando quiser.
        </p>
        <div class="flex justify-center">
          <PrimaryButton @click="openAuth('register')">
            Quero Acessar Agora
          </PrimaryButton>
        </div>
        <p class="mt-6 text-xs text-slate-600 flex items-center justify-center gap-1">
          <Lock class="w-3 h-3" /> Pagamento seguro e criptografado.
        </p>
      </div>
    </section>

    <footer class="py-12 text-center text-slate-600 text-sm relative z-10 border-t border-white/5">
      <p>&copy; 2025 AI (White Multimodal.</p>
    </footer>

    <!-- MODALS -->
    <AboutModal :is-open="aboutOpen" @close="aboutOpen = false" />
    <PhilosophyModal :is-open="philosophyOpen" @close="philosophyOpen = false" />
    <TechnologyModal :is-open="techOpen" @close="techOpen = false" />
    <ResultModal :is-open="resultOpen" @close="resultOpen = false" />
    <VideoModal :is-open="isVideoOpen" @close="isVideoOpen = false" />
    <AuthModal :is-open="authOpen" :default-mode="authMode" @close="authOpen = false" @login-success="handleLoginSuccess" />
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { 
  Brain, 
  PlayCircle, 
  Video,
  Waves,
  FileText,
  Users,
  ChevronRight,
  Sparkles,
  Check,
  Star,
  Lock
} from 'lucide-vue-next'

// Import components
import LiquidBackground from '~/components/ui/LiquidBackground.vue'
import PrimaryButton from '~/components/ui/PrimaryButton.vue'
import AboutModal from '~/components/modals/AboutModal.vue'
import PhilosophyModal from '~/components/modals/PhilosophyModal.vue'
import TechnologyModal from '~/components/modals/TechnologyModal.vue'
import ResultModal from '~/components/modals/ResultModal.vue'
import VideoModal from '~/components/modals/VideoModal.vue'
import AuthModal from '~/components/modals/AuthModal.vue'

const isVideoOpen = ref(false)
const aboutOpen = ref(false)
const philosophyOpen = ref(false)
const techOpen = ref(false)
const resultOpen = ref(false)
const authOpen = ref(false)
const authMode = ref<'login' | 'register' | 'forgot'>('login')

const openAuth = (mode: 'login' | 'register' | 'forgot') => {
  authMode.value = mode
  authOpen.value = true
}

const handleLoginSuccess = () => {
  console.log('Login successful!')
  // Aqui você pode adicionar lógica de redirecionamento ou atualização de estado
}

// Import global styles
import '@/assets/css/main.css'
</script>
