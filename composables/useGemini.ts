import { GoogleGenAI, Schema, Type, Chat } from '@google/genai'
import type { AnamneseResponse } from '~/types'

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
        sintese_multimodal: {
            type: Type.OBJECT,
            properties: {
                concordancia_modalidades: { type: Type.STRING, enum: ["ALTA", "MEDIA", "BAIXA"] },
                incongruencias_detectadas: { type: Type.ARRAY, items: { type: Type.STRING } },
                padrao_comportamental_global: { type: Type.STRING },
                insight_clinico_integrado: { type: Type.STRING },
                nivel_complexidade_caso: { type: Type.STRING, enum: ["BAIXO", "MEDIO", "ALTO"] },
            },
            required: ["concordancia_modalidades", "insight_clinico_integrado", "padrao_comportamental_global", "nivel_complexidade_caso"],
        },
        anamnese_estruturada: {
            type: Type.OBJECT,
            properties: {
                queixa_principal: { type: Type.STRING, description: "QP objetiva entre aspas" },
                historico_psiquiatrico_previo: { type: Type.STRING, description: "Diagnósticos, tratamentos, internações, tentativas de suicídio" },
                antecedentes_pessoais_clinicos: { type: Type.STRING, description: "Condições médicas, cirurgias, alergias, substâncias" },
                antecedentes_familiares: { type: Type.STRING, description: "Histórico familiar, suicídio na família" },
                aspectos_psicossociais: { type: Type.STRING, description: "Família, trabalho, suporte, estressores" },
                hda: { type: Type.STRING, description: "História da Doença Atual completa" },
                habitos_vida: { type: Type.STRING },
                conduta_terapeutica: { type: Type.STRING, description: "Plano, medicações, encaminhamentos" },
            },
            required: ["queixa_principal", "historico_psiquiatrico_previo", "antecedentes_pessoais_clinicos", "antecedentes_familiares", "aspectos_psicossociais", "hda", "conduta_terapeutica"],
        },
        analise_psicoacustica: {
            type: Type.OBJECT,
            properties: {
                tom_emocional: { type: Type.STRING },
                ritmo_velocidade: { type: Type.STRING },
                prosodia_entonacao: { type: Type.STRING },
                fluencia_articulacao: { type: Type.STRING },
                latencia_resposta: { type: Type.STRING },
                observacao_clinica: { type: Type.STRING },
            },
            required: ["tom_emocional", "ritmo_velocidade", "prosodia_entonacao", "fluencia_articulacao", "latencia_resposta"],
        },
        eem_multimodal_estruturado: {
            type: Type.OBJECT,
            properties: {
                aparencia: { type: Type.STRING },
                atitude: { type: Type.STRING },
                consciencia: { type: Type.STRING },
                orientacao: { type: Type.STRING },
                atencao_memoria: { type: Type.STRING },
                linguagem: { type: Type.STRING },
                humor_afeto: { type: Type.STRING },
                pensamento: { type: Type.STRING },
                sensopercepcao: { type: Type.STRING },
                juizo_insight: { type: Type.STRING },
                cognitivo_global: { type: Type.STRING },
                observacoes_multimodais: { type: Type.STRING },
            },
            required: ["aparencia", "atitude", "humor_afeto", "pensamento", "sensopercepcao"],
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
    required: ["sessao", "sintese_multimodal", "anamnese_estruturada", "analise_psicoacustica", "eem_multimodal_estruturado", "diagnosticos_sugeridos", "sinais_alerta_multimodais"],
}

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

