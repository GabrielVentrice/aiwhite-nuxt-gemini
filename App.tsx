
import React, { useState, useRef, useEffect } from 'react';
import { generateMedicalReport, createCopilotSession } from './services/geminiService';
import { AnamneseResponse, AppStatus, ChatMessage, UserProfile } from './types';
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
  Waves,
  Brain, 
  Mic, 
  ShieldCheck, 
  ChevronRight, 
  CheckCircle2, 
  PlayCircle,
  LogOut,
  LayoutDashboard,
  Settings,
  History,
  MicOff,
  VideoOff,
  PhoneOff,
  User,
  HelpCircle,
  Check,
  Star,
  PenTool,
  MessageSquare,
  Rocket,
  PlusCircle,
  ArrowRight,
  CreditCard,
  Mail
} from 'lucide-react';

// --- CONFIGURAÇÃO DO FIREBASE (IMPORTANTE: MOCK VS REAL) ---
// Em um app real, você descomentaria os imports do firebase no topo e configuraria as chaves.
// Como estamos num ambiente de demonstração sem chaves reais, usaremos simulação local
// mas o código abaixo está ESTRUTURADO para funcionar com Firebase real apenas descomentando.

/*
import { initializeApp } from 'firebase/app';
import { 
  getAuth, 
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  updateProfile,
  signOut
} from 'firebase/auth';
import { 
  getFirestore, 
  doc, 
  setDoc, 
  getDoc 
} from 'firebase/firestore';

const firebaseConfig = {
  // SUAS CHAVES AQUI
};
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
*/

const mockUser = {
  uid: 'user-123',
  displayName: 'Dr. Usuário Demo',
  email: 'doutor@whitemultimodal.ai',
  photoURL: null,
  crm: '123456/SP',
  rqe: '54321',
  specialty: 'Psiquiatria',
  subscriptionStatus: 'trial' as 'trial',
  createdAt: new Date()
};

/* --- COMPONENTE DE SESSÃO MÉDICA (LÓGICA ORIGINAL COM GEMINI) --- */
type ConsultationMode = 'TELEMEDICINE' | 'IN_PERSON';

