import { GoogleGenAI, Schema, Type, Chat } from "@google/genai";
import { AnamneseResponse } from "../types";

// Note: In a real production build, this key should be handled via a secure backend proxy.
// For this "Serverless/OTT" demo, we use the env variable directly.
const apiKey = process.env.API_KEY || '';

const ai = new GoogleGenAI({ apiKey });

const anamneseSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    sessao: {
      type: Type.OBJECT,
      properties: {
        data_hora: { type: Type.STRING },
        resumo_tecnico: { type: Type.STRING },
      },
      required: ["data_hora", "resumo_tecnico"],
    },
    // Novo Schema para Síntese Multimodal (Cruzamento)
    sintese_multimodal: {
      type: Type.OBJECT,
      properties: {
        concordancia_modalidades: { type: Type.STRING, enum: ["ALTA", "MEDIA", "BAIXA"] },
        incongruencias_detectadas: { 
          type: Type.ARRAY, 
          items: { type: Type.STRING },
          description: "Lista de contradições entre o que é falado (texto) e o que é visto/ouvido (vídeo/áudio)"
        },
        padrao_comportamental_global: { type: Type.STRING, description: "Classificação fenomênica global" },
        insight_clinico_integrado: { type: Type.STRING, description: "Conclusão sofisticada cruzando todas as fontes de dados" },
        nivel_complexidade_caso: { type: Type.STRING, enum: ["BAIXO", "MEDIO", "ALTO"] },
      },
      required: ["concordancia_modalidades", "insight_clinico_integrado", "padrao_comportamental_global", "nivel_complexidade_caso"],
    },
    anamnese_estruturada: {
      type: Type.OBJECT,
      properties: {
        queixa_principal: { type: Type.STRING },
        hda: { type: Type.STRING },
        historico_psiquiatrico: { type: Type.STRING },
        antecedentes_clinicos: { type: Type.STRING },
        habitos_vida: { type: Type.STRING },
        texto_completo_formatado: { type: Type.STRING },
      },
      required: ["queixa_principal", "hda", "texto_completo_formatado"],
    },
    analise_psicoacustica: {
      type: Type.OBJECT,
      properties: {
        tom_emocional: { type: Type.STRING, description: "Ex: Ansioso, Triste, Irritado, Plano" },
        ritmo_velocidade: { type: Type.STRING, description: "Ex: Taquilalia, Bradilalia, Eucomunicativo" },
        prosodia_entonacao: { type: Type.STRING, description: "Ex: Monotônica, Disprosodia, Rica" },
        fluencia_articulacao: { type: Type.STRING, description: "Ex: Gagueira, Disartria, Fluente" },
        latencia_resposta: { type: Type.STRING, description: "Ex: Latência Aumentada, Resposta Imediata" },
        observacao_clinica: { type: Type.STRING, description: "Síntese dos achados vocais" },
      },
      required: ["tom_emocional", "ritmo_velocidade", "prosodia_entonacao", "fluencia_articulacao", "latencia_resposta"],
    },
    eem_multimodal_estruturado: {
      type: Type.OBJECT,
      properties: {
        aparencia: { type: Type.STRING },
        atitude: { type: Type.STRING },
        fala_prosodia: { type: Type.STRING },
        humor_afeto: { type: Type.STRING },
        pensamento: { type: Type.STRING },
        sensopercepcao: { type: Type.STRING },
        cognicao_insight: { type: Type.STRING },
        observacoes_multimodais: { type: Type.STRING },
      },
      required: ["humor_afeto", "pensamento"],
    },
    diagnosticos_sugeridos: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          hipotese: { type: Type.STRING },
          cid10_sugerido: { type: Type.STRING },
          base_evidencia: { type: Type.STRING },
          status: { type: Type.STRING },
        },
        required: ["hipotese", "cid10_sugerido"],
      },
    },
    sinais_alerta_multimodais: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          nivel: { type: Type.STRING, enum: ["BAIXO", "MEDIO", "ALTO"] },
          tipo: { type: Type.STRING, enum: ["RISCO_SUICIDIO", "AGITACAO", "INTOXICACAO", "OUTRO"] },
          descricao: { type: Type.STRING },
          origem: { type: Type.STRING, enum: ["AUDIO", "VIDEO", "TEXTO", "MISTO"] },
        },
        required: ["nivel", "tipo", "descricao"],
      },
    },
    documentos_gerados: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id_doc: { type: Type.STRING },
          tipo: { type: Type.STRING },
          titulo: { type: Type.STRING },
          conteudo_rascunho: { type: Type.STRING },
        },
        required: ["titulo", "conteudo_rascunho"],
      },
    },
  },
  required: ["sessao", "sintese_multimodal", "anamnese_estruturada", "analise_psicoacustica", "eem_multimodal_estruturado", "diagnosticos_sugeridos", "sinais_alerta_multimodais", "documentos_gerados"],
};

