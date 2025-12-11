<template>
  <div class="flex-1 overflow-y-auto p-8 animate-in fade-in slide-in-from-bottom-4 duration-700 z-10">
     
     <!-- HEADER DO RESULTADO -->
     <div class="flex justify-between items-center mb-6">
        <button @click="$emit('new-consultation')" class="text-slate-500 hover:text-slate-800 flex items-center gap-2">
           <ArrowRight class="rotate-180" :size="20" /> Nova Consulta
        </button>
        <div class="flex gap-2">
           <button @click="copyToClipboard" class="bg-medical-600 text-white px-4 py-2 rounded-lg font-bold flex items-center gap-2 hover:bg-medical-700">
              <FileText :size="18" /> Copiar Prontuário
           </button>
        </div>
     </div>

     <!-- 1. SÍNTESE MULTIMODAL -->
     <ExpandableSection
       title="Síntese Multimodal (Engenharia de Dados)"
       icon="cpu"
       color="purple"
       :is-expanded="expandedSections.sintese"
       @toggle="toggleSection('sintese')"
     >
       <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
         <div class="bg-purple-50 p-3 rounded-lg">
           <p class="text-xs text-purple-600 font-bold uppercase">Concordância Modal</p>
           <p class="text-sm font-semibold text-slate-800">{{ data.sintese_multimodal.concordancia_modalidades }}</p>
         </div>
         <div class="bg-purple-50 p-3 rounded-lg">
           <p class="text-xs text-purple-600 font-bold uppercase">Padrão Comportamental</p>
           <p class="text-sm font-semibold text-slate-800 truncate" :title="data.sintese_multimodal.padrao_comportamental_global">
             {{ data.sintese_multimodal.padrao_comportamental_global }}
           </p>
         </div>
         <div class="bg-purple-50 p-3 rounded-lg">
           <p class="text-xs text-purple-600 font-bold uppercase">Complexidade</p>
           <p class="text-sm font-semibold text-slate-800">{{ data.sintese_multimodal.nivel_complexidade_caso }}</p>
         </div>
       </div>
     </ExpandableSection>

     <!-- 2. INSIGHT CLÍNICO -->
     <ExpandableSection
       title="Insight Clínico Integrado"
       icon="lightbulb"
       color="indigo"
       :is-expanded="expandedSections.insight"
       @toggle="toggleSection('insight')"
     >
       <div class="p-6 bg-gradient-to-r from-indigo-900 to-slate-900 text-white rounded-lg">
          <p class="text-lg leading-relaxed italic">"{{ data.sintese_multimodal.insight_clinico_integrado }}"</p>
       </div>
     </ExpandableSection>

     <!-- 3. BIOMETRIA VOCAL -->
     <ExpandableSection
       title="Biometria Vocal Psíquica"
       icon="waves"
       color="sky"
       :is-expanded="expandedSections.biometria"
       @toggle="toggleSection('biometria')"
     >
       <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          <div v-for="(value, key) in data.analise_psicoacustica" :key="key" class="p-2 border border-sky-100 rounded bg-sky-50/50">
             <span class="text-xs font-bold text-sky-700 uppercase block mb-1">{{ formatKey(key) }}</span>
             <span class="text-sm text-slate-700">{{ value }}</span>
          </div>
       </div>
     </ExpandableSection>

     <!-- 4. SINAIS DE ALERTA -->
     <ExpandableSection
       title="Sinais de Alerta Multimodais"
       icon="alert"
       color="red"
       :is-expanded="expandedSections.alertas"
       @toggle="toggleSection('alertas')"
     >
       <div class="space-y-2">
          <template v-if="data.sinais_alerta_multimodais.length > 0">
            <div v-for="(sinal, idx) in data.sinais_alerta_multimodais" :key="idx" class="flex items-start gap-2 p-2 bg-red-50 rounded text-red-800">
               <AlertTriangle :size="16" class="mt-1 shrink-0" />
               <div>
                 <span class="font-bold text-sm block">{{ sinal.tipo }} ({{ sinal.nivel }})</span>
                 <span class="text-sm">{{ sinal.descricao }}</span>
               </div>
            </div>
          </template>
          <p v-else class="text-sm text-slate-500 p-2">Nenhum alerta crítico detectado.</p>
       </div>
     </ExpandableSection>

     <!-- 5. HIPÓTESES DIAGNÓSTICAS -->
     <ExpandableSection
       title="Hipóteses Diagnósticas Sugeridas"
       icon="stethoscope"
       color="emerald"
       :is-expanded="expandedSections.diagnosticos"
       @toggle="toggleSection('diagnosticos')"
     >
       <div class="space-y-3">
          <div v-for="(diag, idx) in data.diagnosticos_sugeridos" :key="idx" class="p-3 border border-emerald-100 rounded-lg bg-emerald-50/50">
             <div class="flex justify-between items-start mb-1">
                <h5 class="font-bold text-emerald-900">{{ diag.hipotese }}</h5>
                <span class="bg-emerald-200 text-emerald-800 text-xs px-2 py-1 rounded font-mono">{{ diag.cid10_sugerido }}</span>
             </div>
             <p class="text-sm text-emerald-800">{{ diag.base_evidencia }}</p>
          </div>
       </div>
     </ExpandableSection>

     <!-- PRONTUÁRIO INTEGRADO -->
     <div class="bg-white p-8 rounded-xl shadow-lg border border-slate-200 mt-6">
       <div class="flex items-center gap-4 border-b-2 border-slate-100 pb-6 mb-8">
         <div class="p-3 bg-medical-50 text-medical-600 rounded-xl">
           <Clipboard :size="32" />
         </div>
         <div>
           <h3 class="text-2xl font-bold text-slate-900">Prontuário Médico Integrado</h3>
           <div class="flex gap-4 text-sm text-slate-500 mt-1">
             <span class="flex items-center gap-1"><Clock :size="14"/> {{ data.sessao.data_hora }}</span>
           </div>
         </div>
       </div>

       <!-- MEDICAL RECORD CONTENT -->
       <div class="text-slate-800 leading-relaxed font-sans text-base">
         <h2 class="text-xl font-bold uppercase mb-6 text-slate-900 border-b border-slate-200 pb-2">
           {{ mode === 'TELEMEDICINE' ? 'Teleconsulta psiquiátrica' : 'Consulta Psiquiátrica Presencial' }}
         </h2>

         <MedicalRecordSection label="Queixa principal (QP)" :content="data.anamnese_estruturada.queixa_principal" />
         <MedicalRecordSection label="Histórico psiquiátrico prévio" :content="data.anamnese_estruturada.historico_psiquiatrico_previo" />
         <MedicalRecordSection label="Antecedentes pessoais e clínicos" :content="data.anamnese_estruturada.antecedentes_pessoais_clinicos" />
         <MedicalRecordSection label="Antecedentes familiares" :content="data.anamnese_estruturada.antecedentes_familiares" />
         <MedicalRecordSection label="Aspectos psicossociais" :content="data.anamnese_estruturada.aspectos_psicossociais" />
         <MedicalRecordSection label="História da Doença Atual (HDA)" :content="data.anamnese_estruturada.hda" />

         <!-- EEM -->
         <div class="mt-6 mb-4 text-justify leading-relaxed">
           <span class="font-bold text-slate-900">Exame do estado mental (EEM): </span>
           
           <span class="font-bold text-slate-900">Aparência</span> {{ data.eem_multimodal_estruturado.aparencia }}.{' '}
           <span class="font-bold text-slate-900">Atitude</span> {{ data.eem_multimodal_estruturado.atitude }}.{' '}
           <span class="font-bold text-slate-900">Consciência</span> {{ data.eem_multimodal_estruturado.consciencia }}.{' '}
           <span class="font-bold text-slate-900">Orientação</span> {{ data.eem_multimodal_estruturado.orientacao }}.{' '}
           <span class="font-bold text-slate-900">Atenção e memória</span> {{ data.eem_multimodal_estruturado.atencao_memoria }}.{' '}
           <span class="font-bold text-slate-900">Linguagem</span> {{ data.eem_multimodal_estruturado.linguagem }}.{' '}
           <span class="font-bold text-slate-900">Humor e afeto</span> {{ data.eem_multimodal_estruturado.humor_afeto }}.{' '}
           <span class="font-bold text-slate-900">Pensamento</span> {{ data.eem_multimodal_estruturado.pensamento }}.{' '}
           <span class="font-bold text-slate-900">Sensopercepção</span> {{ data.eem_multimodal_estruturado.sensopercepcao }}.{' '}
           <span class="font-bold text-slate-900">Juízo crítico e insight</span> {{ data.eem_multimodal_estruturado.juizo_insight }}.{' '}
           <span class="font-bold text-slate-900">Cognitivo global</span> {{ data.eem_multimodal_estruturado.cognitivo_global }}.
         </div>

         <!-- HD -->
         <div class="mt-6 mb-12">
            <span class="font-bold text-slate-900">HD: </span>
            <span class="text-slate-800">
              {{ data.diagnosticos_sugeridos.map(d => `${d.hipotese} (${d.cid10_sugerido})`).join(", ") || "Não informado." }}
            </span>
         </div>

         <MedicalRecordSection label="Conduta" :content="data.anamnese_estruturada.conduta_terapeutica" />

       </div>
     </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { ArrowRight, FileText, Clipboard, Clock, AlertTriangle } from 'lucide-vue-next'
