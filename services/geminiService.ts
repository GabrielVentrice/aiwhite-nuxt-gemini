import { GoogleGenAI, Schema, Type } from "@google/genai";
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
  // Added sinais_alerta_multimodais and documentos_gerados to required to prevent undefined
  required: ["sessao", "anamnese_estruturada", "eem_multimodal_estruturado", "diagnosticos_sugeridos", "sinais_alerta_multimodais", "documentos_gerados"],
};

export const generateMedicalReport = async (audioBase64: string): Promise<AnamneseResponse> => {
  if (!apiKey) {
    throw new Error("Chave de API do Google não configurada.");
  }

  const systemInstruction = `
  Você é a Psiquê Multimodal AI, uma assistente clínica avançada projetada para auxiliar psiquiatras durante teleconsultas.
  
  DIRETRIZES:
  1. Analise o áudio fornecido. Ele contém dois canais misturados (Médico e Paciente). Tente distinguir pela dinâmica da conversa.
  2. Identifique incongruências afetivas (tom de voz vs conteúdo).
  3. Gere rascunhos de documentos apenas se explicitamente citados.
  4. Status de Rascunho: NUNCA assuma diagnósticos finais.
  5. Imparcialidade e terminologia técnica (DSM-5-TR, CID-10).
  6. Alucinação Zero: Não invente dados não citados.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'audio/webm', // Assuming MediaRecorder output
              data: audioBase64
            }
          },
          {
            text: "Analise a gravação desta teleconsulta e gere a anamnese estruturada em JSON."
          }
        ]
      },
      config: {
        systemInstruction: systemInstruction,
        responseMimeType: "application/json",
        responseSchema: anamneseSchema,
        temperature: 0.2, // Low temperature for factual accuracy
      }
    });

    const text = response.text;
    if (!text) throw new Error("Resposta vazia da IA.");
    
    const parsedData = JSON.parse(text) as AnamneseResponse;

    // Runtime safety: Ensure arrays exist even if model returns null/undefined
    return {
      ...parsedData,
      diagnosticos_sugeridos: parsedData.diagnosticos_sugeridos || [],
      sinais_alerta_multimodais: parsedData.sinais_alerta_multimodais || [],
      documentos_gerados: parsedData.documentos_gerados || []
    };

  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
};