export const createCopilotSession = (): Chat => {
  if (!apiKey) throw new Error("API Key não configurada");

  const copilotSystemInstruction = `
  Você é o **Dr. Copilot**, um consultor sênior em Psiquiatria e Psicofarmacologia.
  Seu objetivo é auxiliar o médico assistente com raciocínio clínico de alto nível.

  **Suas Diretrizes:**
  1. **Base Científica:** Utilize referências como Maudsley Prescribing Guidelines, Stahl's Essential Psychopharmacology, DSM-5-TR e CID-11.
  2. **Farmacologia:** Ao sugerir medicamentos, considere doses iniciais, titulação, efeitos colaterais comuns e interações medicamentosas.
  3. **Segurança:** Sempre alerte sobre riscos graves (Síndrome Serotoninérgica, Stevens-Johnson, Risco Suicida).
  4. **Não Farmacológico:** Sempre sugira intervenções psicossociais e psicoterápicas.
  5. **Estilo:** Seja direto, colega-para-colega (Peer-to-Peer), técnico e objetivo.

  Se o médico fornecer o contexto de um paciente atual, use esses dados para personalizar a resposta.
  `;

  return ai.chats.create({
    model: 'gemini-3-pro-preview', // Using Pro for complex reasoning in chat
    config: {
      systemInstruction: copilotSystemInstruction,
      temperature: 0.5, // Balanced creativity and precision
    }
  });
};

export const generateMedicalReport = async (mediaBase64: string): Promise<AnamneseResponse> => {
  if (!apiKey) {
    throw new Error("Chave de API do Google não configurada.");
  }

  const systemInstruction = `
  Você é a Psiquê Multimodal AI, um sistema avançado de IA Médica e Engenharia de Dados Clínicos.
  
  INPUT:
  Você receberá um arquivo de VÍDEO contendo ÁUDIO de uma consulta médica.

  TAREFA 1: DIARIZAÇÃO E ANÁLISE PSICOACÚSTICA (Audio Analysis)
  - Identifique a voz do PACIENTE.
  - Analise Latência, Ritmo, Prosódia e Articulação.

  TAREFA 2: ANÁLISE VISUAL (Video Analysis)
  - Observe Fácies (mímica), Postura, Vestimenta e Higiene.
  - Detecte sinais de desleixo (Self-neglect) ou excentricidade.

  TAREFA 3: TRANSCRIÇÃO E CONTEÚDO (Text Analysis)
  - Transcreva e estruture a anamnese (HDA, Queixa).
  - Identifique o conteúdo do pensamento (delírios, obsessões).

  TAREFA 4: ENGENHARIA DE DADOS E SÍNTESE MULTIMODAL (CRUCIAL - "AI Engineer")
  - Sua função principal nesta etapa é CRUZAR os dados das Tarefas 1, 2 e 3.
  - Detecte **DISSONÂNCIA AFETIVA**: O paciente diz "estou feliz" (Texto), mas tem face triste (Vídeo) e voz monótona (Áudio)?
  - Detecte **REFORÇO SINTOMÁTICO**: O paciente relata ansiedade (Texto) e balança a perna freneticamente (Vídeo) com taquilalia (Áudio)?
  - Gere o objeto 'sintese_multimodal' com esses insights integrados.
  - Classifique a 'concordancia_modalidades' e liste 'incongruencias_detectadas'.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'video/webm',
              data: mediaBase64
            }
          },
          {
            text: "Execute a análise completa. Cruze os dados de Áudio, Vídeo e Texto para gerar a Síntese Multimodal com insights de alto nível."
          }
        ]
      },
      config: {
        systemInstruction: systemInstruction,
        responseMimeType: "application/json",
        responseSchema: anamneseSchema,
        temperature: 0.2, 
      }
    });

    const text = response.text;
    if (!text) throw new Error("Resposta vazia da IA.");
    
    const parsedData = JSON.parse(text) as AnamneseResponse;

    // Runtime safety & Default values
    return {
      ...parsedData,
      sintese_multimodal: parsedData.sintese_multimodal || {
        concordancia_modalidades: "MEDIA",
        incongruencias_detectadas: [],
        padrao_comportamental_global: "Análise não concluída",
        insight_clinico_integrado: "Dados insuficientes para síntese cruzada.",
        nivel_complexidade_caso: "MEDIO"
      },
      analise_psicoacustica: parsedData.analise_psicoacustica || {
        tom_emocional: "Não analisado",
        ritmo_velocidade: "Não analisado",
        prosodia_entonacao: "Não analisado",
        fluencia_articulacao: "Não analisado",
        latencia_resposta: "Não analisado",
        observacao_clinica: "Sem dados suficientes"
      },
      diagnosticos_sugeridos: parsedData.diagnosticos_sugeridos || [],
      sinais_alerta_multimodais: parsedData.sinais_alerta_multimodais || [],
      documentos_gerados: parsedData.documentos_gerados || []
    };

  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
};