const MedicalSession: React.FC<{ onEndSession: () => void }> = ({ onEndSession }) => {
  const [status, setStatus] = useState<AppStatus>('IDLE');
  const [mode, setMode] = useState<ConsultationMode>('TELEMEDICINE');
  const [data, setData] = useState<AnamneseResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [analyser, setAnalyser] = useState<AnalyserNode | null>(null);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({});
  const [patientNotes, setPatientNotes] = useState("");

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
      const options = { 
        mimeType: MediaRecorder.isTypeSupported(mimeType) ? mimeType : 'video/webm',
        videoBitsPerSecond: 150000 
      };
      
      const recorder = new MediaRecorder(combinedStream, options);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = handleProcessing;
      recorder.start(1000);
      setStatus('RECORDING');
      startTimer();
    } catch (err: any) {
      console.error("Capture error:", err);
      
      let msg = err.message || "Falha ao iniciar captura.";
      
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError' || msg.includes("Permission denied")) {
        msg = "Acesso negado. É necessário permitir o uso do microfone e selecionar a tela/aba para compartilhamento.";
      } else if (err.name === 'NotFoundError') {
        msg = "Dispositivo (microfone/câmera) não encontrado.";
      }

      setError(msg);
      setStatus('ERROR');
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
        const contextMsg = `CONTEXTO ATUAL: Paciente Notas: ${patientNotes}. Queixa: ${result.anamnese_estruturada.queixa_principal}. HD: ${result.diagnosticos_sugeridos.map(d => d.hipotese).join(', ')}.`;
        copilotSessionRef.current.sendMessage({ message: contextMsg });
      }
    } catch (err: any) {
      console.error(err);
      setError("Erro ao processar com a IA. O vídeo pode estar muito longo ou a conexão instável.");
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

    const eemText = `Exame do estado mental (EEM): Aparência ${eem.aparencia}. Atitude ${eem.atitude}. Consciência ${eem.consciencia}. Orientação ${eem.orientacao}. Atenção e memória ${eem.atencao_memoria}. Linguagem ${eem.linguagem}. Humor e afeto ${eem.humor_afeto}. Pensamento ${eem.pensamento}. Sensopercepção ${eem.sensopercepcao}. Juízo crítico e insight ${eem.juizo_insight}. Cognitivo global ${eem.cognitivo_global}.`;

    return `${mode === 'TELEMEDICINE' ? 'Teleconsulta psiquiátrica' : 'Consulta Psiquiátrica Presencial'}

Queixa principal (QP): ${a.queixa_principal}
Histórico psiquiátrico prévio: ${a.historico_psiquiatrico_previo}
Antecedentes pessoais e clínicos: ${a.antecedentes_pessoais_clinicos}
Antecedentes familiares: ${a.antecedentes_familiares}
Aspectos psicossociais: ${a.aspectos_psicossociais}
História da Doença Atual (HDA): ${a.hda}

${eemText}

HD: ${diags}


Conduta: ${a.conduta_terapeutica}`;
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
    <div className="bg-slate-50 text-slate-900 w-full rounded-2xl overflow-hidden h-full flex flex-col relative">
      
      {/* BACKGROUND ELEMENTS */}
      {status === 'RECORDING' && (
        <div className="absolute inset-0 pointer-events-none z-0 flex items-center justify-center overflow-hidden">
           <div className="w-[500px] h-[500px] bg-red-100/50 rounded-full animate-ping opacity-20"></div>
           <div className="absolute w-[700px] h-[700px] bg-purple-100/30 rounded-full animate-pulse delay-75"></div>
        </div>
      )}

      {/* RESULT VIEW */}
      {data && status === 'COMPLETED' ? (
          <div className="flex-1 overflow-y-auto p-8 animate-in fade-in slide-in-from-bottom-4 duration-700 z-10">
             
             {/* HEADER DO RESULTADO */}
             <div className="flex justify-between items-center mb-6">
                <button onClick={() => { setStatus('IDLE'); setData(null); }} className="text-slate-500 hover:text-slate-800 flex items-center gap-2">
                   <ArrowRight className="rotate-180" size={20} /> Nova Consulta
                </button>
                <div className="flex gap-2">
                   <button onClick={() => copyToClipboard(getFullMedicalRecordText())} className="bg-medical-600 text-white px-4 py-2 rounded-lg font-bold flex items-center gap-2 hover:bg-medical-700">
                      <FileText size={18} /> Copiar Prontuário
                   </button>
                </div>
             </div>

             {/* 1. SÍNTESE MULTIMODAL */}
             <div className="bg-white rounded-lg border border-purple-200 shadow-sm overflow-hidden print:hidden mb-6">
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
            <div className="bg-white rounded-lg border border-indigo-200 shadow-sm overflow-hidden print:hidden mb-6">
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
            <div className="bg-white rounded-lg border border-sky-200 shadow-sm overflow-hidden print:hidden mb-6">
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
            <div className="bg-white rounded-lg border border-red-200 shadow-sm overflow-hidden print:hidden mb-6">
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
            <div className="bg-white rounded-lg border border-emerald-200 shadow-sm overflow-hidden print:hidden mb-6">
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

                <div className="mt-6 mb-4 text-justify leading-relaxed">
                  <span className="font-bold text-slate-900">Exame do estado mental (EEM): </span>
                  
                  <span className="font-bold text-slate-900">Aparência</span> {data.eem_multimodal_estruturado.aparencia}.{' '}
                  <span className="font-bold text-slate-900">Atitude</span> {data.eem_multimodal_estruturado.atitude}.{' '}
                  <span className="font-bold text-slate-900">Consciência</span> {data.eem_multimodal_estruturado.consciencia}.{' '}
                  <span className="font-bold text-slate-900">Orientação</span> {data.eem_multimodal_estruturado.orientacao}.{' '}
                  <span className="font-bold text-slate-900">Atenção e memória</span> {data.eem_multimodal_estruturado.atencao_memoria}.{' '}
                  <span className="font-bold text-slate-900">Linguagem</span> {data.eem_multimodal_estruturado.linguagem}.{' '}
                  <span className="font-bold text-slate-900">Humor e afeto</span> {data.eem_multimodal_estruturado.humor_afeto}.{' '}
                  <span className="font-bold text-slate-900">Pensamento</span> {data.eem_multimodal_estruturado.pensamento}.{' '}
                  <span className="font-bold text-slate-900">Sensopercepção</span> {data.eem_multimodal_estruturado.sensopercepcao}.{' '}
                  <span className="font-bold text-slate-900">Juízo crítico e insight</span> {data.eem_multimodal_estruturado.juizo_insight}.{' '}
                  <span className="font-bold text-slate-900">Cognitivo global</span> {data.eem_multimodal_estruturado.cognitivo_global}.
                </div>

                <div className="mt-6 mb-12">
                   <span className="font-bold text-slate-900">HD: </span>
                   <span className="text-slate-800">
                     {data.diagnosticos_sugeridos.map(d => `${d.hipotese} (${d.cid10_sugerido})`).join(", ") || "Não informado."}
                   </span>
                </div>

                {renderSection("Conduta", data.anamnese_estruturada.conduta_terapeutica)}

              </div>
            </div>
          </div>
      ) : (
        /* MINIMALIST (ZEN) INTERFACE */
        <div className="flex-1 flex flex-col items-center justify-center p-6 z-10 animate-fade-in">
           
           {/* HEADER */}
           <h1 className="text-4xl md:text-5xl font-bold text-slate-800 mb-8 text-center tracking-tight">Seja bem-vindo à AI <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-violet-500">(White Multimodal</span></h1>
           
           {/* MODE SELECTOR */}
           <div className="flex bg-slate-200/50 p-1.5 rounded-full mb-12 shadow-inner">
             <button 
               onClick={() => setMode('TELEMEDICINE')} 
               disabled={status !== 'IDLE'}
               className={`px-6 py-2 rounded-full text-sm font-bold transition-all ${mode === 'TELEMEDICINE' ? 'bg-white shadow text-purple-600' : 'text-slate-500 hover:text-slate-700'}`}
             >
               Teleatendimento
             </button>
             <button 
                onClick={() => setMode('IN_PERSON')}
                disabled={status !== 'IDLE'}
                className={`px-6 py-2 rounded-full text-sm font-bold transition-all ${mode === 'IN_PERSON' ? 'bg-white shadow text-purple-600' : 'text-slate-500 hover:text-slate-700'}`}
             >
               Presencial
             </button>
           </div>

           {/* MAIN CIRCLE BUTTON */}
           <div className="relative mb-12 group">
              {/* Ripple Effect Rings when Recording */}
              {status === 'RECORDING' && (
                <>
                  <div className="absolute inset-0 rounded-full border-4 border-red-500/30 animate-ping" style={{ animationDuration: '2s' }}></div>
                  <div className="absolute inset-0 rounded-full border-2 border-red-500/20 animate-ping" style={{ animationDuration: '3s', animationDelay: '0.5s' }}></div>
                </>
              )}
              
              <button 
                onClick={status === 'IDLE' ? handleStartCapture : (status === 'RECORDING' ? handleStopCapture : undefined)}
                disabled={status === 'PROCESSING' || status === 'ERROR'}
                className={`
                   w-64 h-64 rounded-full flex flex-col items-center justify-center transition-all duration-500 shadow-2xl relative z-10
                   ${status === 'IDLE' ? 'bg-gradient-to-br from-cyan-500 to-purple-600 hover:scale-105 hover:shadow-purple-500/40' : ''}
                   ${status === 'RECORDING' ? 'bg-gradient-to-br from-red-500 to-red-600 scale-110 shadow-red-500/50' : ''}
                   ${status === 'PROCESSING' ? 'bg-slate-100 border-4 border-purple-500/20 cursor-wait' : ''}
                   ${status === 'ERROR' ? 'bg-red-100 border-4 border-red-500' : ''}
                `}
              >
                 {status === 'IDLE' && (
                    <>
                      <Mic size={48} className="text-white mb-2" />
                      <span className="text-white text-lg font-bold">Iniciar Consulta</span>
                    </>
                 )}

                 {status === 'RECORDING' && (
                    <>
                      <div className="flex gap-1 mb-3 h-8 items-end">
                         <div className="w-1.5 bg-white rounded-full animate-pulse h-4" style={{ animationDuration: '0.6s' }}></div>
                         <div className="w-1.5 bg-white rounded-full animate-pulse h-8" style={{ animationDuration: '0.8s' }}></div>
                         <div className="w-1.5 bg-white rounded-full animate-pulse h-5" style={{ animationDuration: '0.5s' }}></div>
                         <div className="w-1.5 bg-white rounded-full animate-pulse h-7" style={{ animationDuration: '0.7s' }}></div>
                      </div>
                      <span className="text-white text-lg font-bold">Finalizar Consulta</span>
                      <span className="text-white/80 text-sm font-mono mt-2">{formatTime(elapsedTime)}</span>
                    </>
                 )}

                 {status === 'PROCESSING' && (
                    <div className="flex flex-col items-center">
                       <div className="w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mb-3"></div>
                       <span className="text-purple-600 font-bold animate-pulse">Processando...</span>
                    </div>
                 )}

                 {status === 'ERROR' && (
                    <div className="flex flex-col items-center px-4 text-center">
                       <AlertTriangle className="text-red-500 mb-2" size={32} />
                       <span className="text-red-600 text-sm font-bold">{error}</span>
                       <span className="text-red-500 text-xs mt-2 underline" onClick={() => setStatus('IDLE')}>Tentar Novamente</span>
                    </div>
                 )}
              </button>
           </div>

           {/* PATIENT NOTES AREA */}
           <div className="w-full max-w-md">
             <div className="relative">
                <textarea 
                  value={patientNotes}
                  onChange={(e) => setPatientNotes(e.target.value)}
                  disabled={status !== 'IDLE'}
                  placeholder="Informações adicionais do paciente (Opcional)..." 
                  className="w-full bg-white/50 border border-slate-200 rounded-xl px-4 py-3 text-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:bg-white transition-all resize-none h-24 shadow-sm placeholder:text-slate-400"
                />
                <div className="absolute bottom-3 right-3 text-slate-300 pointer-events-none">
                   <PenTool size={14} />
                </div>
             </div>
           </div>

           {/* HIDDEN VIDEO PREVIEW (REQUIRED FOR CAPTURE) */}
           <video ref={videoPreviewRef} autoPlay muted className="hidden" />

        </div>
      )}

      {/* CHAT COPILOT OVERLAY */}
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


/* --- COMPONENTES VISUAIS & ESTILO DO NOVO FRONTEND --- */

const LiquidBackground = () => (
  <div className="fixed inset-0 z-0 overflow-hidden bg-slate-950 pointer-events-none">
    <div className="absolute top-[-10%] left-[-10%] w-[50vw] h-[50vw] bg-cyan-500/20 rounded-full blur-[100px] animate-pulse mix-blend-screen" style={{ animationDuration: '8s' }} />
    <div className="absolute bottom-[-10%] right-[-10%] w-[60vw] h-[60vw] bg-purple-600/20 rounded-full blur-[120px] animate-pulse mix-blend-screen" style={{ animationDuration: '12s' }} />
    <div className="absolute top-[40%] left-[30%] w-[40vw] h-[40vw] bg-pink-500/10 rounded-full blur-[90px] animate-pulse mix-blend-screen" style={{ animationDuration: '10s' }} />
    <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 brightness-100 contrast-150"></div>
  </div>
);

const PrimaryButton = ({ children, onClick, className = "", type="button", disabled=false }: any) => (
  <button 
    onClick={onClick}
    type={type}
    disabled={disabled}
    className={`relative group px-8 py-4 bg-gradient-to-r from-cyan-500 via-purple-500 to-pink-500 rounded-full font-bold text-white shadow-lg hover:shadow-cyan-500/50 transition-all duration-300 transform hover:-translate-y-1 overflow-hidden disabled:opacity-70 disabled:cursor-not-allowed ${className}`}
  >
    <div className="absolute inset-0 bg-white/20 group-hover:bg-transparent transition-colors duration-300" />
    <span className="relative flex items-center justify-center gap-2">
      {children} {!disabled && <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />}
    </span>
  </button>
);

/* --- MODAL DE VÍDEO --- */
const VideoModal = ({ isOpen, onClose }: any) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/90 backdrop-blur-md animate-fade-in">
      <button 
        onClick={onClose} 
        className="absolute top-6 right-6 text-slate-400 hover:text-white transition-colors"
      >
        <X className="w-8 h-8" />
      </button>

      <div className="w-full max-w-5xl aspect-video bg-slate-900 rounded-2xl overflow-hidden shadow-2xl border border-slate-800 relative">
        <div className="w-full h-full flex items-center justify-center text-slate-500 bg-slate-800">
           (Vídeo Demo Placeholder)
        </div>
      </div>
    </div>
  );
};

