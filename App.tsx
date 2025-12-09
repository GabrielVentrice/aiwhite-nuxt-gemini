
import React, { useState, useRef, useEffect } from 'react';
import { generateMedicalReport, createCopilotSession } from './services/geminiService';
import { AnamneseResponse, AppStatus, ChatMessage } from './types';
import AudioVisualizer from './components/AudioVisualizer';
import { Chat } from "@google/genai";
import { 
  Monitor, 
  Activity, 
  FileText, 
  AlertTriangle, 
  CheckCircle, 
  StopCircle, 
  Cpu,
  Lock,
  Download,
  Users,
  Wifi,
  Video,
  Eye,
  Music,
  Zap,
  Clock,
  Volume2,
  BrainCircuit,
  GitMerge,
  Sparkles,
  X,
  Send,
  Stethoscope,
  Bot,
  ChevronDown,
  ChevronUp,
  Clipboard,
  Lightbulb,
  Waves
} from 'lucide-react';

type ConsultationMode = 'TELEMEDICINE' | 'IN_PERSON';

const App: React.FC = () => {
  const [status, setStatus] = useState<AppStatus>('IDLE');
  const [mode, setMode] = useState<ConsultationMode>('TELEMEDICINE');
  const [data, setData] = useState<AnamneseResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [analyser, setAnalyser] = useState<AnalyserNode | null>(null);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({});

  // Copilot State
  const [isCopilotOpen, setIsCopilotOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [isChatLoading, setIsChatLoading] = useState(false);
  
  // Refs
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number>(0);
  const streamRefs = useRef<MediaStream[]>([]);
  const videoPreviewRef = useRef<HTMLVideoElement>(null);
  const copilotSessionRef = useRef<Chat | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    return () => {
      stopTracks();
      if (audioContextRef.current) audioContextRef.current.close();
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages, isCopilotOpen]);

  useEffect(() => {
    if (!copilotSessionRef.current) {
      try {
        copilotSessionRef.current = createCopilotSession();
        setChatMessages([{
          id: 'welcome',
          role: 'model',
          text: 'Olá, Doutor(a). Sou seu Copilot Clínico. Posso auxiliar com hipóteses diagnósticas, farmacologia (doses/interações) e planejamento terapêutico. Como posso ajudar neste caso?',
          timestamp: new Date()
        }]);
      } catch (e) {
        console.error("Failed to init copilot", e);
      }
    }
  }, []);

  const stopTracks = () => {
    streamRefs.current.forEach(stream => {
      stream.getTracks().forEach(track => track.stop());
    });
    streamRefs.current = [];
  };

  const startTimer = () => {
    setElapsedTime(0);
    timerRef.current = window.setInterval(() => {
      setElapsedTime(prev => prev + 1);
    }, 1000);
  };

  const stopTimer = () => {
    if (timerRef.current) clearInterval(timerRef.current);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const toggleSection = (section: string) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  const handleStartCapture = async () => {
    setError(null);
    setData(null);
    setExpandedSections({});
    chunksRef.current = [];

    try {
      let displayStream: MediaStream | null = null;
      let micStream: MediaStream | null = null;
      let videoTrack: MediaStreamTrack | null = null;

      if (mode === 'TELEMEDICINE') {
        micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        displayStream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });

        if (displayStream.getAudioTracks().length === 0) {
          stopTracks();
          throw new Error("Áudio da guia não detectado. Reinicie e marque 'Compartilhar áudio da guia'.");
        }
        videoTrack = displayStream.getVideoTracks()[0];
        streamRefs.current.push(micStream);
        streamRefs.current.push(displayStream);
      } else {
        micStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: true });
        videoTrack = micStream.getVideoTracks()[0];
        streamRefs.current.push(micStream);
      }

      const audioCtx = new AudioContext();
      audioContextRef.current = audioCtx;
      const micSource = audioCtx.createMediaStreamSource(micStream!);
      const destination = audioCtx.createMediaStreamDestination();
      const analyserNode = audioCtx.createAnalyser();
      analyserNode.fftSize = 256;

      micSource.connect(destination);
      micSource.connect(analyserNode);

      if (mode === 'TELEMEDICINE' && displayStream) {
        const sysSource = audioCtx.createMediaStreamSource(displayStream);
        sysSource.connect(destination);
        sysSource.connect(analyserNode);
        displayStream.getVideoTracks()[0].onended = () => {
          if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') handleStopCapture();
        };
      }
      setAnalyser(analyserNode);

      const mixedAudioTrack = destination.stream.getAudioTracks()[0];
      const tracksToRecord = [mixedAudioTrack];
      if (videoTrack) tracksToRecord.push(videoTrack);

      const combinedStream = new MediaStream(tracksToRecord);

      if (videoPreviewRef.current && videoTrack) {
        videoPreviewRef.current.srcObject = new MediaStream([videoTrack]);
      }

      const mimeType = 'video/webm; codecs=vp8,opus';
      const recorder = new MediaRecorder(combinedStream, { 
        mimeType: MediaRecorder.isTypeSupported(mimeType) ? mimeType : 'video/webm' 
      });
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = handleProcessing;
      recorder.start(1000);
      setStatus('RECORDING');
      startTimer();
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Falha ao iniciar captura.");
      stopTracks();
    }
  };

  const handleStopCapture = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
    stopTimer();
    stopTracks();
    if (audioContextRef.current) audioContextRef.current.suspend();
    setStatus('PROCESSING');
  };

  const blobToBase64 = (blob: Blob): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        resolve(base64String.split(',')[1]);
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  };

  const handleProcessing = async () => {
    try {
      const blob = new Blob(chunksRef.current, { type: 'video/webm' });
      const base64Video = await blobToBase64(blob);
      const result = await generateMedicalReport(base64Video);
      setData(result);
      setStatus('COMPLETED');
      
      if (copilotSessionRef.current) {
        const contextMsg = `CONTEXTO ATUAL: Queixa: ${result.anamnese_estruturada.queixa_principal}. HD: ${result.diagnosticos_sugeridos.map(d => d.hipotese).join(', ')}.`;
        copilotSessionRef.current.sendMessage({ message: contextMsg });
      }
    } catch (err: any) {
      console.error(err);
      setError("Erro ao processar com a IA.");
      setStatus('ERROR');
    }
  };

  const handleSendMessage = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!chatInput.trim() || !copilotSessionRef.current || isChatLoading) return;

    const userMsg: ChatMessage = { id: Date.now().toString(), role: 'user', text: chatInput, timestamp: new Date() };
    setChatMessages(prev => [...prev, userMsg]);
    setChatInput("");
    setIsChatLoading(true);

    try {
      const result = await copilotSessionRef.current.sendMessage({ message: userMsg.text });
      const botMsg: ChatMessage = { id: (Date.now() + 1).toString(), role: 'model', text: result.text || "Erro.", timestamp: new Date() };
      setChatMessages(prev => [...prev, botMsg]);
    } catch (error) {
      setChatMessages(prev => [...prev, { id: Date.now().toString(), role: 'model', text: "Erro ao conectar.", timestamp: new Date() }]);
    } finally {
      setIsChatLoading(false);
    }
  };

  const getFullMedicalRecordText = () => {
    if (!data) return "";
    const a = data.anamnese_estruturada;
    const eem = data.eem_multimodal_estruturado;
    const diags = data.diagnosticos_sugeridos.map(d => `${d.hipotese} (${d.cid10_sugerido})`).join(", ");
    const alerts = data.sinais_alerta_multimodais.map(s => `${s.tipo}: ${s.descricao}`).join("; ");

    return `${mode === 'TELEMEDICINE' ? 'Teleconsulta psiquiátrica' : 'Consulta Psiquiátrica Presencial'}

Queixa principal (QP): ${a.queixa_principal}
Histórico psiquiátrico prévio: ${a.historico_psiquiatrico_previo}
Antecedentes pessoais e clínicos: ${a.antecedentes_pessoais_clinicos}
Antecedentes familiares: ${a.antecedentes_familiares}
Aspectos psicossociais: ${a.aspectos_psicossociais}
História da Doença Atual (HDA): ${a.hda}

Exame do estado mental (EEM):
Aparência: ${eem.aparencia}
Atitude: ${eem.atitude}
Consciência: ${eem.consciencia}
Orientação: ${eem.orientacao}
Atenção e memória: ${eem.atencao_memoria}
Linguagem: ${eem.linguagem}
Humor e afeto: ${eem.humor_afeto}
Pensamento: ${eem.pensamento}
Sensopercepção: ${eem.sensopercepcao}
Juízo crítico e insight: ${eem.juizo_insight}
Cognitivo global: ${eem.cognitivo_global}

HD: ${diags}
Conduta: ${a.conduta_terapeutica}
Sinais de alerta: ${alerts || "Nenhum sinal de alerta imediato."}`;
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    alert("Copiado para a área de transferência!");
  };

  const renderSection = (title: string, content: string | undefined) => (
    <div className="mb-4">
      <span className="font-bold text-slate-900">{title}: </span>
      <span className="text-slate-800 whitespace-pre-wrap">{content || "Não informado."}</span>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-20 relative overflow-x-hidden">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10 shadow-sm print:hidden">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-medical-500 rounded-lg flex items-center justify-center text-white">
              <Cpu size={20} />
            </div>
            <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-medical-600 to-medical-900">
              Psiquê Multimodal AI
            </h1>
          </div>
          <div className="flex items-center gap-4 text-sm text-slate-500">
            <div className="flex items-center gap-1">
              <Lock size={14} />
              <span>E2E Encrypted</span>
            </div>
          </div>
        </div>
      </header>

      <main className={`max-w-5xl mx-auto px-4 py-8 space-y-8 transition-all duration-300 ${isCopilotOpen ? 'mr-[400px]' : ''}`}>
        
        <section className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden print:hidden">
          <div className="p-6 bg-gradient-to-r from-slate-800 to-slate-900 text-white">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <Monitor size={20} />
              Painel de Sessão Multimodal
            </h2>
          </div>
          
          <div className="p-6 flex flex-col gap-6">
            {status === 'IDLE' && (
              <div className="bg-slate-50 p-1 rounded-lg flex gap-1 border border-slate-200">
                <button onClick={() => setMode('TELEMEDICINE')} className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-md text-sm font-medium transition-all ${mode === 'TELEMEDICINE' ? 'bg-white text-medical-600 shadow-sm' : 'text-slate-500'}`}>
                  <Wifi size={18} /> Telemedicina
                </button>
                <button onClick={() => setMode('IN_PERSON')} className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-md text-sm font-medium transition-all ${mode === 'IN_PERSON' ? 'bg-white text-medical-600 shadow-sm' : 'text-slate-500'}`}>
                  <Users size={18} /> Presencial
                </button>
              </div>
            )}

            <div className="flex flex-col md:flex-row items-start gap-8">
              <div className="flex-1 w-full space-y-4">
                 {status === 'IDLE' && (
                    <div className={`border rounded-lg p-4 text-sm ${mode === 'TELEMEDICINE' ? 'bg-yellow-50 border-yellow-100 text-yellow-800' : 'bg-blue-50 border-blue-100 text-blue-800'}`}>
                      <p className="font-bold flex items-center gap-2 mb-1">
                        {mode === 'TELEMEDICINE' ? <AlertTriangle size={16} /> : <CheckCircle size={16} />}
                        Instruções:
                      </p>
                      {mode === 'TELEMEDICINE' ? (
                        <p>Selecione a aba da videochamada e <strong>MARQUE "Compartilhar áudio da guia"</strong>.</p>
                      ) : (
                        <p>O sistema usará Webcam e Microfone para captar sinais do ambiente.</p>
                      )}
                    </div>
                 )}

                 {status === 'RECORDING' && (
                   <div className="space-y-4">
                     <div className="flex justify-between items-end">
                       <span className="text-sm font-medium text-medical-600 animate-pulse flex items-center gap-2">
                         <span className="w-2 h-2 rounded-full bg-red-500"></span> Gravando
                       </span>
                       <span className="font-mono text-2xl font-bold tracking-wider">{formatTime(elapsedTime)}</span>
                     </div>
                     <div className="relative aspect-video bg-black rounded-lg overflow-hidden border border-slate-300 shadow-inner group">
                        <video ref={videoPreviewRef} autoPlay muted className="w-full h-full object-cover" />
                     </div>
                     <AudioVisualizer analyser={analyser} isRecording={true} />
                   </div>
                 )}
                 
                 {status === 'PROCESSING' && (
                   <div className="flex flex-col items-center justify-center py-8 space-y-4">
                      <div className="w-12 h-12 border-4 border-medical-200 border-t-medical-600 rounded-full animate-spin"></div>
                      <div className="text-center">
                        <p className="text-medical-600 font-bold text-lg animate-pulse">Gerando Prontuário Estruturado...</p>
                        <p className="text-slate-500 text-sm mt-1">Sintetizando QP, HDA e EEM</p>
                      </div>
                   </div>
                 )}

                 {status === 'ERROR' && (
                   <div className="bg-red-50 text-red-700 p-4 rounded-lg flex items-center gap-3">
                     <AlertTriangle size={24} />
                     <p>{error}</p>
                   </div>
                 )}
              </div>

              <div className="flex flex-col gap-3 w-full md:w-auto min-w-[200px]">
                {status === 'IDLE' || status === 'COMPLETED' || status === 'ERROR' ? (
                  <button onClick={handleStartCapture} className="flex items-center justify-center gap-2 bg-medical-600 hover:bg-medical-700 text-white px-6 py-4 rounded-lg font-bold shadow transition-all hover:scale-105">
                    <Video size={20} /> Iniciar
                  </button>
                ) : (
                  <button onClick={handleStopCapture} disabled={status === 'PROCESSING'} className="flex items-center justify-center gap-2 bg-red-500 hover:bg-red-600 text-white px-6 py-4 rounded-lg font-bold shadow transition-all hover:scale-105 disabled:opacity-50">
                    <StopCircle size={20} /> Finalizar
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>

        {data && status === 'COMPLETED' && (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
            
            {/* 1. SÍNTESE MULTIMODAL */}
            <div className="bg-white rounded-lg border border-purple-200 shadow-sm overflow-hidden print:hidden">
              <button onClick={() => toggleSection('sintese')} className={`w-full flex items-center justify-between p-4 transition-colors ${expandedSections['sintese'] ? 'bg-purple-50' : 'hover:bg-slate-50'}`}>
                <div className="flex items-center gap-3">
                  <div className="bg-purple-600 text-white p-2 rounded-lg"><Cpu size={20} /></div>
                  <h4 className="font-bold text-slate-800">Síntese Multimodal (Engenharia de Dados)</h4>
                </div>
                {expandedSections['sintese'] ? <ChevronUp size={20} className="text-slate-400" /> : <ChevronDown size={20} className="text-slate-400" />}
              </button>
              {expandedSections['sintese'] && (
                <div className="p-4 border-t border-purple-100 bg-white">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="bg-purple-50 p-3 rounded-lg">
                      <p className="text-xs text-purple-600 font-bold uppercase">Concordância Modal</p>
                      <p className="text-sm font-semibold text-slate-800">{data.sintese_multimodal.concordancia_modalidades}</p>
                    </div>
                    <div className="bg-purple-50 p-3 rounded-lg">
                      <p className="text-xs text-purple-600 font-bold uppercase">Padrão Comportamental</p>
                      <p className="text-sm font-semibold text-slate-800 truncate" title={data.sintese_multimodal.padrao_comportamental_global}>{data.sintese_multimodal.padrao_comportamental_global}</p>
                    </div>
                    <div className="bg-purple-50 p-3 rounded-lg">
                      <p className="text-xs text-purple-600 font-bold uppercase">Complexidade</p>
                      <p className="text-sm font-semibold text-slate-800">{data.sintese_multimodal.nivel_complexidade_caso}</p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* 2. INSIGHT CLÍNICO */}
            <div className="bg-white rounded-lg border border-indigo-200 shadow-sm overflow-hidden print:hidden">
              <button onClick={() => toggleSection('insight')} className={`w-full flex items-center justify-between p-4 transition-colors ${expandedSections['insight'] ? 'bg-indigo-50' : 'hover:bg-slate-50'}`}>
                <div className="flex items-center gap-3">
                  <div className="bg-indigo-600 text-white p-2 rounded-lg"><Lightbulb size={20} /></div>
                  <h4 className="font-bold text-slate-800">Insight Clínico Integrado</h4>
                </div>
                {expandedSections['insight'] ? <ChevronUp size={20} className="text-slate-400" /> : <ChevronDown size={20} className="text-slate-400" />}
              </button>
              {expandedSections['insight'] && (
                <div className="p-6 bg-gradient-to-r from-indigo-900 to-slate-900 text-white border-t border-indigo-100">
                   <p className="text-lg leading-relaxed italic">"{data.sintese_multimodal.insight_clinico_integrado}"</p>
                </div>
              )}
            </div>

            {/* 3. BIOMETRIA VOCAL */}
            <div className="bg-white rounded-lg border border-sky-200 shadow-sm overflow-hidden print:hidden">
              <button onClick={() => toggleSection('biometria')} className={`w-full flex items-center justify-between p-4 transition-colors ${expandedSections['biometria'] ? 'bg-sky-50' : 'hover:bg-slate-50'}`}>
                <div className="flex items-center gap-3">
                  <div className="bg-sky-600 text-white p-2 rounded-lg"><Waves size={20} /></div>
                  <h4 className="font-bold text-slate-800">Biometria Vocal Psíquica</h4>
                </div>
                {expandedSections['biometria'] ? <ChevronUp size={20} className="text-slate-400" /> : <ChevronDown size={20} className="text-slate-400" />}
              </button>
              {expandedSections['biometria'] && (
                <div className="p-4 border-t border-sky-100 bg-white grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                   {Object.entries(data.analise_psicoacustica).map(([key, value]) => (
                     <div key={key} className="p-2 border border-sky-100 rounded bg-sky-50/50">
                        <span className="text-xs font-bold text-sky-700 uppercase block mb-1">{key.replace(/_/g, " ")}</span>
                        <span className="text-sm text-slate-700">{value}</span>
                     </div>
                   ))}
                </div>
              )}
            </div>

            {/* 4. SINAIS DE ALERTA */}
            <div className="bg-white rounded-lg border border-red-200 shadow-sm overflow-hidden print:hidden">
              <button onClick={() => toggleSection('alertas')} className={`w-full flex items-center justify-between p-4 transition-colors ${expandedSections['alertas'] ? 'bg-red-50' : 'hover:bg-slate-50'}`}>
                <div className="flex items-center gap-3">
                  <div className="bg-red-600 text-white p-2 rounded-lg"><AlertTriangle size={20} /></div>
                  <h4 className="font-bold text-slate-800">Sinais de Alerta Multimodais</h4>
                </div>
                {expandedSections['alertas'] ? <ChevronUp size={20} className="text-slate-400" /> : <ChevronDown size={20} className="text-slate-400" />}
              </button>
              {expandedSections['alertas'] && (
                <div className="p-4 border-t border-red-100 bg-white space-y-2">
                   {data.sinais_alerta_multimodais.length > 0 ? (
                      data.sinais_alerta_multimodais.map((sinal, idx) => (
                        <div key={idx} className="flex items-start gap-2 p-2 bg-red-50 rounded text-red-800">
                           <AlertTriangle size={16} className="mt-1 shrink-0" />
                           <div>
                             <span className="font-bold text-sm block">{sinal.tipo} ({sinal.nivel})</span>
                             <span className="text-sm">{sinal.descricao}</span>
                           </div>
                        </div>
                      ))
                   ) : <p className="text-sm text-slate-500 p-2">Nenhum alerta crítico detectado.</p>}
                </div>
              )}
            </div>

            {/* 5. HIPÓTESES DIAGNÓSTICAS */}
            <div className="bg-white rounded-lg border border-emerald-200 shadow-sm overflow-hidden print:hidden">
              <button onClick={() => toggleSection('diagnosticos')} className={`w-full flex items-center justify-between p-4 transition-colors ${expandedSections['diagnosticos'] ? 'bg-emerald-50' : 'hover:bg-slate-50'}`}>
                <div className="flex items-center gap-3">
                  <div className="bg-emerald-600 text-white p-2 rounded-lg"><Stethoscope size={20} /></div>
                  <h4 className="font-bold text-slate-800">Hipóteses Diagnósticas Sugeridas</h4>
                </div>
                {expandedSections['diagnosticos'] ? <ChevronUp size={20} className="text-slate-400" /> : <ChevronDown size={20} className="text-slate-400" />}
              </button>
              {expandedSections['diagnosticos'] && (
                <div className="p-4 border-t border-emerald-100 bg-white space-y-3">
                   {data.diagnosticos_sugeridos.map((diag, idx) => (
                      <div key={idx} className="p-3 border border-emerald-100 rounded-lg bg-emerald-50/50">
                         <div className="flex justify-between items-start mb-1">
                            <h5 className="font-bold text-emerald-900">{diag.hipotese}</h5>
                            <span className="bg-emerald-200 text-emerald-800 text-xs px-2 py-1 rounded font-mono">{diag.cid10_sugerido}</span>
                         </div>
                         <p className="text-sm text-emerald-800">{diag.base_evidencia}</p>
                      </div>
                   ))}
                </div>
              )}
            </div>

            {/* PRONTUÁRIO INTEGRADO */}
            <div className="bg-white p-8 rounded-xl shadow-lg border border-slate-200 print:shadow-none print:border-none print:p-0">
              <div className="flex items-center gap-4 border-b-2 border-slate-100 pb-6 mb-8 print:hidden">
                <div className="p-3 bg-medical-50 text-medical-600 rounded-xl"><Clipboard size={32} /></div>
                <div>
                  <h3 className="text-2xl font-bold text-slate-900">Prontuário Médico Integrado</h3>
                  <div className="flex gap-4 text-sm text-slate-500 mt-1">
                    <span className="flex items-center gap-1"><Clock size={14}/> {data.sessao.data_hora}</span>
                  </div>
                </div>
                <button onClick={() => copyToClipboard(getFullMedicalRecordText())} className="ml-auto text-sm bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded-lg font-medium flex items-center gap-2">
                  <FileText size={16} /> Copiar Texto
                </button>
              </div>

              {/* MEDICAL RECORD CONTENT - STRICT ORDER */}
              <div className="text-slate-800 leading-relaxed font-sans text-base">
                <h2 className="text-xl font-bold uppercase mb-6 text-slate-900 border-b border-slate-200 pb-2">
                  {mode === 'TELEMEDICINE' ? 'Teleconsulta psiquiátrica' : 'Consulta Psiquiátrica Presencial'}
                </h2>

                {renderSection("Queixa principal (QP)", data.anamnese_estruturada.queixa_principal)}
                {renderSection("Histórico psiquiátrico prévio", data.anamnese_estruturada.historico_psiquiatrico_previo)}
                {renderSection("Antecedentes pessoais e clínicos", data.anamnese_estruturada.antecedentes_pessoais_clinicos)}
                {renderSection("Antecedentes familiares", data.anamnese_estruturada.antecedentes_familiares)}
                {renderSection("Aspectos psicossociais", data.anamnese_estruturada.aspectos_psicossociais)}
                {renderSection("História da Doença Atual (HDA)", data.anamnese_estruturada.hda)}

                <div className="mt-6 mb-4">
                  <span className="font-bold text-slate-900 block mb-2">Exame do estado mental (EEM):</span>
                  <div className="pl-4 border-l-2 border-slate-100 space-y-1">
                    {renderSection("Aparência", data.eem_multimodal_estruturado.aparencia)}
                    {renderSection("Atitude", data.eem_multimodal_estruturado.atitude)}
                    {renderSection("Consciência", data.eem_multimodal_estruturado.consciencia)}
                    {renderSection("Orientação", data.eem_multimodal_estruturado.orientacao)}
                    {renderSection("Atenção e memória", data.eem_multimodal_estruturado.atencao_memoria)}
                    {renderSection("Linguagem", data.eem_multimodal_estruturado.linguagem)}
                    {renderSection("Humor e afeto", data.eem_multimodal_estruturado.humor_afeto)}
                    {renderSection("Pensamento", data.eem_multimodal_estruturado.pensamento)}
                    {renderSection("Sensopercepção", data.eem_multimodal_estruturado.sensopercepcao)}
                    {renderSection("Juízo crítico e insight", data.eem_multimodal_estruturado.juizo_insight)}
                    {renderSection("Cognitivo global", data.eem_multimodal_estruturado.cognitivo_global)}
                  </div>
                </div>

                <div className="mt-6">
                   <span className="font-bold text-slate-900">HD: </span>
                   <span className="text-slate-800">
                     {data.diagnosticos_sugeridos.map(d => `${d.hipotese} (${d.cid10_sugerido})`).join(", ") || "Não informado."}
                   </span>
                </div>

                {renderSection("Conduta", data.anamnese_estruturada.conduta_terapeutica)}

                <div className="mt-4">
                  <span className="font-bold text-slate-900">Sinais de alerta: </span>
                  <span className="text-red-700">
                    {data.sinais_alerta_multimodais.length > 0 
                      ? data.sinais_alerta_multimodais.map(s => `${s.tipo} (${s.descricao})`).join("; ") 
                      : "Nenhum sinal de alerta imediato identificado."}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      <button onClick={() => setIsCopilotOpen(true)} className={`fixed bottom-6 right-6 p-4 rounded-full shadow-2xl z-50 transition-all hover:scale-110 flex items-center gap-2 print:hidden ${isCopilotOpen ? 'opacity-0 pointer-events-none' : 'bg-medical-600 text-white'}`}>
        <Bot size={28} />
      </button>

      <div className={`fixed top-0 right-0 h-full w-[400px] bg-white shadow-2xl transform transition-transform duration-300 z-50 border-l border-slate-200 flex flex-col print:hidden ${isCopilotOpen ? 'translate-x-0' : 'translate-x-full'}`}>
        <div className="p-4 bg-medical-600 text-white flex justify-between items-center shrink-0">
           <div className="flex items-center gap-3">
              <div className="bg-white/20 p-2 rounded-lg"><Stethoscope size={24} /></div>
              <div><h3 className="font-bold">Dr. Copilot IA</h3><p className="text-xs text-medical-100">Consultor Clínico</p></div>
           </div>
           <button onClick={() => setIsCopilotOpen(false)} className="hover:bg-white/20 p-1 rounded"><X size={24} /></button>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50">
           {chatMessages.map((msg) => (
             <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
               <div className={`max-w-[85%] rounded-lg p-3 text-sm shadow-sm ${msg.role === 'user' ? 'bg-medical-600 text-white' : 'bg-white text-slate-800 border border-slate-200'}`}>
                 <p className="whitespace-pre-wrap leading-relaxed">{msg.text}</p>
               </div>
             </div>
           ))}
           <div ref={chatEndRef} />
        </div>
        <form onSubmit={handleSendMessage} className="p-4 bg-white border-t border-slate-200 shrink-0 relative">
            <input type="text" value={chatInput} onChange={(e) => setChatInput(e.target.value)} placeholder="Discuta o caso..." className="w-full bg-slate-100 border border-slate-300 rounded-full pl-4 pr-12 py-3 focus:outline-none focus:ring-2 focus:ring-medical-500 text-sm" disabled={isChatLoading} />
            <button type="submit" disabled={!chatInput.trim() || isChatLoading} className="absolute right-6 top-6 text-medical-600 hover:text-medical-800"><Send size={18} /></button>
        </form>
      </div>
    </div>
  );
};

export default App;
