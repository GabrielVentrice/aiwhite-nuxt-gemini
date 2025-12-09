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
  tom_emocional: string; // Ex: Ansioso, Deprimido, Hostil, Eufórico
  ritmo_velocidade: string; // Ex: Taquilálico (Rápido), Bradilálico (Lento), Normal
  prosodia_entonacao: string; // Ex: Monotônica, Disprosodia, Musicalidade preservada
  fluencia_articulacao: string; // Ex: Gagueira, Disartria, Fluente
  latencia_resposta: string; // Ex: Aumentada (Delay), Normal, Pressão para falar
  observacao_clinica: string; // Síntese da análise vocal
}

export interface SinteseMultimodal {
  concordancia_modalidades: 'ALTA' | 'MEDIA' | 'BAIXA'; // O quanto as modalidades concordam entre si
  incongruencias_detectadas: string[]; // Lista de conflitos (ex: Diz estar feliz mas chora)
  padrao_comportamental_global: string; // Ex: Depressivo-Inibido, Maníaco-Expansivo
  insight_clinico_integrado: string; // O "pulo do gato" da IA cruzando os dados
  nivel_complexidade_caso: 'BAIXO' | 'MEDIO' | 'ALTO';
}

export interface AnamneseResponse {
  sessao: {
    data_hora: string;
    resumo_tecnico: string;
  };
  // Nova seção de Engenharia de Dados Clínicos
  sintese_multimodal: SinteseMultimodal;
  
  anamnese_estruturada: {
    queixa_principal: string;
    hda: string;
    historico_psiquiatrico: string;
    antecedentes_clinicos: string;
    habitos_vida: string;
    texto_completo_formatado: string;
  };
  analise_psicoacustica: AnalisePsicoacustica;
  eem_multimodal_estruturado: {
    aparencia: string;
    atitude: string;
    fala_prosodia: string; 
    humor_afeto: string;
    pensamento: string;
    sensopercepcao: string;
    cognicao_insight: string;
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

export type AppStatus = 'IDLE' | 'RECORDING' | 'PROCESSING' | 'COMPLETED' | 'ERROR';