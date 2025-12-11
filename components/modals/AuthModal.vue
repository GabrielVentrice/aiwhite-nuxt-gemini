<template>
  <div v-if="isOpen" class="fixed inset-0 z-[60] flex items-center justify-center p-4">
    <div class="absolute inset-0 bg-black/80 backdrop-blur-sm" @click="$emit('close')" />
    <div class="relative bg-slate-900 border border-slate-700 w-full max-w-md p-8 rounded-2xl shadow-2xl animate-fade-in-up overflow-y-auto max-h-[90vh]">
      <h2 class="text-2xl font-bold text-white mb-2 text-center">
        <span v-if="currentMode === 'login'">Acessar Plataforma</span>
        <span v-else-if="currentMode === 'register'">Criar sua Conta</span>
        <span v-else>Recuperar Senha</span>
      </h2>
      
      <p class="text-slate-400 text-center mb-6 text-sm">
        <span v-if="currentMode === 'login'">Bem-vindo de volta, doutor.</span>
        <span v-else-if="currentMode === 'register'">Junte-se à revolução da inteligência clínica.</span>
        <span v-else>Digite seu e-mail para redefinir o acesso.</span>
      </p>

      <!-- Test Credentials Hint -->
      <div v-if="currentMode === 'login'" class="bg-cyan-500/10 border border-cyan-500/30 rounded-lg p-3 mb-4">
        <p class="text-xs text-cyan-300 font-semibold mb-1">🧪 Credenciais de Teste:</p>
        <p class="text-xs text-cyan-200/80 font-mono">E-mail: admin@test.com</p>
        <p class="text-xs text-cyan-200/80 font-mono">Senha: admin123</p>
      </div>

      <div v-if="error" class="bg-red-500/10 border border-red-500/50 text-red-200 p-3 rounded-lg mb-4 text-sm text-center">
        {{ error }}
      </div>

      <div v-if="successMsg" class="bg-green-500/10 border border-green-500/50 text-green-200 p-3 rounded-lg mb-4 text-sm text-center">
        {{ successMsg }}
      </div>

      <form v-if="!(currentMode === 'forgot' && successMsg)" @submit.prevent="handleAuth" class="space-y-4">
        
        <!-- Nome Completo (Apenas Registro) -->
        <div v-if="currentMode === 'register'">
          <label class="block text-xs font-bold text-slate-400 uppercase mb-1">Nome Completo</label>
          <input 
            v-model="name"
            type="text" 
            class="w-full bg-slate-950 border border-slate-700 rounded-lg px-4 py-3 text-white focus:border-purple-500 focus:outline-none transition-colors"
            placeholder="Dr. Nome Sobrenome"
            required
          />
        </div>
        
        <!-- CRM e RQE (Apenas Registro) -->
        <div v-if="currentMode === 'register'" class="grid grid-cols-2 gap-4">
          <div>
            <label class="block text-xs font-bold text-slate-400 uppercase mb-1">CRM / UF</label>
            <input 
              v-model="crm"
              type="text" 
              class="w-full bg-slate-950 border border-slate-700 rounded-lg px-4 py-3 text-white focus:border-purple-500 focus:outline-none transition-colors"
              placeholder="12345/SP"
              required
            />
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-400 uppercase mb-1">RQE (Opcional)</label>
            <input 
              v-model="rqe"
              type="text" 
              class="w-full bg-slate-950 border border-slate-700 rounded-lg px-4 py-3 text-white focus:border-purple-500 focus:outline-none transition-colors"
              placeholder="Ex: 54321"
            />
          </div>
        </div>

        <!-- Especialidade (Apenas Registro) -->
        <div v-if="currentMode === 'register'">
          <label class="block text-xs font-bold text-slate-400 uppercase mb-1">Especialidade</label>
          <div class="relative">
            <select 
              v-model="specialty"
              class="w-full bg-slate-950 border border-slate-700 rounded-lg px-4 py-3 text-white focus:border-purple-500 focus:outline-none transition-colors appearance-none cursor-pointer"
              required
            >
              <option value="" disabled>Selecione sua área</option>
              <option value="Psiquiatria">Psiquiatria</option>
              <option value="Residente de Psiquiatria">Residente de Psiquiatria</option>
              <option value="Médico de Família e Comunidade">Médico de Família e Comunidade</option>
              <option value="Clínico Geral">Clínico Geral</option>
              <option value="Neurologia">Neurologia</option>
              <option value="Geriatria">Geriatria</option>
              <option value="Outras Especialidades">Outras Especialidades</option>
            </select>
            <ChevronRight class="w-4 h-4 text-slate-500 absolute right-3 top-1/2 transform -translate-y-1/2 rotate-90 pointer-events-none" />
          </div>
        </div>
        
        <!-- E-mail -->
        <div>
          <label class="block text-xs font-bold text-slate-400 uppercase mb-1">E-mail Profissional</label>
          <div class="relative">
            <input 
              v-model="email"
              type="email" 
              class="w-full bg-slate-950 border border-slate-700 rounded-lg px-4 py-3 pl-10 text-white focus:border-purple-500 focus:outline-none transition-colors"
              placeholder="seu@email.com"
              required
            />
            <Mail class="w-4 h-4 text-slate-500 absolute left-3 top-1/2 transform -translate-y-1/2" />
          </div>
        </div>

        <!-- Senha (Login e Registro) -->
        <div v-if="currentMode !== 'forgot'">
          <label class="block text-xs font-bold text-slate-400 uppercase mb-1">Senha</label>
          <div class="relative">
            <input 
              v-model="password"
              type="password" 
              class="w-full bg-slate-950 border border-slate-700 rounded-lg px-4 py-3 pl-10 text-white focus:border-purple-500 focus:outline-none transition-colors"
              placeholder="••••••••"
              required
            />
            <Lock class="w-4 h-4 text-slate-500 absolute left-3 top-1/2 transform -translate-y-1/2" />
          </div>
          <div v-if="currentMode === 'login'" class="text-right mt-2">
            <button type="button" @click="currentMode = 'forgot'" class="text-xs text-purple-400 hover:text-purple-300">
              Esqueci minha senha
            </button>
          </div>
        </div>

        <!-- Checkbox LGPD (Apenas Cadastro) -->
        <div v-if="currentMode === 'register'" class="flex items-start gap-2 pt-2">
          <input type="checkbox" required class="mt-1" />
          <span class="text-xs text-slate-500">
            Concordo com os Termos de Uso e Política de Privacidade, autorizando o processamento de dados para fins de inteligência clínica.
          </span>
        </div>

        <button 
          type="submit" 
          :disabled="loading"
          class="w-full bg-gradient-to-r from-cyan-500 to-purple-500 text-white font-bold py-3 rounded-lg hover:shadow-lg hover:shadow-purple-500/25 transition-all disabled:opacity-50 disabled:cursor-wait flex items-center justify-center gap-2"
        >
          <div v-if="loading" class="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
          <span v-if="currentMode === 'login'">Entrar</span>
          <span v-else-if="currentMode === 'register'">Criar Conta Gratuita</span>
          <span v-else>Enviar Link de Recuperação</span>
        </button>
      </form>

      <div class="mt-6 text-center text-sm text-slate-500 border-t border-slate-800 pt-4">
        <template v-if="currentMode === 'login'">
          Ainda não tem conta?
          <button @click="currentMode = 'register'" class="text-cyan-400 hover:text-cyan-300 font-medium">
            Cadastre-se
          </button>
        </template>
        <template v-else>
          Já possui conta?
          <button @click="currentMode = 'login'" class="text-cyan-400 hover:text-cyan-300 font-medium">
            Fazer Login
          </button>
        </template>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { Mail, Lock, ChevronRight } from 'lucide-vue-next'
