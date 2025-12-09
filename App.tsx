import React, { useState, useRef, useEffect } from 'react';
import { generateMedicalReport, createCopilotSession } from './services/geminiService';
import { AnamneseResponse, AppStatus, ChatMessage } from './types';
import AudioVisualizer from './components/AudioVisualizer';
import { Chat } from "@google/genai";
import { 
  Mic, 
  Monitor, 
  Activity, 
  FileText, 
  AlertTriangle, 
  CheckCircle, 
  StopCircle, 
  Play,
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
  MessageSquare,
  X,
  Send,
  Stethoscope,
  Bot
} from 'lucide-react';

type ConsultationMode = 'TELEMEDICINE' | 'IN_PERSON';

const App: React.FC = () => {
  const [status, setStatus] = useState<AppStatus>('IDLE');
  const [mode, setMode] = useState<ConsultationMode>('TELEMEDICINE');
  const [data, setData] = useState<AnamneseResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [analyser, setAnalyser] = useState<AnalyserNode | null>(null);
  const [elapsedTime, setElapsedTime] = useState(0);

  // Copilot State
  const [isCopilotOpen, setIsCopilotOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [isChatLoading, setIsChatLoading] = useState(false);
  
  // Refs for persistent objects across renders
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number>(0);
  const streamRefs = useRef<MediaStream[]>([]);
  const videoPreviewRef = useRef<HTMLVideoElement>(null);
  const copilotSessionRef = useRef<Chat | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopTracks();
      if (audioContextRef.current) audioContextRef.current.close();
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  // Scroll to bottom of chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages, isCopilotOpen]);

  // Initialize Copilot only once or when reset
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

  const handleStartCapture = async () => {
    setError(null);
    setData(null);
    chunksRef.current = [];

    try {
      let displayStream: MediaStream | null = null;
      let micStream: MediaStream | null = null;
      let videoTrack: MediaStreamTrack | null = null;

      // --- 1. SOURCE CAPTURE ---
      
      if (mode === 'TELEMEDICINE') {
        // TELEMEDICINE: Get Mic (Audio) + Screen (Video+Audio)
        micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        
        // IMPORTANT: User must check "Share tab audio"
        // We strictly need video here for Visual Analysis
        displayStream = await navigator.mediaDevices.getDisplayMedia({ 
          video: true, 
          audio: true 
        });

        // Validate system audio presence
        if (displayStream.getAudioTracks().length === 0) {
          stopTracks();
          throw new Error("Áudio da guia não detectado. Reinicie e marque 'Compartilhar áudio da guia'.");
        }

        // Get the video track from the screen share
        videoTrack = displayStream.getVideoTracks()[0];
        
        streamRefs.current.push(micStream);
        streamRefs.current.push(displayStream);

      } else {
        // IN_PERSON: Get Webcam (Video) + Mic (Audio)
        // Request video for visual analysis (face/posture)
        micStream = await navigator.mediaDevices.getUserMedia({ 
          audio: true, 
          video: true 
        });
        
        videoTrack = micStream.getVideoTracks()[0];
        streamRefs.current.push(micStream);
      }

      // --- 2. AUDIO MIXING LOGIC ---
      const audioCtx = new AudioContext();
      audioContextRef.current = audioCtx;

      const micSource = audioCtx.createMediaStreamSource(micStream!);
      const destination = audioCtx.createMediaStreamDestination();
      const analyserNode = audioCtx.createAnalyser();
      analyserNode.fftSize = 256;

      // Connect Mic to Mix
      micSource.connect(destination);
      micSource.connect(analyserNode);

      // Connect System Audio if Telemedicine
      if (mode === 'TELEMEDICINE' && displayStream) {
        const sysSource = audioCtx.createMediaStreamSource(displayStream);
        sysSource.connect(destination);
        sysSource.connect(analyserNode);

        // Handle user stopping stream via browser UI
        displayStream.getVideoTracks()[0].onended = () => {
          if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
              handleStopCapture();
          }
        };
      }
      
      setAnalyser(analyserNode);

      // --- 3. STREAM COMBINATION (MIXED AUDIO + VIDEO) ---
      // We combine the mixed audio track with the captured video track
      const mixedAudioTrack = destination.stream.getAudioTracks()[0];
      
      const tracksToRecord = [mixedAudioTrack];
      if (videoTrack) {
        tracksToRecord.push(videoTrack);
      }

      const combinedStream = new MediaStream(tracksToRecord);

      // Set Preview
      if (videoPreviewRef.current && videoTrack) {
        videoPreviewRef.current.srcObject = new MediaStream([videoTrack]);
      }

      // --- 4. RECORDER SETUP ---
      // Use video/webm to capture visual data
      const mimeType = 'video/webm; codecs=vp8,opus';
      
      if (!MediaRecorder.isTypeSupported(mimeType)) {
          console.warn(`${mimeType} not supported, falling back to default`);
      }

      const recorder = new MediaRecorder(combinedStream, { 
        mimeType: MediaRecorder.isTypeSupported(mimeType) ? mimeType : 'video/webm' 
      });
      
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = handleProcessing;

      recorder.start(1000); // Collect chunks every second
      setStatus('RECORDING');
      startTimer();

    } catch (err: any) {
      console.error(err);
      setError(err.message || "Falha ao iniciar captura. Verifique permissões de câmera/microfone.");
      stopTracks();
    }
  };

  const handleStopCapture = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
    stopTimer();
    stopTracks();
    if (audioContextRef.current) {
        audioContextRef.current.suspend();
    }
    setStatus('PROCESSING');
  };

  const blobToBase64 = (blob: Blob): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        // Remove data URL prefix
        const base64Data = base64String.split(',')[1];
        resolve(base64Data);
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
      
      // Auto-open Copilot when results are ready
      setIsCopilotOpen(true);
      
      // Feed context to Copilot silently
      if (copilotSessionRef.current) {
        const contextMsg = `CONTEXTO DO PACIENTE ATUAL (Anamnese Gerada): 
        Queixa: ${result.anamnese_estruturada.queixa_principal}
        HDA: ${result.anamnese_estruturada.hda}
        Hipóteses: ${result.diagnosticos_sugeridos.map(d => d.hipotese).join(', ')}
        Síntese Multimodal: ${result.sintese_multimodal.insight_clinico_integrado}
        
        Aguardo perguntas do médico sobre este caso.`;
        
        copilotSessionRef.current.sendMessage({ message: contextMsg });
      }

    } catch (err: any) {
      console.error(err);
      setError("Erro ao processar com a IA. Verifique sua chave de API.");
      setStatus('ERROR');
    }
  };

  const handleSendMessage = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!chatInput.trim() || !copilotSessionRef.current || isChatLoading) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      text: chatInput,
      timestamp: new Date()
    };

    setChatMessages(prev => [...prev, userMsg]);
    setChatInput("");
    setIsChatLoading(true);

    try {
      const result = await copilotSessionRef.current.sendMessage({ message: userMsg.text });
      const botMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: result.text || "Desculpe, não consegui processar a resposta.",
        timestamp: new Date()
      };
      setChatMessages(prev => [...prev, botMsg]);
    } catch (error) {
      console.error("Chat error", error);
      const errorMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: "Ocorreu um erro ao conectar com o Copilot. Tente novamente.",
        timestamp: new Date()
      };
      setChatMessages(prev => [...prev, errorMsg]);
    } finally {
      setIsChatLoading(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    alert("Copiado para a área de transferência!");
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-20 relative overflow-x-hidden">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10 shadow-sm">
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
              <span>Criptografia Ponta-a-Ponta</span>
            </div>
            <div className="hidden sm:flex items-center gap-1 bg-medical-50 px-2 py-1 rounded text-medical-600 font-medium">
              SaaS Biomarcador Digital v1.3 (IA Engineer)
            </div>
          </div>
        </div>
      </header>

      <main className={`max-w-5xl mx-auto px-4 py-8 space-y-8 transition-all duration-300 ${isCopilotOpen ? 'mr-[400px]' : ''}`}>
        
        {/* Control Panel */}
        <section className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="p-6 bg-gradient-to-r from-slate-800 to-slate-900 text-white">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <Monitor size={20} />
              Painel de Sessão Multimodal
            </h2>
            <p className="text-slate-400 text-sm mt-1">
              Configure o tipo de atendimento. A IA analisará áudio (prosódia/ritmo) e vídeo (face/postura).
            </p>
          </div>
          
          <div className="p-6 flex flex-col gap-6">
            
            {/* Mode Selection */}
            {status === 'IDLE' && (
              <div className="bg-slate-50 p-1 rounded-lg flex gap-1 border border-slate-200">
                <button
                  onClick={() => setMode('TELEMEDICINE')}
                  className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-md text-sm font-medium transition-all ${
                    mode === 'TELEMEDICINE' 
                      ? 'bg-white text-medical-600 shadow-sm border border-slate-200' 
                      : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  <Wifi size={18} />
                  Telemedicina (Tela + Mic)
                </button>
                <button
                  onClick={() => setMode('IN_PERSON')}
                  className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-md text-sm font-medium transition-all ${
                    mode === 'IN_PERSON' 
                      ? 'bg-white text-medical-600 shadow-sm border border-slate-200' 
                      : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  <Users size={18} />
                  Presencial (Webcam + Mic)
                </button>
              </div>
            )}

            <div className="flex flex-col md:flex-row items-start gap-8">
              <div className="flex-1 w-full space-y-4">
                 {/* Instructions based on mode */}
                 {status === 'IDLE' && (
                    <div className={`border rounded-lg p-4 text-sm ${
                      mode === 'TELEMEDICINE' 
                        ? 'bg-yellow-50 border-yellow-100 text-yellow-800'
                        : 'bg-blue-50 border-blue-100 text-blue-800'
                    }`}>
                      <p className="font-bold flex items-center gap-2 mb-1">
                        {mode === 'TELEMEDICINE' ? <AlertTriangle size={16} /> : <CheckCircle size={16} />}
                        {mode === 'TELEMEDICINE' ? 'Instruções para Telemedicina:' : 'Instruções Presenciais:'}
                      </p>
                      {mode === 'TELEMEDICINE' ? (
                        <ol className="list-decimal list-inside space-y-1 ml-1">
                          <li>Ao clicar em "Iniciar", selecione a aba da videochamada (ex: Hapvida).</li>
                          <li><strong>É OBRIGATÓRIO marcar "Compartilhar áudio da guia"</strong>.</li>
                          <li>A IA analisará a fala do paciente (prosódia) e imagem.</li>
                        </ol>
                      ) : (
                        <p className="ml-1">
                          O sistema usará a <strong>Webcam</strong> e o <strong>Microfone</strong> para captar sinais visuais e a biometria vocal (tom, ritmo) no ambiente.
                        </p>
                      )}
                    </div>
                 )}

                 {/* Recording State UI */}
                 {status === 'RECORDING' && (
                   <div className="space-y-4">
                     <div className="flex justify-between items-end">
                       <span className="text-sm font-medium text-medical-600 animate-pulse flex items-center gap-2">
                         <span className="w-2 h-2 rounded-full bg-red-500"></span>
                         Capturando Áudio & Vídeo
                       </span>
                       <span className="font-mono text-2xl font-bold tracking-wider">{formatTime(elapsedTime)}</span>
                     </div>
                     
                     {/* Video Preview */}
                     <div className="relative aspect-video bg-black rounded-lg overflow-hidden border border-slate-300 shadow-inner group">
                        <video 
                          ref={videoPreviewRef} 
                          autoPlay 
                          muted 
                          className="w-full h-full object-cover" 
                        />
                        <div className="absolute top-2 left-2 bg-black/60 text-white text-[10px] px-2 py-1 rounded flex items-center gap-1">
                          <Eye size={10} />
                          Preview Visão Computacional
                        </div>
                     </div>

                     <AudioVisualizer analyser={analyser} isRecording={true} />
                   </div>
                 )}
                 
                 {status === 'PROCESSING' && (
                   <div className="flex flex-col items-center justify-center py-8 space-y-4">
                      <div className="w-12 h-12 border-4 border-medical-200 border-t-medical-600 rounded-full animate-spin"></div>
                      <div className="text-center">
                        <p className="text-medical-600 font-bold text-lg animate-pulse">Engenharia de Dados Multimodais...</p>
                        <p className="text-slate-500 text-sm mt-1">Cruzando Vídeo (Face) x Áudio (Prosódia) x Texto (Conteúdo)</p>
                      </div>
                   </div>
                 )}

                 {status === 'ERROR' && (
                   <div className="bg-red-50 text-red-700 p-4 rounded-lg flex items-center gap-3">
                     <AlertTriangle size={24} />
                     <div>
                       <p className="font-bold">Erro no Processamento</p>
                       <p className="text-sm">{error}</p>
                     </div>
                   </div>
                 )}
              </div>

              <div className="flex flex-col gap-3 w-full md:w-auto min-w-[200px]">
                {status === 'IDLE' || status === 'COMPLETED' || status === 'ERROR' ? (
                  <button 
                    onClick={handleStartCapture}
                    className="flex items-center justify-center gap-2 bg-medical-600 hover:bg-medical-700 text-white px-6 py-4 rounded-lg font-bold shadow transition-all hover:scale-105"
                  >
                    <Video size={20} fill="currentColor" />
                    Iniciar {mode === 'IN_PERSON' ? 'Consulta' : 'Sessão'}
                  </button>
                ) : (
                  <button 
                    onClick={handleStopCapture}
                    disabled={status === 'PROCESSING'}
                    className="flex items-center justify-center gap-2 bg-red-500 hover:bg-red-600 text-white px-6 py-4 rounded-lg font-bold shadow transition-all hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <StopCircle size={20} />
                    Finalizar & Analisar
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Results Section */}
        {data && status === 'COMPLETED' && (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
            
            {/* Header Result */}
            <div className="flex items-center justify-between">
              <h3 className="text-2xl font-bold text-slate-800">Prontuário Multimodal Gerado</h3>
              <button 
                onClick={() => copyToClipboard(data.anamnese_estruturada.texto_completo_formatado)}
                className="text-sm bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 px-3 py-2 rounded-md flex items-center gap-2 transition-colors"
              >
                <FileText size={16} />
                Copiar Texto Completo
              </button>
            </div>

            {/* NEW: Síntese Multimodal (IA Engineer) - REDESIGNED */}
            {data.sintese_multimodal && (
              <div className="bg-gradient-to-br from-indigo-900 via-purple-900 to-indigo-950 text-white p-6 rounded-xl shadow-lg border border-indigo-700 relative overflow-hidden">
                <div className="absolute top-0 right-0 p-4 opacity-10">
                  <BrainCircuit size={120} />
                </div>
                
                <div className="relative z-10">
                  <h4 className="text-lg font-semibold mb-4 flex items-center gap-2 text-indigo-300">
                    <Sparkles size={20} />
                    Síntese Multimodal (IA Engineer)
                  </h4>

                  {/* 1. MÉTICAS COMPACTAS (Header Técnico) */}
                  <div className="grid grid-cols-3 gap-3 mb-6">
                    <div className="bg-white/10 p-2.5 rounded-lg border border-white/5 backdrop-blur-sm flex flex-col items-center justify-center text-center">
                      <div className="flex items-center gap-1 text-[10px] text-indigo-200 uppercase font-bold mb-1">
                        <GitMerge size={12} />
                        Concordância
                      </div>
                      <div className={`text-base font-bold ${
                        data.sintese_multimodal.concordancia_modalidades === 'BAIXA' ? 'text-red-300' : 'text-white'
                      }`}>
                        {data.sintese_multimodal.concordancia_modalidades}
                      </div>
                    </div>

                    <div className="bg-white/10 p-2.5 rounded-lg border border-white/5 backdrop-blur-sm flex flex-col items-center justify-center text-center">
                       <div className="flex items-center gap-1 text-[10px] text-indigo-200 uppercase font-bold mb-1">
                        <Activity size={12} />
                        Padrão
                      </div>
                      <div className="text-sm font-bold text-white line-clamp-1">
                        {data.sintese_multimodal.padrao_comportamental_global}
                      </div>
                    </div>

                    <div className="bg-white/10 p-2.5 rounded-lg border border-white/5 backdrop-blur-sm flex flex-col items-center justify-center text-center">
                       <div className="flex items-center gap-1 text-[10px] text-indigo-200 uppercase font-bold mb-1">
                        <AlertTriangle size={12} />
                        Complexidade
                      </div>
                      <div className="text-base font-bold text-white">
                        {data.sintese_multimodal.nivel_complexidade_caso}
                      </div>
                    </div>
                  </div>

                  {/* 2. INSIGHT CLÍNICO INTEGRADO (Destacado) */}
                  <div className="space-y-4">
                    <div className="bg-indigo-950/50 p-5 rounded-lg border border-indigo-500/30 shadow-inner">
                      <span className="flex items-center gap-2 text-sm font-bold text-indigo-200 uppercase mb-3 border-b border-indigo-500/20 pb-2">
                        <BrainCircuit size={16} />
                        Insight Clínico Integrado (Cross-Modal)
                      </span>
                      <p className="text-indigo-50 leading-relaxed text-lg font-light italic">
                        "{data.sintese_multimodal.insight_clinico_integrado}"
                      </p>
                    </div>

                    {/* Dissonâncias */}
                    {data.sintese_multimodal.incongruencias_detectadas && data.sintese_multimodal.incongruencias_detectadas.length > 0 && (
                      <div className="bg-red-900/20 p-4 rounded-lg border border-red-500/30">
                         <span className="block text-xs font-bold text-red-300 uppercase mb-2">Dissonâncias Detectadas (Texto vs Áudio vs Vídeo)</span>
                         <ul className="list-disc list-inside space-y-1 text-sm text-red-100">
                           {data.sintese_multimodal.incongruencias_detectadas.map((inc, i) => (
                             <li key={i}>{inc}</li>
                           ))}
                         </ul>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Psicoacoustic Analysis Card (Existing) */}
            {data.analise_psicoacustica && (
              <div className="bg-slate-900 text-white p-6 rounded-xl shadow-lg border border-slate-700">
                <h4 className="text-lg font-semibold mb-6 flex items-center gap-2 text-medical-300">
                  <Volume2 size={20} />
                  Biometria Vocal Psíquica (Análise Acústica do Paciente)
                </h4>
                <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                  
                  <div className="bg-slate-800/50 p-3 rounded-lg border border-slate-700">
                    <div className="flex items-center gap-2 text-xs text-medical-300 uppercase font-bold mb-2">
                      <Activity size={14} />
                      Tom Emocional
                    </div>
                    <div className="text-sm font-medium">{data.analise_psicoacustica.tom_emocional}</div>
                  </div>

                  <div className="bg-slate-800/50 p-3 rounded-lg border border-slate-700">
                    <div className="flex items-center gap-2 text-xs text-medical-300 uppercase font-bold mb-2">
                      <Zap size={14} />
                      Ritmo/Velocidade
                    </div>
                    <div className="text-sm font-medium">{data.analise_psicoacustica.ritmo_velocidade}</div>
                  </div>

                  <div className="bg-slate-800/50 p-3 rounded-lg border border-slate-700">
                    <div className="flex items-center gap-2 text-xs text-medical-300 uppercase font-bold mb-2">
                      <Music size={14} />
                      Prosódia
                    </div>
                    <div className="text-sm font-medium">{data.analise_psicoacustica.prosodia_entonacao}</div>
                  </div>

                  <div className="bg-slate-800/50 p-3 rounded-lg border border-slate-700">
                    <div className="flex items-center gap-2 text-xs text-medical-300 uppercase font-bold mb-2">
                      <Clock size={14} />
                      Latência
                    </div>
                    <div className="text-sm font-medium">{data.analise_psicoacustica.latencia_resposta}</div>
                  </div>

                   <div className="bg-slate-800/50 p-3 rounded-lg border border-slate-700">
                    <div className="flex items-center gap-2 text-xs text-medical-300 uppercase font-bold mb-2">
                      <Monitor size={14} />
                      Fluência
                    </div>
                    <div className="text-sm font-medium">{data.analise_psicoacustica.fluencia_articulacao}</div>
                  </div>
                </div>
                <div className="mt-4 text-xs text-slate-400 border-t border-slate-800 pt-3">
                  <strong>Síntese Acústica:</strong> {data.analise_psicoacustica.observacao_clinica}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              
              {/* Coluna Principal: Anamnese */}
              <div className="lg:col-span-2 space-y-6">
                <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                  <h4 className="text-lg font-semibold text-medical-900 mb-4 pb-2 border-b border-slate-100 flex items-center gap-2">
                    <Activity size={18} />
                    Anamnese Estruturada
                  </h4>
                  <div className="space-y-4">
                    <div>
                      <span className="text-xs font-bold text-slate-500 uppercase tracking-wide">Queixa Principal</span>
                      <p className="text-slate-800 mt-1">{data.anamnese_estruturada.queixa_principal}</p>
                    </div>
                    <div>
                      <span className="text-xs font-bold text-slate-500 uppercase tracking-wide">HDA</span>
                      <p className="text-slate-800 mt-1 leading-relaxed">{data.anamnese_estruturada.hda}</p>
                    </div>
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <span className="text-xs font-bold text-slate-500 uppercase tracking-wide">Antecedentes</span>
                          <p className="text-sm text-slate-700 mt-1">{data.anamnese_estruturada.antecedentes_clinicos || "Não informado"}</p>
                        </div>
                        <div>
                          <span className="text-xs font-bold text-slate-500 uppercase tracking-wide">Hábitos</span>
                          <p className="text-sm text-slate-700 mt-1">{data.anamnese_estruturada.habitos_vida || "Não informado"}</p>
                        </div>
                     </div>
                  </div>
                </div>

                {/* Exame do Estado Mental */}
                <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                  <h4 className="text-lg font-semibold text-medical-900 mb-4 pb-2 border-b border-slate-100 flex items-center gap-2">
                    <Eye size={18} />
                    Exame do Estado Mental (Visual + Áudio)
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-y-4 gap-x-8 text-sm">
                    {Object.entries(data.eem_multimodal_estruturado).map(([key, value]) => (
                      <div key={key}>
                        <span className="font-bold text-slate-500 capitalize block mb-1">
                          {key.replace(/_/g, " ")}:
                        </span>
                        <span className="text-slate-800">{value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Coluna Lateral: Diagnósticos e Alertas */}
              <div className="space-y-6">
                
                {/* Diagnósticos */}
                <div className="bg-slate-800 text-white p-6 rounded-xl shadow-lg">
                  <h4 className="text-lg font-semibold mb-4 flex items-center gap-2">
                    <CheckCircle size={18} className="text-green-400" />
                    Hipóteses Diagnósticas
                  </h4>
                  <div className="space-y-4">
                    {data.diagnosticos_sugeridos?.map((diag, idx) => (
                      <div key={idx} className="bg-slate-700/50 p-3 rounded border border-slate-600">
                        <div className="flex justify-between items-start mb-1">
                          <span className="font-bold text-green-300">{diag.cid10_sugerido}</span>
                          <span className="text-[10px] bg-yellow-500/20 text-yellow-200 px-1.5 py-0.5 rounded border border-yellow-500/30">
                            Rascunho
                          </span>
                        </div>
                        <p className="font-medium">{diag.hipotese}</p>
                        <p className="text-xs text-slate-400 mt-2 italic">"{diag.base_evidencia}"</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Sinais de Alerta */}
                {data.sinais_alerta_multimodais?.length > 0 && (
                  <div className="bg-red-50 border border-red-100 p-6 rounded-xl shadow-sm">
                    <h4 className="text-lg font-semibold text-red-800 mb-4 flex items-center gap-2">
                      <AlertTriangle size={18} />
                      Sinais de Alerta
                    </h4>
                    <ul className="space-y-3">
                      {data.sinais_alerta_multimodais.map((alert, idx) => (
                        <li key={idx} className="flex gap-3 items-start text-sm text-red-700">
                          <div className={`mt-1 w-2 h-2 rounded-full shrink-0 ${alert.nivel === 'ALTO' ? 'bg-red-600 animate-pulse' : 'bg-orange-400'}`} />
                          <div>
                            <span className="font-bold block text-xs uppercase opacity-75">{alert.tipo} ({alert.origem})</span>
                            {alert.descricao}
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                
                {/* Documentos */}
                {data.documentos_gerados?.length > 0 && (
                   <div className="bg-white border border-slate-200 p-6 rounded-xl shadow-sm">
                      <h4 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
                        <Download size={18} />
                        Documentos Gerados
                      </h4>
                      <div className="space-y-2">
                        {data.documentos_gerados.map((doc, idx) => (
                          <button 
                            key={idx}
                            onClick={() => copyToClipboard(doc.conteudo_rascunho)}
                            className="w-full text-left p-3 rounded bg-slate-50 hover:bg-slate-100 border border-slate-200 transition-colors group"
                          >
                            <div className="flex justify-between items-center">
                              <span className="font-medium text-slate-700 text-sm group-hover:text-medical-600 transition-colors">
                                {doc.titulo}
                              </span>
                              <FileText size={14} className="text-slate-400" />
                            </div>
                            <span className="text-[10px] text-slate-400 uppercase mt-1 block">{doc.tipo.replace(/_/g, " ")}</span>
                          </button>
                        ))}
                      </div>
                   </div>
                )}

              </div>
            </div>
          </div>
        )}
      </main>

      {/* --- COPILOT FLOATING BUTTON & DRAWER --- */}
      
      {/* Floating Action Button */}
      <button 
        onClick={() => setIsCopilotOpen(true)}
        className={`fixed bottom-6 right-6 p-4 rounded-full shadow-2xl z-50 transition-all hover:scale-110 flex items-center gap-2 ${
          isCopilotOpen ? 'bg-medical-600 text-white opacity-0 pointer-events-none' : 'bg-medical-600 text-white'
        }`}
      >
        <Bot size={28} />
      </button>

      {/* Chat Drawer */}
      <div className={`fixed top-0 right-0 h-full w-[400px] bg-white shadow-2xl transform transition-transform duration-300 z-50 border-l border-slate-200 flex flex-col ${
        isCopilotOpen ? 'translate-x-0' : 'translate-x-full'
      }`}>
        
        {/* Chat Header */}
        <div className="p-4 bg-medical-600 text-white flex justify-between items-center shrink-0">
           <div className="flex items-center gap-3">
              <div className="bg-white/20 p-2 rounded-lg">
                <Stethoscope size={24} />
              </div>
              <div>
                <h3 className="font-bold">Dr. Copilot IA</h3>
                <p className="text-xs text-medical-100">Consultor Clínico Sênior</p>
              </div>
           </div>
           <button onClick={() => setIsCopilotOpen(false)} className="hover:bg-white/20 p-1 rounded transition-colors">
             <X size={24} />
           </button>
        </div>

        {/* Chat Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50">
           {chatMessages.map((msg) => (
             <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
               <div className={`max-w-[85%] rounded-lg p-3 text-sm shadow-sm ${
                 msg.role === 'user' 
                  ? 'bg-medical-600 text-white rounded-br-none' 
                  : 'bg-white text-slate-800 border border-slate-200 rounded-bl-none'
               }`}>
                 <p className="whitespace-pre-wrap leading-relaxed">{msg.text}</p>
                 <span className={`text-[10px] mt-2 block ${msg.role === 'user' ? 'text-medical-200' : 'text-slate-400'}`}>
                   {msg.timestamp.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                 </span>
               </div>
             </div>
           ))}
           {isChatLoading && (
             <div className="flex justify-start">
               <div className="bg-white p-3 rounded-lg rounded-bl-none border border-slate-200 shadow-sm flex items-center gap-2">
                 <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{animationDelay: '0ms'}}></div>
                 <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{animationDelay: '150ms'}}></div>
                 <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{animationDelay: '300ms'}}></div>
               </div>
             </div>
           )}
           <div ref={chatEndRef} />
        </div>

        {/* Input Area */}
        <form onSubmit={handleSendMessage} className="p-4 bg-white border-t border-slate-200 shrink-0">
          <div className="relative">
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Discuta o caso, doses, ou diagnósticos..."
              className="w-full bg-slate-100 border border-slate-300 rounded-full pl-4 pr-12 py-3 focus:outline-none focus:ring-2 focus:ring-medical-500 text-sm"
              disabled={isChatLoading}
            />
            <button 
              type="submit" 
              disabled={!chatInput.trim() || isChatLoading}
              className="absolute right-2 top-2 p-1.5 bg-medical-600 text-white rounded-full hover:bg-medical-700 disabled:opacity-50 transition-colors"
            >
              <Send size={18} />
            </button>
          </div>
          <p className="text-[10px] text-center text-slate-400 mt-2">
            A IA pode cometer erros. Verifique informações médicas críticas.
          </p>
        </form>
      </div>

    </div>
  );
};

export default App;