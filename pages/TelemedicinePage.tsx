
import React, { useState, useRef, useEffect } from 'react';
import { Video, Mic, MicOff, VideoOff, PhoneOff, Bot, Power, AlertCircle, Loader2, Sparkles } from 'lucide-react';
import { GoogleGenAI, Modality } from '@google/genai';

const TelemedicinePage: React.FC = () => {
  const [isCallActive, setIsCallActive] = useState(false);
  const [isLiveActive, setIsLiveActive] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [permissionError, setPermissionError] = useState<string | null>(null);
  const [audioLevel, setAudioLevel] = useState(0);
  
  const audioCtxRef = useRef<AudioContext | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const sessionRef = useRef<any>(null);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());

  const encode = (bytes: Uint8Array) => {
    let binary = '';
    const len = bytes.byteLength;
    for (let i = 0; i < len; i++) binary += String.fromCharCode(bytes[i]);
    return btoa(binary);
  };

  const decode = (base64: string) => {
    const binaryString = atob(base64);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) bytes[i] = binaryString.charCodeAt(i);
    return bytes;
  };

  const startLiveAssistant = async () => {
    setPermissionError(null);
    try {
      setIsLiveActive(true);
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      
      const inputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      } catch (err: any) {
        setIsLiveActive(false);
        setPermissionError("Microphone access blocked. Please enable permissions in browser settings.");
        return;
      }
      
      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } },
          },
          systemInstruction: 'You are an elite clinical scribe assisting a healthcare provider.'
        },
        callbacks: {
          onopen: () => {
            const source = inputCtx.createMediaStreamSource(stream);
            const processor = inputCtx.createScriptProcessor(4096, 1, 1);
            
            processor.onaudioprocess = (e) => {
              if (isMuted) return;
              const input = e.inputBuffer.getChannelData(0);
              const int16 = new Int16Array(input.length);
              for (let i = 0; i < input.length; i++) int16[i] = input[i] * 32768;
              
              const b64 = encode(new Uint8Array(int16.buffer));
              sessionPromise.then(s => {
                s.sendRealtimeInput({ media: { data: b64, mimeType: 'audio/pcm;rate=16000' } });
              });
            };
            source.connect(processor);
            processor.connect(inputCtx.destination);
          },
          onmessage: async (msg) => {
            const b64 = msg.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
            if (b64 && audioCtxRef.current) {
              const bytes = decode(b64);
              const dataInt16 = new Int16Array(bytes.buffer);
              const buffer = audioCtxRef.current.createBuffer(1, dataInt16.length, 24000);
              const channel = buffer.getChannelData(0);
              for(let i=0; i<dataInt16.length; i++) channel[i] = dataInt16[i] / 32768.0;
              
              const source = audioCtxRef.current.createBufferSource();
              source.buffer = buffer;
              source.connect(audioCtxRef.current.destination);
              
              nextStartTimeRef.current = Math.max(nextStartTimeRef.current, audioCtxRef.current.currentTime);
              source.start(nextStartTimeRef.current);
              nextStartTimeRef.current += buffer.duration;
              sourcesRef.current.add(source);
            }
          },
          onclose: () => setIsLiveActive(false),
          onerror: () => setIsLiveActive(false)
        }
      });
      sessionRef.current = await sessionPromise;
    } catch (err) {
      setIsLiveActive(false);
    }
  };

  const handleTerminate = () => {
    if(sessionRef.current) sessionRef.current.close();
    setIsCallActive(false);
    setIsLiveActive(false);
  };

  if (!isCallActive) {
    return (
      <div className="h-full flex flex-col items-center justify-center space-y-12 animate-fade-in pb-20 px-4">
        <div className="bg-white p-20 rounded-[5rem] shadow-sm border border-slate-100 text-center space-y-10">
           <Video className="h-24 w-24 text-blue-600 mx-auto" />
           <h2 className="text-6xl font-black text-slate-900 tracking-tighter uppercase">Tele-Portal</h2>
           <button onClick={() => setIsCallActive(true)} className="w-full bg-slate-900 text-white py-10 rounded-[3rem] font-black uppercase tracking-widest text-2xl">Connect Node</button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-[calc(100vh-140px)] bg-slate-900 rounded-[6rem] overflow-hidden relative shadow-2xl flex border-8 border-slate-800">
       <div className="flex-1 relative bg-slate-950 flex items-center justify-center">
          <img src="https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&q=80&w=2070" className="w-full h-full object-cover opacity-50 grayscale" alt="Feed" />
          <div className="absolute top-12 left-12 bg-rose-600 px-8 py-3 rounded-3xl text-white text-[10px] font-black uppercase tracking-[0.4em] animate-pulse">Node Active</div>
       </div>
       <div className="absolute bottom-20 left-1/2 -translate-x-1/2 flex items-center gap-10 bg-black/50 backdrop-blur-3xl px-16 py-8 rounded-[4rem] border border-white/10 z-30">
          <button onClick={() => setIsMuted(!isMuted)} className={`p-8 rounded-full ${isMuted ? 'bg-rose-600 text-white' : 'bg-white/10 text-white'}`}><Mic className="h-10 w-10"/></button>
          <button onClick={startLiveAssistant} disabled={isLiveActive} className={`px-16 py-8 rounded-[2.5rem] font-black uppercase text-xs tracking-widest flex items-center gap-6 ${isLiveActive ? 'bg-amber-500 text-slate-950' : 'bg-white/10 text-white'}`}>
            {isLiveActive ? <Loader2 className="h-8 w-8 animate-spin" /> : <Sparkles className="h-8 w-8" />} AI Assistant
          </button>
          <button onClick={handleTerminate} className="px-16 py-8 rounded-[2.5rem] bg-rose-600 text-white font-black uppercase tracking-widest text-xs">Terminate</button>
       </div>
    </div>
  );
};

export default TelemedicinePage;