import ExpandableSection from '~/components/medical/ExpandableSection.vue'
import MedicalRecordSection from '~/components/medical/MedicalRecordSection.vue'

const props = defineProps<{
  data: AnamneseResponse
  mode: ConsultationMode
}>()

defineEmits<{
  'new-consultation': []
}>()

const expandedSections = ref({
  sintese: false,
  insight: false,
  biometria: false,
  alertas: false,
  diagnosticos: false
})

const toggleSection = (section: string) => {
  expandedSections.value[section as keyof typeof expandedSections.value] = 
    !expandedSections.value[section as keyof typeof expandedSections.value]
}

const formatKey = (key: string) => {
  return key.replace(/_/g, " ")
}

const getFullMedicalRecordText = () => {
  const a = props.data.anamnese_estruturada
  const eem = props.data.eem_multimodal_estruturado
  const diags = props.data.diagnosticos_sugeridos.map(d => `${d.hipotese} (${d.cid10_sugerido})`).join(", ")

  const eemText = `Exame do estado mental (EEM): Aparência ${eem.aparencia}. Atitude ${eem.atitude}. Consciência ${eem.consciencia}. Orientação ${eem.orientacao}. Atenção e memória ${eem.atencao_memoria}. Linguagem ${eem.linguagem}. Humor e afeto ${eem.humor_afeto}. Pensamento ${eem.pensamento}. Sensopercepção ${eem.sensopercepcao}. Juízo crítico e insight ${eem.juizo_insight}. Cognitivo global ${eem.cognitivo_global}.`

  return `${props.mode === 'TELEMEDICINE' ? 'Teleconsulta psiquiátrica' : 'Consulta Psiquiátrica Presencial'}

Queixa principal (QP): ${a.queixa_principal}
Histórico psiquiátrico prévio: ${a.historico_psiquiatrico_previo}
Antecedentes pessoais e clínicos: ${a.antecedentes_pessoais_clinicos}
Antecedentes familiares: ${a.antecedentes_familiares}
Aspectos psicossociais: ${a.aspectos_psicossociais}
História da Doença Atual (HDA): ${a.hda}

${eemText}

HD: ${diags}

Conduta: ${a.conduta_terapeutica}`
}

const copyToClipboard = () => {
  const text = getFullMedicalRecordText()
  navigator.clipboard.writeText(text)
  alert("Copiado para a área de transferência!")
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

@keyframes slide-in-from-bottom {
  from {
    transform: translateY(20px);
  }
  to {
    transform: translateY(0);
  }
}

.animate-in {
  animation: fade-in 0.7s ease-out, slide-in-from-bottom 0.7s ease-out;
}
</style>