/* --- MODAL INSTITUCIONAL (A EMPRESA) --- */
const AboutModal = ({ isOpen, onClose }: any) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/90 backdrop-blur-lg animate-fade-in">
      <button 
        onClick={onClose} 
        className="absolute top-6 right-6 text-slate-400 hover:text-white transition-colors p-2 hover:bg-white/10 rounded-full"
      >
        <X className="w-8 h-8" />
      </button>

      <div className="w-full max-w-3xl bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
         <div className="p-8 border-b border-slate-800 bg-gradient-to-r from-slate-900 to-slate-800">
            <h2 className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-purple-500 mb-2">Sobre a WhiteMultimodal AI</h2>
            <p className="text-slate-400">Restaurando a alma do cuidado em saúde mental.</p>
         </div>
         
         <div className="p-8 overflow-y-auto leading-relaxed text-slate-300 text-lg space-y-6">
            <p>
              Fundada em 2025, a empresa nasceu de um encontro improvável entre um médico psiquiatra e um especialista em tecnologia da informação, inicialmente numa relação médico–paciente. Com o tempo, descobriram não apenas afinidade de visão, mas habilidades diferentes e complementares, capazes de gerar uma solução inovadora para a saúde mental.
            </p>
            <p>
              A parceria entre os fundadores mostra que a conexão humana da psiquiatria pode ultrapassar o consultório e se transformar em inovação real. A combinação entre escuta clínica e pensamento tecnológico deu origem a um princípio simples: <span className="text-white font-semibold">quando a relação humana é forte, ela pode gerar transformação.</span>
            </p>
            <p>
              Na época, a pandemia silenciosa de transtornos mentais, o aumento do burnout e a deterioração do vínculo médico-paciente, somados à explosão da telemedicina e das IAs tradicionais, criaram um cenário em que a presença humana se perdeu: consultas rápidas, telas que achatam afetos, médicos ocupados digitando e pacientes que não se sentem realmente ouvidos.
            </p>
            <p>
              Não bastava buscar uma resposta — era preciso uma revolução.
            </p>
            <p>
              A solução não seria evitar a tecnologia, mas recriá-la com um propósito humano, capaz de restaurar exatamente aquilo que ela havia apagado.
            </p>
            <div className="bg-slate-800/50 p-6 rounded-xl border-l-4 border-purple-500 my-6">
              <p className="font-medium text-white italic">
                "Nossa história começou como consulta.<br/>
                Transformou-se em parceria.<br/>
                E hoje se tornou um movimento global para restaurar a alma do cuidado em saúde mental."
              </p>
            </div>
         </div>
         
         <div className="p-6 border-t border-slate-800 bg-slate-900 flex justify-end">
            <button onClick={onClose} className="px-6 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg transition-colors font-medium">
               Fechar
            </button>
         </div>
      </div>
    </div>
  );
};

/* --- MODAL FILOSOFIA --- */
const PhilosophyModal = ({ isOpen, onClose }: any) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/90 backdrop-blur-lg animate-fade-in">
      <button 
        onClick={onClose} 
        className="absolute top-6 right-6 text-slate-400 hover:text-white transition-colors p-2 hover:bg-white/10 rounded-full"
      >
        <X className="w-8 h-8" />
      </button>

      <div className="w-full max-w-3xl bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
         <div className="p-8 border-b border-slate-800 bg-gradient-to-r from-slate-900 to-slate-800">
            <h2 className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-purple-500 mb-2">Nossa Filosofia</h2>
            <p className="text-slate-400">Tecnologia que amplifica a empatia.</p>
         </div>
         
         <div className="p-8 overflow-y-auto leading-relaxed text-slate-300 text-lg space-y-6">
            <p>
              Diante desse desafio, emerge uma nova e paradoxal filosofia, na qual a tecnologia mais avançada — a inteligência artificial — não serve para substituir, mas para amplificar a empatia. A tese central é que a IA pode restaurar o vínculo humano, redefinindo-o como a métrica principal de sucesso. Esta abordagem inverte a narrativa distópica e propõe um futuro onde a tecnologia remove barreiras em vez de criá-las.
            </p>
            <p>
              Esta nova filosofia se propõe a resolver o problema central da prática clínica moderna: a erosão da conexão humana causada pelas ferramentas que deveriam, ironicamente, nos aproximar.
            </p>
            <p>
              O princípio fundamental desta nova era é articulado em uma afirmação audaciosa e contraintuitiva:
            </p>
             <div className="bg-slate-800/50 p-6 rounded-xl border-l-4 border-cyan-500 my-6">
              <p className="font-medium text-white italic mb-2">
                "Quanto mais IA, mais humano fica o cuidado."
              </p>
              <p className="text-sm text-cyan-400">— Gabriel Capanema</p>
            </div>
            <p>
              Essa revolução tecnológica não veio de engenheiros, big techs ou laboratórios de robótica. Veio de um psiquiatra.
            </p>
            <div className="bg-slate-800/50 p-6 rounded-xl border-l-4 border-purple-500 my-6">
              <p className="font-medium text-white italic mb-2">
                "Ninguém melhor do que um psiquiatra para ensinar uma IA a cuidar das pessoas."
              </p>
              <p className="text-sm text-purple-400">— Tullio Fontana</p>
            </div>
            <p>
              Assim como a medicina, A tecnologia não é um fim em si mesma, mas um meio para uma compreensão mais profunda da experiência humana.
            </p>
            <p>
              Uma filosofia tão contraintuitiva, no entanto, seria mera retórica sem uma execução impecável.
            </p>
         </div>
         
         <div className="p-6 border-t border-slate-800 bg-slate-900 flex justify-end">
            <button onClick={onClose} className="px-6 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg transition-colors font-medium">
               Fechar
            </button>
         </div>
      </div>
    </div>
  );
};

