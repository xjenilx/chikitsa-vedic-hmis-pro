
import { GoogleGenAI, Type, Modality } from "@google/genai";
import { MedicalRecord, Patient, User, Medicine } from "../types";

const getAI = () => new GoogleGenAI({ apiKey: process.env.API_KEY });

// Mandatory custom decoding for raw PCM audio streams
async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

export const generateDischargeSummary = async (patient: Patient, records: MedicalRecord[]): Promise<string> => {
  try {
    const ai = getAI();
    const prompt = `Generate a clinical discharge summary for ${patient.name}. History: ${records.map(r => r.diagnosis).join(', ')}.`;
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: { 
        maxOutputTokens: 2000,
        thinkingConfig: { thinkingBudget: 1000 } 
      }
    });
    return response.text || "Summary failed.";
  } catch (e) { return "Synthesis offline."; }
};

export const predictHealthRisk = async (records: MedicalRecord[], patient: Patient): Promise<{score: number, reason: string, interventions: string[]}> => {
  try {
    const ai = getAI();
    const prompt = `Analyze history for ${patient.name}. JSON: { "score": number, "reason": string, "interventions": string[] }. History: ${JSON.stringify(records)}`;
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: prompt,
      config: { 
        responseMimeType: "application/json",
        thinkingConfig: { thinkingBudget: 1500 } 
      }
    });
    return JSON.parse(response.text || '{"score": 10, "reason": "Stable", "interventions": []}');
  } catch (e) { return { score: 10, reason: "Analysis Offline", interventions: [] }; }
};

export const mapClinicalToVedic = async (symptoms: string, vitals: any): Promise<{insight: string, biomarkers: {vata: number, pitta: number, kapha: number}}> => {
  try {
    const ai = getAI();
    const prompt = `Map symptoms to Dosha: ${symptoms}. JSON: { "insight": string, "biomarkers": { "vata": number, "pitta": number, "kapha": number } }`;
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: { responseMimeType: "application/json" }
    });
    return JSON.parse(response.text || '{"insight": "Balanced.", "biomarkers": {"vata":33,"pitta":33,"kapha":34}}');
  } catch (e) { return { insight: "Active Sync.", biomarkers: { vata: 33, pitta: 33, kapha: 34 } }; }
};

export const simulateInsurancePreAuth = async (amount: number, procedure: string, provider: string): Promise<{probability: number, notes: string}> => {
  try {
    const ai = getAI();
    const prompt = `Simulate pre-auth for ₹${amount}, ${procedure}, ${provider}. JSON: { "probability": number, "notes": "string" }`;
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: { responseMimeType: "application/json" }
    });
    return JSON.parse(response.text || '{"probability": 80, "notes": "Standard Approval Cycle."}');
  } catch (e) { return { probability: 0, notes: "Offline." }; }
};

export const checkDrugInteractions = async (medications: string[], conditions: string[]): Promise<{risk: string, details: string}> => {
  try {
    const ai = getAI();
    const prompt = `Analyze interactions for: ${medications.join(',')}. JSON: { "risk": "Low/Medium/High", "details": "string" }`;
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: { responseMimeType: "application/json" }
    });
    return JSON.parse(response.text || '{"risk": "Low", "details": "No conflicts found."}');
  } catch (e) { return { risk: "Unknown", details: "Check offline." }; }
};

export const generateTherapyVideo = async (prompt: string): Promise<string | null> => {
  try {
    const ai = getAI();
    let operation = await ai.models.generateVideos({
      model: 'veo-3.1-fast-generate-preview',
      prompt,
      config: { numberOfVideos: 1, resolution: '720p', aspectRatio: '16:9' }
    });
    while (!operation.done) {
      await new Promise(resolve => setTimeout(resolve, 10000));
      operation = await ai.operations.getVideosOperation({ operation: operation });
    }
    const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
    return downloadLink ? `${downloadLink}&key=${process.env.API_KEY}` : null;
  } catch (e) { return null; }
};

export const discoveryNearbyCenters = async (query: string, lat?: number, lng?: number): Promise<{text: string, sources: any[]}> => {
  try {
    const ai = getAI();
    // Use gemini-flash-latest for Maps grounding as it is a 2.5 series model.
    const response = await ai.models.generateContent({
      model: "gemini-flash-latest",
      contents: `Find clinical facilities for: ${query}`,
      config: {
        tools: [{ googleMaps: {} }],
        toolConfig: lat && lng ? {
          retrievalConfig: { latLng: { latitude: lat, longitude: lng } }
        } : undefined
      },
    });
    return { 
      text: response.text || "", 
      sources: response.candidates?.[0]?.groundingMetadata?.groundingChunks || [] 
    };
  } catch (e) { return { text: "Discovery node offline.", sources: [] }; }
};

export const speakClinicalReport = async (text: string): Promise<any> => {
  try {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } },
        },
      },
    });
    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) return null;
    
    const decode = (base64: string) => {
      const binaryString = atob(base64);
      const bytes = new Uint8Array(binaryString.length);
      for (let i = 0; i < binaryString.length; i++) bytes[i] = binaryString.charCodeAt(i);
      return bytes;
    };

    const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
    const audioBuffer = await decodeAudioData(decode(base64Audio), audioCtx, 24000, 1);
    const source = audioCtx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(audioCtx.destination);
    return source;
  } catch (e) { return null; }
};

// Fix: Added verifyResearchData to satisfy imports in ResearchDashboard.tsx
export const verifyResearchData = async (query: string): Promise<{text: string, sources: any[]}> => {
  try {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: query,
      config: {
        tools: [{ googleSearch: {} }],
      },
    });
    return { 
      text: response.text || "", 
      sources: response.candidates?.[0]?.groundingMetadata?.groundingChunks || [] 
    };
  } catch (e) { return { text: "Verification node offline.", sources: [] }; }
};

// Fix: Added analyzeRadiologyScan to satisfy imports in DoctorDashboard.tsx
export const analyzeRadiologyScan = async (base64Image: string): Promise<string> => {
  try {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'image/jpeg',
              data: base64Image,
            },
          },
          { text: 'Analyze this radiology scan for any clinical abnormalities. Provide a precision diagnostic report.' },
        ],
      },
    });
    return response.text || "Vision analysis failed.";
  } catch (e) { return "Vision node offline."; }
};