import { useAuthStore } from '~/stores/auth'
import { useRouter } from 'vue-router'

const props = defineProps<{
  isOpen: boolean
  defaultMode?: 'login' | 'register' | 'forgot'
}>()

const emit = defineEmits<{
  close: []
  loginSuccess: []
}>()

const authStore = useAuthStore()
const router = useRouter()

const currentMode = ref(props.defaultMode || 'login')
const email = ref('')
const password = ref('')
const name = ref('')
const crm = ref('')
const rqe = ref('')
const specialty = ref('')
const error = ref('')
const successMsg = ref('')
const loading = ref(false)

// Reset mode when modal opens/closes or defaultMode changes
watch(() => [props.defaultMode, props.isOpen], () => {
  currentMode.value = props.defaultMode || 'login'
  error.value = ''
  successMsg.value = ''
})

const handleAuth = async () => {
  loading.value = true
  error.value = ''
  successMsg.value = ''

  try {
    if (currentMode.value === 'forgot') {
      // Simulação de recuperação de senha
      await new Promise(resolve => setTimeout(resolve, 800))
      successMsg.value = 'Link de recuperação enviado para o seu e-mail.'
      loading.value = false
      return
    }

    if (currentMode.value === 'register') {
      if (password.value.length < 6) {
        throw new Error('A senha deve ter pelo menos 6 caracteres.')
      }
      if (!crm.value || !specialty.value) {
        throw new Error('Preencha todos os campos obrigatórios.')
      }
      // Aqui você implementaria a lógica real de registro
      // Por enquanto, aceita qualquer registro
      await new Promise(resolve => setTimeout(resolve, 800))
      emit('loginSuccess')
      emit('close')
      return
    }

    // LOGIN HARDCODED PARA TESTES
    if (currentMode.value === 'login') {
      await new Promise(resolve => setTimeout(resolve, 800))
      
      const success = authStore.login(email.value, password.value)
      
      if (success) {
        // Login bem-sucedido
        emit('loginSuccess')
        emit('close')
        router.push('/dashboard')
        return
      } else {
        throw new Error('E-mail ou senha incorretos. Use: admin@test.com / admin123')
      }
    }

  } catch (err: any) {
    console.error(err)
    error.value = err.message || 'Ocorreu um erro. Verifique seus dados.'
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
@keyframes fade-in-up {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.animate-fade-in-up {
  animation: fade-in-up 0.3s ease-out;
}
</style>
