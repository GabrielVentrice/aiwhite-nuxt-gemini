// Global type declarations for Nuxt 3
// These types are automatically available throughout the application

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
        queixa_principal: string;
        historico_psiquiatrico_previo: string;
        antecedentes_pessoais_clinicos: string;
        antecedentes_familiares: string;
        aspectos_psicossociais: string;
        hda: string;
        habitos_vida: string;
        conduta_terapeutica: string;
    };

    analise_psicoacustica: AnalisePsicoacustica;

    eem_multimodal_estruturado: {
        aparencia: string;
        atitude: string;
        consciencia: string;
        orientacao: string;
        atencao_memoria: string;
        linguagem: string;
        humor_afeto: string;
        pensamento: string;
        sensopercepcao: string;
        juizo_insight: string;
        cognitivo_global: string;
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
    rqe: string;
    specialty: string;
    subscriptionStatus: 'trial' | 'active' | 'inactive';
    createdAt: Date;
}

export type AppStatus = 'IDLE' | 'RECORDING' | 'PROCESSING' | 'COMPLETED' | 'ERROR';

export type ConsultationMode = 'TELEMEDICINE' | 'IN_PERSON';
