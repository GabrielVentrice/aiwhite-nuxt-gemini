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

export interface AnamneseResponse {
  sessao: {
    data_hora: string;
    resumo_tecnico: string;
  };
  anamnese_estruturada: {
    queixa_principal: string;
    hda: string;
    historico_psiquiatrico: string;
    antecedentes_clinicos: string;
    habitos_vida: string;
    texto_completo_formatado: string;
  };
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

export type AppStatus = 'IDLE' | 'RECORDING' | 'PROCESSING' | 'COMPLETED' | 'ERROR';