export const useGemini = () => {
    const config = useRuntimeConfig()
    const apiKey = config.public.geminiApiKey

    if (!apiKey) {
        console.warn('Gemini API key not configured')
    }

    const ai = new GoogleGenAI({ apiKey })

    const createCopilotSession = (): Chat => {
        if (!apiKey) throw new Error("API Key não configurada")

        const copilotSystemInstruction = `
    Você é o **Dr. Copilot**, um consultor sênior em Psiquiatria.
    Baseie-se em Maudsley Prescribing Guidelines, Stahl e DSM-5-TR.
    Seja direto e técnico.
    `

        return ai.chats.create({
            model: 'gemini-3-pro-preview',
            config: {
                systemInstruction: copilotSystemInstruction,
                temperature: 0.5,
            }
        })
    }

    const generateMedicalReport = async (mediaBase64: string): Promise<AnamneseResponse> => {
        if (!apiKey) throw new Error("Chave de API do Google não configurada.")

        const systemInstruction = `
    Você é a AI (White Multimodal. Sua tarefa é analisar o vídeo/áudio da consulta e gerar um Prontuário Médico Psiquiátrico rigorosamente estruturado.

    ### DIRETRIZES DE CONTEÚDO (Preencha com "Não informado" se ausente):

    1. **Queixa principal (QP):** Descrição objetiva da queixa, preferencialmente entre aspas.
    2. **Histórico psiquiátrico prévio:** Diagnósticos anteriores, tratamentos, internações, tentativas de suicídio, psicoterapias.
    3. **Antecedentes pessoais e clínicos:** Comorbidades, cirurgias, alergias, substâncias, sono/apetite.
    4. **Antecedentes familiares:** Histórico familiar de transtornos, suicídio, dependência.
    5. **Aspectos psicossociais:** Família, trabalho, suporte, estressores, moradia.
    6. **História da Doença Atual (HDA):** Início, precipitantes, evolução, sintomas nucleares, impacto funcional, riscos.
    7. **Exame do Estado Mental (EEM):**
       - Aparência (cuidado, vestimenta)
       - Atitude (cooperativa, hostil)
       - Consciência e Orientação
       - Atenção e Memória
       - Linguagem
       - Humor e Afeto
       - Pensamento (curso, forma, conteúdo)
       - Sensopercepção
       - Juízo crítico/Insight
       - Cognitivo Global
    8. **Conduta:** Medicações (doses), encaminhamentos, exames, retorno.

    ### ANÁLISE MULTIMODAL (AI ENGINEER):
    - Cruze Áudio (tom, latência) + Vídeo (face, postura) + Texto (conteúdo).
    - Identifique DISSONÂNCIA AFETIVA e SINAIS DE ALERTA.

    Gere a resposta EXCLUSIVAMENTE no formato JSON fornecido.
    `

        const maxRetries = 3
        let lastError

        for (let attempt = 1; attempt <= maxRetries; attempt++) {
            try {
                console.log(`Sending to Gemini (Attempt ${attempt}/${maxRetries})... Payload size: ~${Math.round(mediaBase64.length / 1024)}KB`)

                const response = await ai.models.generateContent({
                    model: 'gemini-2.5-flash',
                    contents: {
                        parts: [
                            { inlineData: { mimeType: 'video/webm', data: mediaBase64 } },
                            { text: "Gere o prontuário médico psiquiátrico completo seguindo a estrutura solicitada." }
                        ]
                    },
                    config: {
                        systemInstruction: systemInstruction,
                        responseMimeType: "application/json",
                        responseSchema: anamneseSchema,
                        temperature: 0.2,
                    }
                })

                const text = response.text
                if (!text) throw new Error("Resposta vazia da IA.")

                const parsedData = JSON.parse(text) as AnamneseResponse

                // Runtime defaults
                return {
                    ...parsedData,
                    sintese_multimodal: parsedData.sintese_multimodal || {
                        concordancia_modalidades: "MEDIA",
                        incongruencias_detectadas: [],
                        padrao_comportamental_global: "Não analisado",
                        insight_clinico_integrado: "Sem dados suficientes",
                        nivel_complexidade_caso: "MEDIO"
                    },
                    anamnese_estruturada: {
                        ...parsedData.anamnese_estruturada,
                        historico_psiquiatrico_previo: parsedData.anamnese_estruturada?.historico_psiquiatrico_previo || "Não informado.",
                        antecedentes_pessoais_clinicos: parsedData.anamnese_estruturada?.antecedentes_pessoais_clinicos || "Não informado.",
                        antecedentes_familiares: parsedData.anamnese_estruturada?.antecedentes_familiares || "Não informado.",
                        aspectos_psicossociais: parsedData.anamnese_estruturada?.aspectos_psicossociais || "Não informado.",
                        conduta_terapeutica: parsedData.anamnese_estruturada?.conduta_terapeutica || "Não informado."
                    },
                    eem_multimodal_estruturado: {
                        ...parsedData.eem_multimodal_estruturado,
                        consciencia: parsedData.eem_multimodal_estruturado?.consciencia || "Não informado.",
                        orientacao: parsedData.eem_multimodal_estruturado?.orientacao || "Não informado.",
                        atencao_memoria: parsedData.eem_multimodal_estruturado?.atencao_memoria || "Não informado.",
                        linguagem: parsedData.eem_multimodal_estruturado?.linguagem || "Não informado.",
                        juizo_insight: parsedData.eem_multimodal_estruturado?.juizo_insight || "Não informado.",
                        cognitivo_global: parsedData.eem_multimodal_estruturado?.cognitivo_global || "Não informado.",
                    },
                    diagnosticos_sugeridos: parsedData.diagnosticos_sugeridos || [],
                    sinais_alerta_multimodais: parsedData.sinais_alerta_multimodais || [],
                    documentos_gerados: parsedData.documentos_gerados || []
                }

            } catch (error: any) {
                console.error(`Gemini API Error (Attempt ${attempt}):`, error)
                lastError = error

                const isRpcError = error.message?.includes("Rpc failed") || error.message?.includes("xhr error")

                if (attempt < maxRetries && isRpcError) {
                    await delay(2000 * attempt)
                    continue
                }
                break
            }
        }

        throw lastError || new Error("Falha ao gerar relatório após múltiplas tentativas.")
    }

    return {
        createCopilotSession,
        generateMedicalReport
    }
}