/* --- MODAL TECNOLOGIA --- */
const TechnologyModal = ({ isOpen, onClose }: any) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/90 backdrop-blur-lg animate-fade-in">
      <button 
        onClick={onClose} 
        className="absolute top-6 right-6 text-slate-400 hover:text-white transition-colors p-2 hover:bg-white/10 rounded-full"
      >
        <X className="w-8 h-8" />
      </button>

      <div className="w-full max-w-4xl bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
         <div className="p-8 border-b border-slate-800 bg-gradient-to-r from-slate-900 to-slate-800">
            <h2 className="text-3xl font-bold text-white mb-2">WhiteMultimodal AI</h2>
            <p className="text-lg text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-purple-500 font-semibold">O Primeiro Sistema de Inteligência Clínica que Vê, Ouve e Compreende.</p>
         </div>
         
         <div className="p-8 overflow-y-auto leading-relaxed text-slate-300 space-y-8">
            <div className="text-center mb-8">
              <p className="text-xl font-medium text-white">A base, um ecossistema inteligente.</p>
              <p className="text-slate-400">Cinco IAs, Um Único Propósito</p>
            </div>

            <div className="grid gap-6">
              <div className="flex gap-4 p-4 bg-slate-800/50 rounded-xl border border-slate-700 hover:border-cyan-500/50 transition-colors">
                 <div className="w-10 h-10 bg-cyan-900/30 rounded-lg flex items-center justify-center text-cyan-400 shrink-0 font-bold">1</div>
                 <div>
                    <h3 className="text-lg font-bold text-white mb-1">IA de Visão Clínica</h3>
                    <p className="text-sm text-slate-400">Lê microexpressões faciais, variações afetivas, energia psicomotora e sinais comportamentais sutis que muitas vezes passam despercebidos pelo vídeo comum.</p>
                 </div>
              </div>

              <div className="flex gap-4 p-4 bg-slate-800/50 rounded-xl border border-slate-700 hover:border-purple-500/50 transition-colors">
                 <div className="w-10 h-10 bg-purple-900/30 rounded-lg flex items-center justify-center text-purple-400 shrink-0 font-bold">2</div>
                 <div>
                    <h3 className="text-lg font-bold text-white mb-1">IA de Voz e Prosódia</h3>
                    <p className="text-sm text-slate-400">Analisa ritmo, entonação e tensão vocal — componentes essenciais para a compreensão de quadros de depressão, ansiedade ou mania.</p>
                 </div>
              </div>

              <div className="flex gap-4 p-4 bg-slate-800/50 rounded-xl border border-slate-700 hover:border-pink-500/50 transition-colors">
                 <div className="w-10 h-10 bg-pink-900/30 rounded-lg flex items-center justify-center text-pink-400 shrink-0 font-bold">3</div>
                 <div>
                    <h3 className="text-lg font-bold text-white mb-1">IA Semântica e Narrativa Humana</h3>
                    <p className="text-sm text-slate-400">Compreende o discurso do paciente, identificando padrões, contradições, temas recorrentes e marcadores linguísticos de sofrimento psíquico.</p>
                 </div>
              </div>

              <div className="flex gap-4 p-4 bg-slate-800/50 rounded-xl border border-slate-700 hover:border-blue-500/50 transition-colors">
                 <div className="w-10 h-10 bg-blue-900/30 rounded-lg flex items-center justify-center text-blue-400 shrink-0 font-bold">4</div>
                 <div>
                    <h3 className="text-lg font-bold text-white mb-1">IA de Documentação Clínica</h3>
                    <p className="text-sm text-slate-400">Gera relatórios, prescrições e evoluções de forma automatizada, permitindo que o médico foque 100% no paciente, e não no teclado.</p>
                 </div>
              </div>

              <div className="flex gap-4 p-4 bg-slate-800/50 rounded-xl border border-slate-700 hover:border-emerald-500/50 transition-colors">
                 <div className="w-10 h-10 bg-emerald-900/30 rounded-lg flex items-center justify-center text-emerald-400 shrink-0 font-bold">5</div>
                 <div>
                    <h3 className="text-lg font-bold text-white mb-1">IA de Insight e Apoio Decisório</h3>
                    <p className="text-sm text-slate-400">Integra os sinais multimodais para oferecer uma visão mais ampla, sugerindo perguntas pertinentes e destacando pontos de atenção que merecem investigação.</p>
                 </div>
              </div>
            </div>

            <div className="text-center py-6 border-t border-slate-800 mt-6">
               <p className="text-white font-semibold mb-4">Nunca um diagnóstico automático. Sempre um apoio inteligente.</p>
               <p className="text-slate-400 text-sm">
                 Ao conectar esses pontos, a tecnologia não apenas restaura o que foi perdido, mas cria uma nova capacidade de percepção clínica, com benefícios tangíveis e quantificável para profissionais, pacientes e para o ecossistema de saúde como um todo.
               </p>
               <p className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-purple-500 font-bold text-lg mt-6">
                 A tecnologia evoluiu. Agora, ela finalmente entende o que é ser humano.
               </p>
            </div>
         </div>
         
         <div className="p-6 border-t border-slate-800 bg-slate-900 flex justify-end">
            <button onClick={onClose} className="px-6 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg transition-colors font-medium">
               Fechar
            </button>
         </div>
      </div>
    </div>
  );
};

/* --- MODAL RESULTADO (NOVO) --- */
const ResultModal = ({ isOpen, onClose }: any) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/90 backdrop-blur-lg animate-fade-in">
      <button 
        onClick={onClose} 
        className="absolute top-6 right-6 text-slate-400 hover:text-white transition-colors p-2 hover:bg-white/10 rounded-full"
      >
        <X className="w-8 h-8" />
      </button>

      <div className="w-full max-w-3xl bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
         <div className="p-8 border-b border-slate-800 bg-gradient-to-r from-slate-900 to-slate-800">
            <h2 className="text-3xl font-bold text-white mb-2">O Resultado</h2>
            <p className="text-slate-400">Para que serve toda essa complexidade?</p>
         </div>
         
         <div className="p-8 overflow-y-auto leading-relaxed text-slate-300 text-lg space-y-6">
            <p>
              A resposta redefine o propósito da tecnologia na saúde mental: para que a consulta possa voltar a ser simples. Ao delegar a coleta de dados, a análise de padrões e a burocracia para a IA, o médico finalmente recupera sua capacidade de oferecer o que realmente importa: escuta, presença e vínculo.
            </p>
            <p>
              A WhiteMultimodal AI opera como um Ecossistema de Copilotagem. Lembra-se das tarefas burocráticas que consomem até 60% da consulta?
            </p>
            <p>
              A IA de Documentação Clínica as automatiza, devolvendo esse tempo precioso ao cuidado. É como se o médico tivesse ao seu lado cinco residentes brilhantes e incansáveis, trabalhando silenciosamente para revelar o quadro completo do paciente. O objetivo nunca é o diagnóstico automático, mas sim o apoio inteligente à decisão clínica.
            </p>
            
            <div className="bg-slate-800/50 p-6 rounded-xl border-l-4 border-cyan-500 my-6">
              <h4 className="font-bold text-white mb-4">Uma nova era no cuidado:</h4>
              <ul className="space-y-3">
                  <li className="flex gap-2">
                    <span className="text-cyan-400">•</span>
                    <span>O médico não luta mais contra a tela. A tecnologia trabalha para ele, não contra ele.</span>
                  </li>
                  <li className="flex gap-2">
                    <span className="text-cyan-400">•</span>
                    <span>A consulta recupera sua profundidade semiótica e analítica. A análise é ampliada, capturando o que antes era perdido.</span>
                  </li>
                  <li className="flex gap-2">
                    <span className="text-cyan-400">•</span>
                    <span>O cuidado se torna mais personalizado e empático. Com uma visão completa, o médico pode oferecer um tratamento verdadeiramente individualizado.</span>
                  </li>
                  <li className="flex gap-2">
                    <span className="text-cyan-400">•</span>
                    <span>O vínculo humano volta a ser a principal métrica de sucesso. O ser humano retorna, definitivamente, ao centro de tudo.</span>
                  </li>
              </ul>
            </div>

            <div className="text-center pt-4">
                <p className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-purple-500 font-bold text-xl">
                 Faça parte dessa revolução!
               </p>
            </div>
         </div>
         
         <div className="p-6 border-t border-slate-800 bg-slate-900 flex justify-end">
            <button onClick={onClose} className="px-6 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg transition-colors font-medium">
               Fechar
            </button>
         </div>
      </div>
    </div>
  );
};


