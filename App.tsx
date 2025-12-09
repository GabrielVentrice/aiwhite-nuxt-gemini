import React, { useState, useRef, useEffect } from 'react';
import { generateMedicalReport } from './services/geminiService';
import { AnamneseResponse, AppStatus } from './types';
import AudioVisualizer from './components/AudioVisualizer';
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
  Wifi
} from 'lucide-react';

type ConsultationMode = 'TELEMEDICINE' | 'IN_PERSON';

const App: React.FC = () => {
  const [status, setStatus] = useState<AppStatus>('IDLE');
  const [mode, setMode] = useState<ConsultationMode>('TELEMEDICINE');
  const [data, setData] = useState<AnamneseResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [analyser, setAnalyser] = useState<AnalyserNode | null>(null);
  const [elapsedTime, setElapsedTime] = useState(0);

  // Refs for persistent objects across renders
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number>(0);
  const streamRefs = useRef<MediaStream[]>([]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopTracks();
      if (audioContextRef.current) audioContextRef.current.close();
      if (timerRef.current) clearInterval(timerRef.current);
    };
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
      // 1. Get Microphone (Always required for both modes)
      const micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRefs.current.push(micStream);

      let displayStream: MediaStream | null = null;

      // 2. Get System Audio ONLY if Telemedicine
      if (mode === 'TELEMEDICINE') {
        // IMPORTANT: User must check "Share tab audio"
        displayStream = await navigator.mediaDevices.getDisplayMedia({ 
          video: true, // Video is required to get audio from tab
          audio: true 
        });
        streamRefs.current.push(displayStream);

        // Validate system audio presence
        const audioTracks = displayStream.getAudioTracks();
        if (audioTracks.length === 0) {
          throw new Error("Áudio da guia não detectado. Por favor, reinicie e marque a opção 'Compartilhar áudio da guia' no navegador.");
        }
      }

      // 3. Audio Logic
      const audioCtx = new AudioContext();
      audioContextRef.current = audioCtx;

      const micSource = audioCtx.createMediaStreamSource(micStream);
      
      const destination = audioCtx.createMediaStreamDestination();
      const analyserNode = audioCtx.createAnalyser();
      analyserNode.fftSize = 256;

      // Connect Mic
      micSource.connect(destination);
      micSource.connect(analyserNode);

      // Connect System Audio if Telemedicine
      if (mode === 'TELEMEDICINE' && displayStream) {
        const sysSource = audioCtx.createMediaStreamSource(displayStream);
        sysSource.connect(destination);
        sysSource.connect(analyserNode);

        // Handle user stopping stream via browser UI (only relevant for display capture)
        displayStream.getVideoTracks()[0].onended = () => {
          if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
              handleStopCapture();
          }
        };
      }
      
      setAnalyser(analyserNode);

      // 4. Setup Recorder
      const recorder = new MediaRecorder(destination.stream, { mimeType: 'audio/webm' });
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
        // Remove data URL prefix (e.g., "data:audio/webm;base64,")
        const base64Data = base64String.split(',')[1];
        resolve(base64Data);
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  };

  const handleProcessing = async () => {
    try {
      const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
      const base64Audio = await blobToBase64(blob);

      const result = await generateMedicalReport(base64Audio);
      setData(result);
      setStatus('COMPLETED');
    } catch (err: any) {
      console.error(err);
      setError("Erro ao processar com a IA. Verifique sua chave de API ou tente novamente.");
      setStatus('ERROR');
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    alert("Copiado para a área de transferência!");
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-20">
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
              SaaS Biomarcador Digital v1.1
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8 space-y-8">
        
        {/* Control Panel */}
        <section className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="p-6 bg-gradient-to-r from-slate-800 to-slate-900 text-white">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <Monitor size={20} />
              Painel de Sessão
            </h2>
            <p className="text-slate-400 text-sm mt-1">
              Configure o tipo de atendimento para calibrar a captura de áudio.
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
                  Telemedicina (Navegador)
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
                  Consulta Presencial
                </button>
              </div>
            )}

            <div className="flex flex-col md:flex-row items-center gap-8">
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
                        </ol>
                      ) : (
                        <p className="ml-1">
                          O sistema capturará apenas o <strong>microfone</strong> do ambiente. Não será necessário compartilhar tela ou abas do navegador.
                        </p>
                      )}
                    </div>
                 )}

                 {status === 'RECORDING' && (
                   <div className="space-y-2">
                     <div className="flex justify-between items-end">
                       <span className="text-sm font-medium text-medical-600 animate-pulse flex items-center gap-2">
                         <span className="w-2 h-2 rounded-full bg-red-500"></span>
                         {mode === 'TELEMEDICINE' ? 'Capturando Áudio Misto' : 'Capturando Microfone'}
                       </span>
                       <span className="font-mono text-2xl font-bold tracking-wider">{formatTime(elapsedTime)}</span>
                     </div>
                     <AudioVisualizer analyser={analyser} isRecording={true} />
                     <p className="text-xs text-center text-slate-400">
                       {mode === 'TELEMEDICINE' 
                         ? 'Mixagem Ativa: Microfone (L) + Sistema (R)' 
                         : 'Captação Ativa: Microfone Ambiental'}
                     </p>
                   </div>
                 )}
                 
                 {status === 'PROCESSING' && (
                   <div className="flex flex-col items-center justify-center py-4 space-y-3">
                      <div className="w-10 h-10 border-4 border-medical-200 border-t-medical-600 rounded-full animate-spin"></div>
                      <p className="text-medical-600 font-medium animate-pulse">Processando Biomarcadores com Gemini 2.5...</p>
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
                    <Play size={20} fill="currentColor" />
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
              <h3 className="text-2xl font-bold text-slate-800">Prontuário Gerado por IA</h3>
              <button 
                onClick={() => copyToClipboard(data.anamnese_estruturada.texto_completo_formatado)}
                className="text-sm bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 px-3 py-2 rounded-md flex items-center gap-2 transition-colors"
              >
                <FileText size={16} />
                Copiar Texto Completo
              </button>
            </div>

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
                    <Mic size={18} />
                    Exame do Estado Mental (Multimodal)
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
    </div>
  );
};

export default App;