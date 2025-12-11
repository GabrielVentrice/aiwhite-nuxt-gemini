<template>
  <div class="bg-slate-50 text-slate-900 w-full rounded-2xl overflow-hidden h-full flex flex-col relative">
    
    <!-- BACKGROUND ELEMENTS -->
    <div v-if="status === 'RECORDING'" class="absolute inset-0 pointer-events-none z-0 flex items-center justify-center overflow-hidden">
       <div class="w-[500px] h-[500px] bg-red-100/50 rounded-full animate-ping opacity-20"></div>
       <div class="absolute w-[700px] h-[700px] bg-purple-100/30 rounded-full animate-pulse delay-75"></div>
    </div>

    <!-- RESULT VIEW -->
    <ReportViewer 
      v-if="reportData && status === 'COMPLETED'"
      :data="reportData"
      :mode="mode"
      @new-consultation="handleNewConsultation"
    />

    <!-- CAPTURE INTERFACE -->
    <div v-else class="flex-1 flex flex-col items-center justify-center p-6 z-10 animate-fade-in">
       
       <!-- HEADER -->
       <h1 class="text-4xl md:text-5xl font-bold text-slate-800 mb-8 text-center tracking-tight">
         Seja bem-vindo à AI <span class="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-violet-500">(White Multimodal</span>
       </h1>
       
       <!-- MODE SELECTOR -->
       <div class="flex bg-slate-200/50 p-1.5 rounded-full mb-12 shadow-inner">
         <button 
           @click="mode = 'TELEMEDICINE'" 
           :disabled="status !== 'IDLE'"
           class="px-6 py-2 rounded-full text-sm font-bold transition-all"
           :class="mode === 'TELEMEDICINE' ? 'bg-white shadow text-purple-600' : 'text-slate-500 hover:text-slate-700'"
         >
           Teleatendimento
         </button>
         <button 
            @click="mode = 'IN_PERSON'"
            :disabled="status !== 'IDLE'"
            class="px-6 py-2 rounded-full text-sm font-bold transition-all"
            :class="mode === 'IN_PERSON' ? 'bg-white shadow text-purple-600' : 'text-slate-500 hover:text-slate-700'"
         >
           Presencial
         </button>
       </div>

       <!-- MAIN CIRCLE BUTTON -->
       <div class="relative mb-12 group">
          <!-- Ripple Effect Rings when Recording -->
          <template v-if="status === 'RECORDING'">
            <div class="absolute inset-0 rounded-full border-4 border-red-500/30 animate-ping" style="animation-duration: 2s"></div>
            <div class="absolute inset-0 rounded-full border-2 border-red-500/20 animate-ping" style="animation-duration: 3s; animation-delay: 0.5s"></div>
          </template>
          
          <button 
            @click="handleMainButton"
            :disabled="status === 'PROCESSING' || status === 'ERROR'"
            :class="getButtonClasses()"
            class="w-64 h-64 rounded-full flex flex-col items-center justify-center transition-all duration-500 shadow-2xl relative z-10"
          >
             <!-- IDLE STATE -->
             <template v-if="status === 'IDLE'">
               <Mic :size="48" class="text-white mb-2" />
               <span class="text-white text-lg font-bold">Iniciar Consulta</span>
             </template>

             <!-- RECORDING STATE -->
             <template v-if="status === 'RECORDING'">
               <div class="flex gap-1 mb-3 h-8 items-end">
                  <div class="w-1.5 bg-white rounded-full animate-pulse h-4" style="animation-duration: 0.6s"></div>
                  <div class="w-1.5 bg-white rounded-full animate-pulse h-8" style="animation-duration: 0.8s"></div>
                  <div class="w-1.5 bg-white rounded-full animate-pulse h-5" style="animation-duration: 0.5s"></div>
                  <div class="w-1.5 bg-white rounded-full animate-pulse h-7" style="animation-duration: 0.7s"></div>
               </div>
               <span class="text-white text-lg font-bold">Finalizar Consulta</span>
               <span class="text-white/80 text-sm font-mono mt-2">{{ formatTime(elapsedTime) }}</span>
             </template>

             <!-- PROCESSING STATE -->
             <template v-if="status === 'PROCESSING'">
               <div class="flex flex-col items-center">
                  <div class="w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mb-3"></div>
                  <span class="text-purple-600 font-bold animate-pulse">Processando...</span>
               </div>
             </template>

             <!-- ERROR STATE -->
             <template v-if="status === 'ERROR'">
               <div class="flex flex-col items-center px-4 text-center">
                  <AlertTriangle class="text-red-500 mb-2" :size="32" />
                  <span class="text-red-600 text-sm font-bold">{{ error }}</span>
                  <span class="text-red-500 text-xs mt-2 underline cursor-pointer" @click.stop="handleReset">Tentar Novamente</span>
               </div>
             </template>
          </button>
       </div>

       <!-- PATIENT NOTES AREA -->
       <div class="w-full max-w-md">
         <div class="relative">
            <textarea 
              v-model="patientNotes"
              :disabled="status !== 'IDLE'"
              placeholder="Informações adicionais do paciente (Opcional)..." 
              class="w-full bg-white/50 border border-slate-200 rounded-xl px-4 py-3 text-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:bg-white transition-all resize-none h-24 shadow-sm placeholder:text-slate-400"
            />
            <div class="absolute bottom-3 right-3 text-slate-300 pointer-events-none">
               <PenTool :size="14" />
            </div>
         </div>
       </div>

       <!-- HIDDEN VIDEO PREVIEW (REQUIRED FOR CAPTURE) -->
       <video ref="videoPreviewRef" autoplay muted class="hidden" />

    </div>

    <!-- COPILOT CHAT -->
    <CopilotChat 
      :report-data="reportData"
      :patient-notes="patientNotes"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { Mic, AlertTriangle, PenTool } from 'lucide-vue-next'
import { useMediaRecorder } from '~/composables/useMediaRecorder'
import { generateMedicalReport } from '~/services/geminiService'
import ReportViewer from '~/components/medical/ReportViewer.vue'
import CopilotChat from '~/components/medical/CopilotChat.vue'

const mode = ref<ConsultationMode>('TELEMEDICINE')
const status = ref<AppStatus>('IDLE')
const reportData = ref<AnamneseResponse | null>(null)
const error = ref<string | null>(null)
const elapsedTime = ref(0)
const patientNotes = ref('')
const videoPreviewRef = ref<HTMLVideoElement | null>(null)

let timerInterval: number | null = null

const { analyser, startRecording, stopRecording, setVideoPreviewElement } = useMediaRecorder()

onMounted(() => {
  if (videoPreviewRef.value) {
    setVideoPreviewElement(videoPreviewRef.value)
  }
})

const formatTime = (seconds: number) => {
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
}

const startTimer = () => {
  elapsedTime.value = 0
  timerInterval = window.setInterval(() => {
    elapsedTime.value++
  }, 1000)
}

const stopTimer = () => {
  if (timerInterval) {
    clearInterval(timerInterval)
    timerInterval = null
  }
}

const handleMainButton = async () => {
  if (status.value === 'IDLE') {
    await handleStartCapture()
  } else if (status.value === 'RECORDING') {
    await handleStopCapture()
  }
}

const handleStartCapture = async () => {
  error.value = null
  reportData.value = null
  
  try {
    await startRecording(mode.value)
    status.value = 'RECORDING'
    startTimer()
  } catch (err: any) {
    console.error('Start capture error:', err)
    error.value = err.message || 'Falha ao iniciar captura.'
    status.value = 'ERROR'
  }
}

const handleStopCapture = async () => {
  stopTimer()
  status.value = 'PROCESSING'
  
  try {
    const base64Video = await stopRecording()
    const result = await generateMedicalReport(base64Video)
    reportData.value = result
    status.value = 'COMPLETED'
  } catch (err: any) {
    console.error('Processing error:', err)
    error.value = 'Erro ao processar com a IA. O vídeo pode estar muito longo ou a conexão instável.'
    status.value = 'ERROR'
  }
}

const handleReset = () => {
  status.value = 'IDLE'
  error.value = null
}

const handleNewConsultation = () => {
  status.value = 'IDLE'
  reportData.value = null
  error.value = null
  elapsedTime.value = 0
}

const getButtonClasses = () => {
  const classes = []
  
  if (status.value === 'IDLE') {
    classes.push('bg-gradient-to-br from-cyan-500 to-purple-600 hover:scale-105 hover:shadow-purple-500/40')
  } else if (status.value === 'RECORDING') {
    classes.push('bg-gradient-to-br from-red-500 to-red-600 scale-110 shadow-red-500/50')
  } else if (status.value === 'PROCESSING') {
    classes.push('bg-slate-100 border-4 border-purple-500/20 cursor-wait')
  } else if (status.value === 'ERROR') {
    classes.push('bg-red-100 border-4 border-red-500')
  }
  
  return classes.join(' ')
}
</script>

<style scoped>
@keyframes fade-in {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

.animate-fade-in {
  animation: fade-in 0.5s ease-out;
}
</style>