/* --- MODAL DE AUTH COMPLETO (COM DB E RECUPERAÇÃO) --- */
const AuthModal = ({ isOpen, onClose, defaultMode = 'login', onLoginSuccess }: any) => {
  const [mode, setMode] = useState(defaultMode); // 'login', 'register', 'forgot'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [crm, setCrm] = useState('');
  const [rqe, setRqe] = useState('');
  const [specialty, setSpecialty] = useState('');
  
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setMode(defaultMode);
    setError('');
    setSuccessMsg('');
  }, [defaultMode, isOpen]);

  const handleAuth = async (e: any) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccessMsg('');

    try {
      if (mode === 'forgot') {
        // Lógica de recuperação de senha com Firebase
        /* 
        await sendPasswordResetEmail(auth, email);
        */
        await new Promise(resolve => setTimeout(resolve, 800)); // Simulação
        setSuccessMsg("Link de recuperação enviado para o seu e-mail.");
        setLoading(false);
        return;
      }

      if (mode === 'register') {
        if (password.length < 6) throw new Error("A senha deve ter pelo menos 6 caracteres.");
        if (!crm || !specialty) throw new Error("Preencha todos os campos obrigatórios.");

        // Lógica de criação de usuário no Firebase Auth
        /*
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;
        
        // Atualiza nome no Auth
        await updateProfile(user, { displayName: name });

        // Salva perfil completo no Firestore (Banco de Dados)
        await setDoc(doc(db, "users", user.uid), {
          uid: user.uid,
          email,
          displayName: name,
          crm,
          rqe,
          specialty,
          subscriptionStatus: 'trial',
          createdAt: new Date()
        });
        */
      } else {
        // Login normal
        /* await signInWithEmailAndPassword(auth, email, password); */
      }

      // Simulação de sucesso
      await new Promise(resolve => setTimeout(resolve, 800));
      onLoginSuccess();
      onClose();

    } catch (err: any) {
      console.error(err);
      setError(err.message || "Ocorreu um erro. Verifique seus dados.");
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-slate-900 border border-slate-700 w-full max-w-md p-8 rounded-2xl shadow-2xl animate-fade-in-up overflow-y-auto max-h-[90vh]">
        <h2 className="text-2xl font-bold text-white mb-2 text-center">
          {mode === 'login' && 'Acessar Plataforma'}
          {mode === 'register' && 'Criar sua Conta'}
          {mode === 'forgot' && 'Recuperar Senha'}
        </h2>
        
        <p className="text-slate-400 text-center mb-6 text-sm">
          {mode === 'login' && 'Bem-vindo de volta, doutor.'}
          {mode === 'register' && 'Junte-se à revolução da inteligência clínica.'}
          {mode === 'forgot' && 'Digite seu e-mail para redefinir o acesso.'}
        </p>

        {error && (
          <div className="bg-red-500/10 border border-red-500/50 text-red-200 p-3 rounded-lg mb-4 text-sm text-center">
            {error}
          </div>
        )}

        {successMsg && (
          <div className="bg-green-500/10 border border-green-500/50 text-green-200 p-3 rounded-lg mb-4 text-sm text-center">
            {successMsg}
          </div>
        )}

        {!(mode === 'forgot' && successMsg) && (
          <form onSubmit={handleAuth} className="space-y-4">
            
            {mode === 'register' && (
              <>
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Nome Completo</label>
                  <input 
                    type="text" 
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-4 py-3 text-white focus:border-purple-500 focus:outline-none transition-colors"
                    placeholder="Dr. Nome Sobrenome"
                    required
                  />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase mb-1">CRM / UF</label>
                    <input 
                      type="text" 
                      value={crm}
                      onChange={(e) => setCrm(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-4 py-3 text-white focus:border-purple-500 focus:outline-none transition-colors"
                      placeholder="12345/SP"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase mb-1">RQE (Opcional)</label>
                    <input 
                      type="text" 
                      value={rqe}
                      onChange={(e) => setRqe(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-4 py-3 text-white focus:border-purple-500 focus:outline-none transition-colors"
                      placeholder="Ex: 54321"
                    />
                  </div>
                </div>

                <div>
                   <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Especialidade</label>
                   <div className="relative">
                     <select 
                        value={specialty}
                        onChange={(e) => setSpecialty(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg px-4 py-3 text-white focus:border-purple-500 focus:outline-none transition-colors appearance-none cursor-pointer"
                        required
                     >
                        <option value="" disabled>Selecione sua área</option>
                        <option value="Psiquiatria">Psiquiatria</option>
                        <option value="Residente de Psiquiatria">Residente de Psiquiatria</option>
                        <option value="Médico de Família e Comunidade">Médico de Família e Comunidade</option>
                        <option value="Clínico Geral">Clínico Geral</option>
                        <option value="Neurologia">Neurologia</option>
                        <option value="Geriatria">Geriatria</option>
                        <option value="Outras Especialidades">Outras Especialidades</option>
                     </select>
                     <ChevronRight className="w-4 h-4 text-slate-500 absolute right-3 top-1/2 transform -translate-y-1/2 rotate-90 pointer-events-none" />
                   </div>
                </div>
              </>
            )}
            
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase mb-1">E-mail Profissional</label>
              <div className="relative">
                <input 
                  type="email" 
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-4 py-3 pl-10 text-white focus:border-purple-500 focus:outline-none transition-colors"
                  placeholder="seu@email.com"
                  required
                />
                <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 transform -translate-y-1/2" />
              </div>
            </div>

            {mode !== 'forgot' && (
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Senha</label>
                <div className="relative">
                  <input 
                    type="password" 
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-4 py-3 pl-10 text-white focus:border-purple-500 focus:outline-none transition-colors"
                    placeholder="••••••••"
                    required
                  />
                  <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 transform -translate-y-1/2" />
                </div>
                {mode === 'login' && (
                  <div className="text-right mt-2">
                    <button type="button" onClick={() => setMode('forgot')} className="text-xs text-purple-400 hover:text-purple-300">
                      Esqueci minha senha
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* CHECKBOX LGPD (Apenas Cadastro) */}
            {mode === 'register' && (
              <div className="flex items-start gap-2 pt-2">
                <input type="checkbox" required className="mt-1" />
                <span className="text-xs text-slate-500">
                  Concordo com os Termos de Uso e Política de Privacidade, autorizando o processamento de dados para fins de inteligência clínica.
                </span>
              </div>
            )}

            <button 
              type="submit" 
              disabled={loading}
              className="w-full bg-gradient-to-r from-cyan-500 to-purple-500 text-white font-bold py-3 rounded-lg hover:shadow-lg hover:shadow-purple-500/25 transition-all disabled:opacity-50 disabled:cursor-wait flex items-center justify-center gap-2"
            >
              {loading && <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>}
              {mode === 'login' && 'Entrar'}
              {mode === 'register' && 'Criar Conta Gratuita'}
              {mode === 'forgot' && 'Enviar Link de Recuperação'}
            </button>
          </form>
        )}

        <div className="mt-6 text-center text-sm text-slate-500 border-t border-slate-800 pt-4">
          {mode === 'login' ? (
            <>
              Ainda não tem conta?{' '}
              <button onClick={() => setMode('register')} className="text-cyan-400 hover:text-cyan-300 font-medium">
                Cadastre-se
              </button>
            </>
          ) : (
            <>
              Já possui conta?{' '}
              <button onClick={() => setMode('login')} className="text-cyan-400 hover:text-cyan-300 font-medium">
                Fazer Login
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

/* --- DASHBOARD REAL --- */
const Dashboard = ({ user, onLogout }: any) => {
  const [activeSession, setActiveSession] = useState(false);
  const [micActive, setMicActive] = useState(true);
  const [camActive, setCamActive] = useState(true);
  const [transcripts, setTranscripts] = useState<any[]>([]);
  const [insights, setInsights] = useState<any[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [transcripts, insights]);

  return (
    <div className="flex h-screen bg-slate-950 text-slate-200 font-sans overflow-hidden">
      {/* Sidebar */}
      <aside className="w-20 lg:w-64 border-r border-slate-800 bg-slate-900/50 flex flex-col justify-between hidden md:flex">
        <div>
          <div className="h-20 flex items-center px-6 border-b border-slate-800">
             <Brain className="w-8 h-8 text-purple-500 mr-3" />
             <span className="font-bold text-lg tracking-tight hidden lg:block">
                <span className="text-white">AI</span> <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-violet-500">(White Multimodal</span>
             </span>
          </div>
          <nav className="p-4 space-y-2">
            <button className="flex items-center gap-3 w-full px-4 py-3 bg-purple-500/10 text-purple-400 rounded-lg border border-purple-500/20">
              <LayoutDashboard className="w-5 h-5" />
              <span className="hidden lg:block font-medium">Consultório</span>
            </button>
            {/* Botão Nova Consulta - Reseta a Sessão */}
            <button 
              onClick={() => setActiveSession(false)}
              className="flex items-center gap-3 w-full px-4 py-3 bg-cyan-500/10 text-cyan-400 rounded-lg border border-cyan-500/20 hover:bg-cyan-500/20 transition-all"
            >
              <PlusCircle className="w-5 h-5" />
              <span className="hidden lg:block font-bold">Nova Consulta</span>
            </button>
          </nav>
        </div>
        <div className="p-4 border-t border-slate-800">
          <div className="flex items-center gap-3 mb-4 px-2">
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-cyan-500 to-blue-500 flex items-center justify-center text-xs font-bold text-white">
              {user.displayName ? user.displayName.charAt(0) : 'D'}
            </div>
            <div className="hidden lg:block overflow-hidden">
              <p className="text-sm font-medium text-white truncate">{user.displayName || 'Doutor(a)'}</p>
              <p className="text-xs text-slate-500 truncate">{user.email || 'Acesso Beta'}</p>
              {user.subscriptionStatus === 'trial' && (
                 <span className="text-[10px] text-yellow-500 flex items-center gap-1 mt-1"><Star size={10} /> Trial Ativo</span>
              )}
            </div>
          </div>
          <button onClick={onLogout} className="flex items-center gap-2 text-red-400 hover:text-red-300 text-sm px-2">
            <LogOut className="w-4 h-4" /> <span className="hidden lg:block">Sair</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-full relative bg-slate-950">
        
        {/* Topbar Mobile */}
        <header className="h-16 border-b border-slate-800 flex items-center justify-between px-6 bg-slate-900/80 backdrop-blur-sm z-10 md:hidden">
          <Brain className="w-6 h-6 text-purple-500" />
          <button onClick={onLogout}><LogOut className="w-5 h-5 text-slate-400" /></button>
        </header>

        <div className="flex-1 p-6 flex flex-col overflow-hidden">
          
          <div className="flex-1 flex flex-col gap-4 h-full">
             {/* Área de Vídeo / Sessão */}
             <div className="flex-1 bg-black rounded-2xl relative overflow-hidden border border-slate-800 shadow-2xl group flex flex-col h-full">
                {!activeSession ? (
                  <div className="absolute inset-0 flex items-center justify-center bg-slate-900">
                    <div className="text-center">
                      <div className="w-20 h-20 bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-4">
                        <Video className="w-8 h-8 text-slate-500" />
                      </div>
                      <h3 className="text-xl text-white font-medium mb-2">Sala de Teleconsulta</h3>
                      <p className="text-slate-500 mb-6 max-w-md mx-auto">Pronto para iniciar atendimento seguro.</p>
                      <PrimaryButton onClick={() => setActiveSession(true)}>
                        Iniciar Sessão
                      </PrimaryButton>
                    </div>
                  </div>
                ) : (
                  // EMBEDDING THE MEDICAL SESSION (OLD APP) HERE
                  <div className="w-full h-full flex flex-col">
                    <MedicalSession onEndSession={() => setActiveSession(false)} />
                  </div>
                )}
             </div>
          </div>

        </div>
      </main>
    </div>
  );
};

/* --- LANDING PAGE --- */
const LandingPage = ({ onOpenAuth, onOpenVideo }: any) => {
  const [aboutOpen, setAboutOpen] = useState(false);
  const [philosophyOpen, setPhilosophyOpen] = useState(false);
  const [techOpen, setTechOpen] = useState(false);
  const [resultOpen, setResultOpen] = useState(false);

  return (
    <div className="min-h-screen font-sans text-slate-200 selection:bg-purple-500/30">
      <LiquidBackground />

      {/* NAVBAR */}
      <nav className="fixed w-full z-50 top-0 left-0 border-b border-white/5 bg-slate-950/80 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Brain className="w-8 h-8 text-transparent bg-clip-text bg-gradient-to-tr from-cyan-400 to-purple-500" />
            <span className="text-2xl font-bold tracking-tight">
               <span className="text-white">AI</span> <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-violet-500">(White Multimodal</span>
            </span>
          </div>

          {/* MENU CENTRALIZADO */}
          <div className="hidden lg:flex items-center gap-8">
            <button onClick={() => setAboutOpen(true)} className="text-sm font-medium text-slate-400 hover:text-white transition-colors cursor-pointer bg-transparent border-none">A Empresa</button>
            <button onClick={() => setPhilosophyOpen(true)} className="text-sm font-medium text-slate-400 hover:text-white transition-colors cursor-pointer bg-transparent border-none">Filosofia</button>
            <button onClick={() => setTechOpen(true)} className="text-sm font-medium text-slate-400 hover:text-white transition-colors cursor-pointer bg-transparent border-none">Tecnologia</button>
            <button onClick={() => setResultOpen(true)} className="text-sm font-medium text-slate-400 hover:text-white transition-colors cursor-pointer bg-transparent border-none">Resultado</button>
          </div>

          <div className="flex items-center gap-4">
             <button onClick={() => onOpenAuth('login')} className="text-sm font-medium text-slate-300 hover:text-white transition-colors">
               Entrar
             </button>
             <button onClick={() => onOpenAuth('register')} className="hidden md:block px-5 py-2 rounded-full bg-white/10 hover:bg-white/20 text-white text-sm font-medium transition-all border border-white/5">
               Criar Conta
             </button>
          </div>
        </div>
      </nav>

      {/* HERO SECTION */}
      <section id="tech" className="relative pt-40 pb-20 px-6 z-10 text-center max-w-5xl mx-auto">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-green-500/10 border border-green-500/20 text-green-400 text-xs font-semibold uppercase tracking-wider mb-8 animate-fade-in-down">
            <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse"></span>
            Revolução no Atendimento Psiquiátrico
        </div>

        <h1 className="text-5xl md:text-7xl font-bold text-white mb-6 tracking-tight leading-tight">
            Quando a tecnologia escuta, <br className="hidden md:block"/>
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-purple-400 to-pink-400">o cuidado volta a ter alma.</span>
        </h1>

        <p className="text-xl md:text-2xl font-semibold text-white/90 mb-4 max-w-3xl mx-auto">
           O primeiro sistema de inteligência clínica que vê, ouve e compreende o humano.
        </p>
          
        <p className="text-lg text-slate-400 max-w-2xl mx-auto mb-10 leading-relaxed">
            Atualmente, o médico escreve mais e ouve menos. A AI (White Multimodal é a ponte entre a empatia e a engenharia, devolvendo o seu tempo de estar com o paciente.
        </p>

        <div className="flex flex-col md:flex-row items-center justify-center gap-4">
            <PrimaryButton onClick={() => onOpenAuth('register')}>
              Testar o Futuro Agora
            </PrimaryButton>
            <button 
              onClick={onOpenVideo}
              className="flex items-center gap-2 px-6 py-4 rounded-full text-slate-300 hover:text-white transition-colors"
            >
              <PlayCircle className="w-5 h-5" /> Ver Ecossistema
            </button>
        </div>
      </section>

      {/* --- SEÇÃO: O PROBLEMA (HISTÓRIA) --- */}
      <section id="history" className="py-20 px-6 relative z-10 bg-slate-900/30">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl font-bold text-white mb-4">A Barreira Invisível</h2>
          <div className="flex flex-col md:flex-row items-center justify-center gap-8 mt-10">
             <div className="relative w-40 h-40 flex items-center justify-center">
                <div className="absolute inset-0 rounded-full border-4 border-slate-700"></div>
                <div className="absolute inset-0 rounded-full border-4 border-purple-500 border-t-transparent animate-spin" style={{animationDuration: '3s'}}></div>
                <span className="text-4xl font-bold text-white">60%</span>
             </div>
             <div className="text-left max-w-lg">
               <p className="text-xl text-slate-300 mb-2 font-medium">Do tempo da consulta é perdido em burocracia.</p>
               <p className="text-slate-400 text-sm mb-4">O objetivo aqui é que a tecnologia seja uma ponte e não uma barreira. Quando a tecnologia sai do centro, o humano volta para ele.</p>
               <p className="text-cyan-400 font-semibold italic text-lg">
                  "A união de tecnologia e ciência capaz de libertar o médico do teclado e resgatar a empatia na relação médico-paciente."
               </p>
             </div>
          </div>
        </div>
      </section>

      {/* --- SEÇÃO: O ECOSSISTEMA WHITE MULTIMODAL (VISUAL FLOWCHARTS) --- */}
      <section id="ecosystem" className="py-24 px-6 relative z-10 border-t border-white/5 bg-slate-900">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-20">
            <h2 className="text-4xl md:text-5xl font-bold text-white mb-6">Ver e ouvir o que a tela esconde.</h2>
            <p className="text-slate-400 max-w-2xl mx-auto text-lg">
              A AI (White Multimodal usa uma arquitetura multimodal que analisa sinais para gerar um rascunho estruturado do Exame do Estado Mental.
            </p>
          </div>

          {/* DIAGRAMA 1: ARQUITETURA MULTIMODAL */}
          <div className="flex flex-col md:flex-row items-center justify-center gap-8 md:gap-16 mb-32">
            {/* Inputs Column */}
            <div className="flex flex-col gap-8 w-full md:w-auto">
              {/* Video */}
              <div className="flex items-center gap-4 bg-slate-800/50 p-4 rounded-xl border border-slate-700">
                <div className="w-12 h-12 flex items-center justify-center bg-slate-700 rounded-lg text-white">
                  <Video size={24} />
                </div>
                <div>
                  <h4 className="text-white font-bold">Vídeo</h4>
                  <p className="text-slate-400 text-sm">Expressão facial, postura, motricidade.</p>
                </div>
              </div>
              {/* Audio */}
              <div className="flex items-center gap-4 bg-slate-800/50 p-4 rounded-xl border border-slate-700">
                <div className="w-12 h-12 flex items-center justify-center bg-slate-700 rounded-lg text-white">
                  <Waves size={24} />
                </div>
                <div>
                  <h4 className="text-white font-bold">Áudio</h4>
                  <p className="text-slate-400 text-sm">Tom, ritmo, fluência, prosódia.</p>
                </div>
              </div>
              {/* Text */}
              <div className="flex items-center gap-4 bg-slate-800/50 p-4 rounded-xl border border-slate-700">
                <div className="w-12 h-12 flex items-center justify-center bg-slate-700 rounded-lg text-white">
                  <FileText size={24} />
                </div>
                <div>
                  <h4 className="text-white font-bold">Texto</h4>
                  <p className="text-slate-400 text-sm">Conteúdo da fala, temas, coerência.</p>
                </div>
              </div>
            </div>

            {/* Arrows Visual (Hidden on mobile) */}
            <div className="hidden md:flex flex-col gap-6 justify-center items-center opacity-50">
               <div className="w-16 h-[2px] bg-gradient-to-r from-slate-600 to-slate-400 rotate-45 transform translate-y-8"></div>
               <div className="w-24 h-[2px] bg-gradient-to-r from-slate-600 to-slate-400"></div>
               <div className="w-16 h-[2px] bg-gradient-to-r from-slate-600 to-slate-400 -rotate-45 transform -translate-y-8"></div>
            </div>

            {/* Central Engine */}
            <div className="relative">
               <div className="absolute inset-0 bg-purple-500/20 blur-3xl rounded-full"></div>
               <div className="w-48 h-48 bg-slate-800 rounded-full border-2 border-purple-500/50 flex flex-col items-center justify-center relative z-10 shadow-2xl shadow-purple-900/50">
                 <Brain size={64} className="text-purple-400 mb-2" />
                 <span className="text-white font-bold text-center px-4">WhiteMultimodal Clinical Engine</span>
               </div>
            </div>
          </div>

          {/* DIVIDER */}
          <div className="w-full h-px bg-gradient-to-r from-transparent via-slate-700 to-transparent mb-24"></div>

          {/* DIAGRAMA 2: FLUXO DE VALOR */}
          <div className="text-center mb-16">
             <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">A tecnologia sai do centro.<br/>O humano volta para ele.</h2>
          </div>

          <div className="flex flex-col md:flex-row items-center justify-center gap-4 relative">
             {/* Step 1 */}
             <div className="flex flex-col items-center text-center max-w-[200px] z-10">
               <div className="w-20 h-20 bg-white text-slate-900 rounded-2xl flex items-center justify-center mb-6 shadow-xl">
                 <Users size={32} />
               </div>
               <p className="text-white font-medium mb-2">O médico foca no diálogo.</p>
             </div>

             {/* Arrow 1 */}
             <div className="hidden md:flex items-center justify-center w-32">
                <div className="h-[2px] w-full bg-slate-700"></div>
                <ChevronRight className="text-slate-500 -ml-2" />
             </div>
             <div className="md:hidden h-12 w-[2px] bg-slate-700 my-2"></div>

             {/* Step 2 */}
             <div className="flex flex-col items-center text-center max-w-[200px] z-10">
               <div className="w-20 h-20 bg-white text-slate-900 rounded-2xl flex items-center justify-center mb-6 shadow-xl">
                 <Waves size={32} />
               </div>
               <p className="text-white font-medium mb-2">A IA escuta, transcreve e organiza.</p>
             </div>

             {/* Arrow 2 */}
             <div className="hidden md:flex items-center justify-center w-32">
                <div className="h-[2px] w-full bg-slate-700"></div>
                <ChevronRight className="text-slate-500 -ml-2" />
             </div>
             <div className="md:hidden h-12 w-[2px] bg-slate-700 my-2"></div>

             {/* Step 3 */}
             <div className="flex flex-col items-center text-center max-w-[200px] z-10">
               <div className="w-20 h-20 bg-white text-slate-900 rounded-2xl flex items-center justify-center mb-6 shadow-xl relative">
                 <FileText size={32} />
                 <Sparkles size={20} className="absolute -top-2 -right-2 text-purple-500 fill-purple-500 animate-pulse" />
               </div>
               <p className="text-white font-medium mb-2">A conversa fluida vira documentação inteligente.</p>
             </div>
          </div>

        </div>
      </section>

      {/* --- SEÇÃO: VOCÊ NÃO ESTÁ SOZINHO (VISÃO) --- */}
      <section id="vision" className="py-24 px-6 relative z-10 text-center">
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-purple-900/10 to-transparent pointer-events-none" />
        <div className="max-w-4xl mx-auto">
          <div className="w-20 h-20 bg-gradient-to-tr from-cyan-500 to-purple-500 rounded-full flex items-center justify-center mx-auto mb-8 shadow-lg shadow-purple-500/30">
             <Users className="w-10 h-10 text-white" />
          </div>
          <h2 className="text-4xl md:text-5xl font-bold text-white mb-6">Colaborativo, não substitutivo.</h2>
          <p className="text-xl text-slate-300 leading-relaxed max-w-2xl mx-auto mb-8">
            Para que a tecnologia saia do centro, e o cuidado com o humano volte para ele.
          </p>
          <div className="bg-white/5 border border-white/10 p-6 rounded-2xl max-w-3xl mx-auto">
            <p className="text-lg italic text-purple-200">
               "Entendemos que o futuro da psiquiatria será colaborativo: tecnologia, médicos e pacientes caminhando juntos."
            </p>
          </div>
        </div>
      </section>

      {/* --- SEÇÃO: PRICING (ASSINATURA) --- */}
      <section id="pricing" className="py-24 px-6 relative z-10 bg-slate-900/30 border-y border-white/5">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-white mb-4">Escolha o plano ideal para a sua carreira</h2>
            <p className="text-slate-400">Invista na sua prática clínica e tenha mais tempo para o que importa.</p>
          </div>

          <div className="grid md:grid-cols-3 gap-8 items-center">
            {/* Plano Mensal - R$ 699 */}
            <div className="bg-slate-900/50 p-8 rounded-3xl border border-white/5 backdrop-blur-sm hover:border-slate-700 transition-colors">
              <h3 className="text-xl font-bold text-slate-300 mb-2">Mensal</h3>
              <div className="flex items-end gap-1 mb-6">
                <span className="text-3xl font-bold text-white">R$ 699</span>
                <span className="text-slate-500">/mês</span>
              </div>
              <ul className="space-y-4 mb-8 text-sm text-slate-400">
                <li className="flex gap-3"><Check className="w-5 h-5 text-cyan-500" /> Acesso total à IA Multimodal</li>
                <li className="flex gap-3"><Check className="w-5 h-5 text-cyan-500" /> Transcrições ilimitadas</li>
                <li className="flex gap-3"><Check className="w-5 h-5 text-cyan-500" /> Suporte por e-mail</li>
              </ul>
              <button onClick={() => onOpenAuth('register')} className="w-full py-3 rounded-xl border border-white/10 text-white font-bold hover:bg-white/5 transition-colors">
                Assinar Mensal
              </button>
            </div>

            {/* Plano Semestral - R$ 599 */}
            <div className="bg-slate-900/50 p-8 rounded-3xl border border-white/5 backdrop-blur-sm hover:border-slate-700 transition-colors order-2 md:order-2">
              <h3 className="text-xl font-bold text-slate-300 mb-2">Semestral</h3>
              <div className="flex items-end gap-1 mb-6">
                <span className="text-3xl font-bold text-white">R$ 599</span>
                <span className="text-slate-500">/mês</span>
              </div>
              <ul className="space-y-4 mb-8 text-sm text-slate-400">
                <li className="flex gap-3"><Check className="w-5 h-5 text-cyan-500" /> Acesso total à IA Multimodal</li>
                <li className="flex gap-3"><Check className="w-5 h-5 text-cyan-500" /> Transcrições ilimitadas</li>
                <li className="flex gap-3"><Check className="w-5 h-5 text-cyan-500" /> Suporte padrão</li>
              </ul>
              <button onClick={() => onOpenAuth('register')} className="w-full py-3 rounded-xl border border-white/10 text-white font-bold hover:bg-white/5 transition-colors">
                Assinar Semestral
              </button>
            </div>

            {/* Plano Anual - R$ 499 (DESTAQUE) */}
            <div className="relative bg-gradient-to-b from-slate-800 to-slate-900 p-8 rounded-3xl border border-purple-500/50 shadow-2xl shadow-purple-500/10 scale-105 z-10 order-1 md:order-3 md:-ml-4">
              <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-gradient-to-r from-purple-500 to-pink-500 text-white px-4 py-1 rounded-full text-xs font-bold uppercase tracking-wide">
                Melhor Valor
              </div>
              <h3 className="text-xl font-bold text-white mb-2">Anual</h3>
              <div className="flex items-end gap-1 mb-2">
                <span className="text-4xl font-bold text-white">R$ 499</span>
                <span className="text-slate-400 text-sm">/mês</span>
              </div>
              <p className="text-xs text-purple-300 mb-6">Cobrado anualmente (Economize R$ 2.400/ano)</p>
              
              <ul className="space-y-4 mb-8 text-sm text-slate-300">
                <li className="flex gap-3"><Star className="w-5 h-5 text-yellow-400 fill-yellow-400" /> <strong>7 Dias Grátis</strong> (Sem compromisso)</li>
                <li className="flex gap-3"><Check className="w-5 h-5 text-purple-400" /> Tudo do plano mensal</li>
                <li className="flex gap-3"><Check className="w-5 h-5 text-purple-400" /> Insights avançados de biomarcadores</li>
                <li className="flex gap-3"><Check className="w-5 h-5 text-purple-400" /> Suporte prioritário 24/7</li>
              </ul>
              <PrimaryButton onClick={() => onOpenAuth('register')} className="w-full">
                Testar 7 Dias Grátis
              </PrimaryButton>
            </div>

          </div>
        </div>
      </section>

      {/* --- CTA FINAL --- */}
      <section className="py-24 px-6 text-center z-10 relative">
        <div className="max-w-4xl mx-auto bg-gradient-to-b from-slate-900 to-slate-950 p-12 rounded-3xl border border-white/10 shadow-2xl">
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-6">
            Crie sua conta e tenha acesso à única inteligência clínica que <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-purple-400">vê, ouve e compreende</span> o paciente psiquiátrico.
          </h2>
          <p className="text-slate-400 mb-10 text-lg">
            Utilize a plataforma por <strong>7 dias grátis</strong>. Cancele quando quiser.
          </p>
          <div className="flex justify-center">
            <PrimaryButton onClick={() => onOpenAuth('register')}>
              Quero Acessar Agora
            </PrimaryButton>
          </div>
          <p className="mt-6 text-xs text-slate-600 flex items-center justify-center gap-1">
            <Lock className="w-3 h-3" /> Pagamento seguro e criptografado.
          </p>
        </div>
      </section>

      <footer className="py-12 text-center text-slate-600 text-sm relative z-10 border-t border-white/5">
        <p>&copy; 2025 AI (White Multimodal.</p>
      </footer>

      {/* MODAL INSTITUCIONAL */}
      <AboutModal isOpen={aboutOpen} onClose={() => setAboutOpen(false)} />
      
      {/* MODAL FILOSOFIA */}
      <PhilosophyModal isOpen={philosophyOpen} onClose={() => setPhilosophyOpen(false)} />
      
      {/* MODAL TECNOLOGIA */}
      <TechnologyModal isOpen={techOpen} onClose={() => setTechOpen(false)} />

      {/* MODAL RESULTADO */}
      <ResultModal isOpen={resultOpen} onClose={() => setResultOpen(false)} />
    </div>
  );
};

/* --- APP ROOT --- */
const App = () => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState('login');
  const [videoOpen, setVideoOpen] = useState(false);

  const handleLoginSuccess = () => {
    setUser(mockUser as UserProfile);
  };

  const handleLogout = () => {
    setUser(null);
  };

  if (user) {
    return <Dashboard user={user} onLogout={handleLogout} />;
  }

  return (
    <>
      <LandingPage 
        onOpenAuth={(mode: string) => {
          setAuthMode(mode);
          setAuthOpen(true);
        }} 
        onOpenVideo={() => setVideoOpen(true)}
      />
      <AuthModal 
        isOpen={authOpen} 
        onClose={() => setAuthOpen(false)} 
        defaultMode={authMode} 
        onLoginSuccess={handleLoginSuccess}
      />
      <VideoModal 
        isOpen={videoOpen} 
        onClose={() => setVideoOpen(false)} 
      />
    </>
  );
};

export default App;
