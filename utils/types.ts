
export interface Diagnostico {
  hipotese: string;
  cid10_sugerido: string;
  base_evidencia: string;
  status: string;
}

export interface SinalAlerta {
  nivel: 'BAIXO' | 'MEDIO' | 'ALTO';
  tipo: 'RISCO_SUICIDIO' | 'AGITACAO' | 'INTOXICACAO' | 'OUTRO';
  descricao: string;
  origem: 'AUDIO' | 'VIDEO' | 'TEXTO' | 'MISTO';
}

export interface DocumentoGerado {
  id_doc: string;
  tipo: 'receita_simples' | 'receita_controle_especial' | 'atestado' | 'encaminhamento' | 'pedido_exame';
  titulo: string;
  conteudo_rascunho: string;
}

export interface AnalisePsicoacustica {
  tom_emocional: string; 
  ritmo_velocidade: string; 
  prosodia_entonacao: string; 
  fluencia_articulacao: string; 
  latencia_resposta: string; 
  observacao_clinica: string; 
}

export interface SinteseMultimodal {
  concordancia_modalidades: 'ALTA' | 'MEDIA' | 'BAIXA';
  incongruencias_detectadas: string[];
  padrao_comportamental_global: string;
  insight_clinico_integrado: string;
  nivel_complexidade_caso: 'BAIXO' | 'MEDIO' | 'ALTO';
}

export interface AnamneseResponse {
  sessao: {
    data_hora: string;
    resumo_tecnico: string;
  };
  
  sintese_multimodal: SinteseMultimodal;
  
  anamnese_estruturada: {
    queixa_principal: string; // QP
    historico_psiquiatrico_previo: string; // Novo
    antecedentes_pessoais_clinicos: string; // Renomeado de antecedentes_clinicos
    antecedentes_familiares: string; // Novo
    aspectos_psicossociais: string; // Novo
    hda: string; // HDA
    // Campos antigos removidos ou incorporados acima
    habitos_vida: string; // Mantido como fallback, mas idealmente dentro de Pessoais/Psicossociais
    conduta_terapeutica: string; // Novo campo explícito para Conduta
  };

  analise_psicoacustica: AnalisePsicoacustica;
  
  eem_multimodal_estruturado: {
    aparencia: string;
    atitude: string;
    consciencia: string; // Novo
    orientacao: string; // Novo
    atencao_memoria: string; // Novo
    linguagem: string; // Antigo fala_prosodia expandido
    humor_afeto: string;
    pensamento: string;
    sensopercepcao: string;
    juizo_insight: string; // Novo
    cognitivo_global: string; // Novo
    observacoes_multimodais: string;
  };
  
  diagnosticos_sugeridos: Diagnostico[];
  sinais_alerta_multimodais: SinalAlerta[];
  documentos_gerados: DocumentoGerado[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: Date;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  crm: string;
  rqe: string; // Registro de Qualificação de Especialista
  specialty: string;
  subscriptionStatus: 'trial' | 'active' | 'inactive';
  createdAt: Date;
}

export type AppStatus = 'IDLE' | 'RECORDING' | 'PROCESSING' | 'COMPLETED' | 'ERROR';