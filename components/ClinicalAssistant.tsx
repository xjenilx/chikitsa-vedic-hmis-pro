/**
 * ClinicalAssistant — Role-Aware Hospital AI Panel
 *
 * A professional clinical decision support assistant. Replaces the
 * "Lite" chatbot with a real hospital-grade tool that:
 *   • Adapts its quick-actions to the logged-in role
 *   • Injects live patient / EMR / inventory context into every AI call
 *   • Uses structured Gemini prompts for clinical tasks (not generic chat)
 *   • Shows results in clearly labelled medical panels, not conversation bubbles
 *   • Supports free-text clinical queries as a secondary mode
 */

import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Stethoscope, X, Send, Sparkles, Loader2, ChevronDown, ChevronUp,
  AlertTriangle, FileText, Pill, Activity, Users, ShieldCheck,
  ClipboardList, Zap, BrainCircuit, TrendingUp, RefreshCw,
  CheckCircle2, Info,
} from 'lucide-react';
import { GoogleGenAI } from '@google/genai';
import { User, Role } from '../types';
import {
  getPatients, getEMR, getInventory, getAppointments,
  getBeds, getBloodStock, getLabTests,
} from '../services/mockDatabase';
import {
  predictHealthRisk, checkDrugInteractions, mapClinicalToVedic,
} from '../services/geminiService';

interface Props {
  currentUser: User;
  onNavigate: (tab: string) => void;
}

interface QuickAction {
  id: string;
  label: string;
  icon: React.ElementType;
  color: string;
  handler: () => Promise<string>;
}

interface Message {
  id: string;
  role: 'assistant' | 'user';
  content: string;
  type?: 'clinical' | 'alert' | 'info' | 'success' | 'general';
  loading?: boolean;
}

const MODEL = 'gemini-2.0-flash-exp';

const getAI = () => new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

/** Build a compact clinical context string for the current state of the hospital */
function buildContext(role: string): string {
  const patients = getPatients();
  const emr = getEMR();
  const beds = getBeds();
  const inventory = getInventory();
  const labTests = getLabTests();
  const bloodStock = getBloodStock();
  const appointments = getAppointments();

  const occupiedBeds = beds.filter(b => b.status === 'Occupied').length;
  const alertBeds = beds.filter(b => b.vitalsAlert).length;
  const lowStock = inventory.filter(m => m.stock <= m.minStockLevel);
  const pendingLabs = labTests.filter(t => t.status !== 'Completed').length;
  const criticalBlood = bloodStock.filter(b => b.units < 5);
  const pendingApts = appointments.filter(a => a.status === 'Scheduled').length;

  const lines = [
    `Role: ${role}`,
    `Patients: ${patients.length} registered, ${patients.filter(p => p.type === 'IPD').length} IPD`,
    `Beds: ${occupiedBeds}/${beds.length} occupied${alertBeds > 0 ? `, ${alertBeds} VITALS ALERT` : ''}`,
    `Appointments: ${pendingApts} pending today`,
    `Lab tests: ${pendingLabs} pending results`,
    `Blood stock: ${criticalBlood.length > 0 ? criticalBlood.map(b => `${b.group} CRITICAL (${b.units}u)`).join(', ') : 'adequate'}`,
    `Low stock medicines: ${lowStock.length > 0 ? lowStock.map(m => m.name).join(', ') : 'none'}`,
  ];
  return lines.join('\n');
}

/** Role-scoped quick actions */
function getQuickActions(role: string): QuickAction[] {
  const patients = getPatients();
  const emr = getEMR();

  const doctorActions: QuickAction[] = [
    {
      id: 'risk-summary',
      label: 'Patient Risk Summary',
      icon: TrendingUp,
      color: 'bg-blue-50 text-blue-700 hover:bg-blue-100',
      handler: async () => {
        const ipd = patients.filter(p => p.type === 'IPD');
        if (!ipd.length) return 'No inpatients currently admitted.';
        const results = await Promise.all(
          ipd.slice(0, 3).map(async p => {
            const history = emr.filter(r => r.patientId === p.id);
            const risk = await predictHealthRisk(history, p);
            return `**${p.name}** (${p.age}y) — Risk ${risk.score}%: ${risk.reason}`;
          })
        );
        return `**Inpatient Risk Overview**\n\n${results.join('\n')}`;
      },
    },
    {
      id: 'drug-check',
      label: 'Drug Interaction Check',
      icon: Pill,
      color: 'bg-amber-50 text-amber-700 hover:bg-amber-100',
      handler: async () => {
        const rxMeds = emr.flatMap(r => r.prescription ? [r.prescription.split(' ')[0]] : []);
        const uniqueMeds = [...new Set(rxMeds)].slice(0, 6);
        if (!uniqueMeds.length) return 'No active prescriptions found in EMR.';
        const result = await checkDrugInteractions(uniqueMeds, []);
        return `**Drug Interaction Analysis**\nMedications checked: ${uniqueMeds.join(', ')}\n\nRisk Level: **${result.risk}**\n${result.details}`;
      },
    },
    {
      id: 'vedic-mapping',
      label: 'Vedic Biomarker Analysis',
      icon: BrainCircuit,
      color: 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100',
      handler: async () => {
        const p = patients[0];
        if (!p) return 'No patients found.';
        const history = emr.filter(r => r.patientId === p.id);
        const symptoms = history.map(r => r.symptoms || r.diagnosis).join(', ') || 'General assessment';
        const result = await mapClinicalToVedic(symptoms, {});
        return `**Vedic Biomarker Analysis — ${p.name}**\n\n${result.insight}\n\nDosha Profile: Vata ${result.biomarkers.vata}% · Pitta ${result.biomarkers.pitta}% · Kapha ${result.biomarkers.kapha}%`;
      },
    },
    {
      id: 'ward-brief',
      label: 'Ward Status Brief',
      icon: ClipboardList,
      color: 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100',
      handler: async () => {
        const ctx = buildContext('Doctor');
        const ai = getAI();
        const res = await ai.models.generateContent({
          model: MODEL,
          contents: `You are a senior hospital physician AI assistant. Based on this current ward data, give a concise clinical morning brief in 4-5 bullet points highlighting what requires immediate attention:\n\n${ctx}`,
        });
        return `**Ward Morning Brief**\n\n${res.text || 'Unable to generate brief.'}`;
      },
    },
  ];

  const adminActions: QuickAction[] = [
    {
      id: 'hospital-pulse',
      label: 'Hospital Pulse Report',
      icon: Activity,
      color: 'bg-blue-50 text-blue-700 hover:bg-blue-100',
      handler: async () => {
        const ctx = buildContext('Admin');
        const ai = getAI();
        const res = await ai.models.generateContent({
          model: MODEL,
          contents: `You are a hospital operations AI. Analyse this real-time hospital data and provide a concise executive dashboard summary with key performance indicators, risks, and 3 actionable recommendations:\n\n${ctx}`,
        });
        return `**Executive Hospital Pulse**\n\n${res.text || 'Analysis unavailable.'}`;
      },
    },
    {
      id: 'resource-forecast',
      label: 'Resource Forecast',
      icon: TrendingUp,
      color: 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100',
      handler: async () => {
        const ctx = buildContext('Admin');
        const ai = getAI();
        const res = await ai.models.generateContent({
          model: MODEL,
          contents: `You are a hospital resource planning AI. Based on the current operational data below, forecast potential resource shortages in the next 24-48 hours and suggest proactive measures:\n\n${ctx}`,
        });
        return `**Resource Forecast (24-48h)**\n\n${res.text || 'Forecast unavailable.'}`;
      },
    },
    {
      id: 'critical-alerts',
      label: 'Critical Alerts Summary',
      icon: AlertTriangle,
      color: 'bg-rose-50 text-rose-700 hover:bg-rose-100',
      handler: async () => {
        const beds = getBeds();
        const bloodStock = getBloodStock();
        const inventory = getInventory();
        const alertBeds = beds.filter(b => b.vitalsAlert);
        const critBlood = bloodStock.filter(b => b.units < 5);
        const lowStock = inventory.filter(m => m.stock <= m.minStockLevel);
        const alerts = [
          ...alertBeds.map(b => `🚨 Vitals alert: Bed ${b.number} (${b.patientName})`),
          ...critBlood.map(b => `🩸 Critical blood: ${b.group} — only ${b.units} units`),
          ...lowStock.map(m => `💊 Low stock: ${m.name} — ${m.stock}/${m.minStockLevel} units`),
        ];
        if (!alerts.length) return '✅ No critical alerts at this time. All systems normal.';
        return `**Active Critical Alerts (${alerts.length})**\n\n${alerts.join('\n')}`;
      },
    },
    {
      id: 'staffing-brief',
      label: 'Staffing Status',
      icon: Users,
      color: 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100',
      handler: async () => {
        const ctx = buildContext('Admin');
        const ai = getAI();
        const res = await ai.models.generateContent({
          model: MODEL,
          contents: `You are a hospital HR AI. Based on the current census and staffing data, evaluate if current staffing levels are adequate, identify any gaps, and suggest immediate actions:\n\n${ctx}`,
        });
        return `**Staffing Assessment**\n\n${res.text || 'Assessment unavailable.'}`;
      },
    },
  ];

  const pharmacistActions: QuickAction[] = [
    {
      id: 'low-stock',
      label: 'Stock Alert Report',
      icon: AlertTriangle,
      color: 'bg-rose-50 text-rose-700 hover:bg-rose-100',
      handler: async () => {
        const inventory = getInventory();
        const low = inventory.filter(m => m.stock <= m.minStockLevel);
        const expiring = inventory.filter(m => {
          const days = (new Date(m.expiryDate).getTime() - Date.now()) / 86400000;
          return days <= 30;
        });
        if (!low.length && !expiring.length) return '✅ All medicines are adequately stocked and within expiry.';
        const lines = [
          low.length ? `**Low Stock (${low.length}):**\n${low.map(m => `• ${m.name}: ${m.stock} units (min ${m.minStockLevel})`).join('\n')}` : '',
          expiring.length ? `\n**Expiring within 30 days (${expiring.length}):**\n${expiring.map(m => `• ${m.name}: expires ${m.expiryDate}`).join('\n')}` : '',
        ].filter(Boolean);
        return lines.join('\n');
      },
    },
    {
      id: 'rx-interaction-scan',
      label: 'Prescription Interaction Scan',
      icon: Pill,
      color: 'bg-amber-50 text-amber-700 hover:bg-amber-100',
      handler: async () => {
        const emrAll = getEMR();
        const meds = emrAll.flatMap(r => r.prescription ? [r.prescription.split(' ')[0]] : []).filter(Boolean);
        const unique = [...new Set(meds)].slice(0, 8);
        if (!unique.length) return 'No active prescriptions in the EMR to analyse.';
        const result = await checkDrugInteractions(unique, []);
        return `**Active Prescription Interaction Scan**\n\nDrugs analysed: ${unique.join(', ')}\n\nRisk: **${result.risk}**\n${result.details}`;
      },
    },
    {
      id: 'procurement-ai',
      label: 'AI Procurement Advice',
      icon: TrendingUp,
      color: 'bg-blue-50 text-blue-700 hover:bg-blue-100',
      handler: async () => {
        const inventory = getInventory();
        const ctx = inventory.map(m => `${m.name}: ${m.stock} units, min ${m.minStockLevel}, expires ${m.expiryDate}`).join('\n');
        const ai = getAI();
        const res = await ai.models.generateContent({
          model: MODEL,
          contents: `You are a hospital pharmacy AI. Based on current inventory, generate a prioritised procurement recommendation list with quantities to order:\n\n${ctx}`,
        });
        return `**AI Procurement Recommendations**\n\n${res.text || 'Recommendations unavailable.'}`;
      },
    },
  ];

  const receptionActions: QuickAction[] = [
    {
      id: 'bed-availability',
      label: 'Bed Availability',
      icon: Activity,
      color: 'bg-blue-50 text-blue-700 hover:bg-blue-100',
      handler: async () => {
        const beds = getBeds();
        const byDept: Record<string, { total: number; available: number }> = {};
        beds.forEach(b => {
          if (!byDept[b.department]) byDept[b.department] = { total: 0, available: 0 };
          byDept[b.department].total++;
          if (b.status === 'Available') byDept[b.department].available++;
        });
        const lines = Object.entries(byDept).map(([d, v]) => `• ${d}: ${v.available}/${v.total} available`);
        return `**Live Bed Availability**\n\n${lines.join('\n')}`;
      },
    },
    {
      id: 'today-schedule',
      label: "Today's Appointments",
      icon: ClipboardList,
      color: 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100',
      handler: async () => {
        const apts = getAppointments().filter(a => a.status === 'Scheduled');
        if (!apts.length) return 'No scheduled appointments at this time.';
        const lines = apts.map(a => `• ${a.time} — ${a.patientName} (${a.priority})`);
        return `**Pending Appointments (${apts.length})**\n\n${lines.join('\n')}`;
      },
    },
  ];

  const nurseActions: QuickAction[] = [
    {
      id: 'vitals-alerts',
      label: 'Vitals Alert Scan',
      icon: AlertTriangle,
      color: 'bg-rose-50 text-rose-700 hover:bg-rose-100',
      handler: async () => {
        const beds = getBeds().filter(b => b.vitalsAlert);
        if (!beds.length) return '✅ No vitals alerts. All monitored patients are stable.';
        const lines = beds.map(b => `🚨 Bed ${b.number} — ${b.patientName} (${b.department}) — VITALS ALERT`);
        return `**Active Vitals Alerts (${beds.length})**\n\n${lines.join('\n')}\n\nAssign nursing staff immediately.`;
      },
    },
    {
      id: 'pending-labs',
      label: 'Pending Lab Samples',
      icon: FileText,
      color: 'bg-blue-50 text-blue-700 hover:bg-blue-100',
      handler: async () => {
        const labs = getLabTests().filter(t => t.status !== 'Completed');
        if (!labs.length) return '✅ All lab samples have been processed.';
        const lines = labs.map(t => `• ${t.testName} — ${t.patientName} [${t.status}]`);
        return `**Pending Lab Samples (${labs.length})**\n\n${lines.join('\n')}`;
      },
    },
  ];

  const patientActions: QuickAction[] = [
    {
      id: 'my-health',
      label: 'My Health Summary',
      icon: Activity,
      color: 'bg-blue-50 text-blue-700 hover:bg-blue-100',
      handler: async () => {
        const records = emr.slice(0, 3);
        if (!records.length) return 'No medical records found in your vault yet.';
        const lines = records.map(r => `• ${r.date}: ${r.diagnosis} — ${r.prescription}`);
        return `**Your Recent Medical History**\n\n${lines.join('\n')}\n\nFor a full report, visit your Medical Vault.`;
      },
    },
    {
      id: 'wellness-tips',
      label: 'Wellness Guidance',
      icon: Zap,
      color: 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100',
      handler: async () => {
        const records = emr.slice(0, 2);
        const condition = records[0]?.diagnosis || 'general wellness';
        const ai = getAI();
        const res = await ai.models.generateContent({
          model: MODEL,
          contents: `You are a compassionate hospital wellness AI. The patient's recent condition: ${condition}. Provide 5 practical, evidence-based wellness tips personalised to their condition. Be warm, clear, and non-alarmist.`,
        });
        return `**Personalised Wellness Guidance**\n\n${res.text || 'Guidance unavailable.'}`;
      },
    },
  ];

  const roleMap: Record<string, QuickAction[]> = {
    [Role.DOCTOR]: doctorActions,
    [Role.ADMIN]: adminActions,
    [Role.PHARMACIST]: pharmacistActions,
    [Role.RECEPTIONIST]: receptionActions,
    [Role.NURSE]: nurseActions,
    [Role.PATIENT]: patientActions,
  };

  return roleMap[role] ?? adminActions;
}

/** Format raw markdown-ish text into readable JSX */
function formatContent(text: string): React.ReactNode {
  const lines = text.split('\n');
  return (
    <div className="space-y-2">
      {lines.map((line, i) => {
        if (!line.trim()) return <div key={i} className="h-1" />;
        if (line.startsWith('**') && line.endsWith('**') && !line.slice(2, -2).includes('**')) {
          return <p key={i} className="font-black text-slate-900 text-sm uppercase tracking-widest mt-3">{line.slice(2, -2)}</p>;
        }
        const formatted = line.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
        return <p key={i} className="text-slate-700 text-sm leading-relaxed font-medium" dangerouslySetInnerHTML={{ __html: formatted }} />;
      })}
    </div>
  );
}

const MSG_STYLES: Record<string, string> = {
  clinical: 'bg-blue-50 border-blue-100',
  alert: 'bg-rose-50 border-rose-100',
  info: 'bg-slate-50 border-slate-100',
  success: 'bg-emerald-50 border-emerald-100',
  general: 'bg-white border-slate-100',
};

const ROLE_LABELS: Record<string, { title: string; subtitle: string }> = {
  [Role.DOCTOR]: { title: 'Clinical AI', subtitle: 'Diagnostic support, risk analysis & Vedic integration' },
  [Role.ADMIN]: { title: 'Hospital AI', subtitle: 'Operations intelligence, forecasting & resource management' },
  [Role.PHARMACIST]: { title: 'Pharmacy AI', subtitle: 'Drug safety, procurement & inventory intelligence' },
  [Role.RECEPTIONIST]: { title: 'Reception AI', subtitle: 'Bed management, scheduling & patient flow' },
  [Role.NURSE]: { title: 'Ward AI', subtitle: 'Vitals monitoring, task prioritisation & care coordination' },
  [Role.PATIENT]: { title: 'Health AI', subtitle: 'Your personal wellness guide & medical companion' },
};

const ClinicalAssistant: React.FC<Props> = ({ currentUser, onNavigate }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const quickActions = getQuickActions(currentUser.role);
  const roleLabel = ROLE_LABELS[currentUser.role] ?? { title: 'Clinical AI', subtitle: 'Hospital intelligence' };

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, isLoading]);

  useEffect(() => {
    if (isOpen && messages.length === 0) {
      // Welcome message on first open
      setMessages([{
        id: 'welcome',
        role: 'assistant',
        type: 'info',
        content: `Welcome, ${currentUser.name.split(' ')[0]}. I am your ${roleLabel.title} — powered by Gemini. I have live access to current hospital data: beds, patients, inventory, labs, and scheduling.\n\nSelect a quick action below or type a clinical question.`,
      }]);
    }
  }, [isOpen]);

  const runAction = useCallback(async (action: QuickAction) => {
    setIsLoading(true);
    setMessages(prev => [...prev, {
      id: `q-${action.id}`,
      role: 'user',
      type: 'general',
      content: action.label,
    }]);
    try {
      const result = await action.handler();
      setMessages(prev => [...prev, {
        id: `r-${action.id}-${Date.now()}`,
        role: 'assistant',
        type: 'clinical',
        content: result,
      }]);
    } catch {
      setMessages(prev => [...prev, {
        id: `err-${Date.now()}`,
        role: 'assistant',
        type: 'alert',
        content: 'AI service temporarily unavailable. Please try again or check your API key.',
      }]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;
    const q = input.trim();
    setInput('');
    setMessages(prev => [...prev, { id: `u-${Date.now()}`, role: 'user', type: 'general', content: q }]);
    setIsLoading(true);
    try {
      const ctx = buildContext(currentUser.role);
      const ai = getAI();
      const systemInstruction = `You are a professional hospital AI assistant for a ${currentUser.role} at Chikitsa Vedic HMIS Hospital. You have access to current hospital operational data. Be concise, clinically accurate, and professional. Never speculate beyond the data provided. If asked about specific patients, provide evidence-based guidance. For emergencies, always advise immediate action.\n\nCurrent hospital data:\n${ctx}`;
      const res = await ai.models.generateContent({
        model: MODEL,
        contents: q,
        config: { systemInstruction },
      });
      setMessages(prev => [...prev, {
        id: `a-${Date.now()}`,
        role: 'assistant',
        type: 'general',
        content: res.text || 'No response generated.',
      }]);
    } catch {
      setMessages(prev => [...prev, {
        id: `err-${Date.now()}`,
        role: 'assistant',
        type: 'alert',
        content: 'AI service unavailable. Please check API key configuration.',
      }]);
    } finally {
      setIsLoading(false);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  };

  const clearChat = () => { setMessages([]); };

  return (
    <>
      {/* FAB trigger */}
      <button
        onClick={() => setIsOpen(o => !o)}
        className={`fixed bottom-6 right-6 z-[160] h-16 w-16 rounded-2xl shadow-2xl flex items-center justify-center transition-all duration-300 hover:scale-105 ${isOpen ? 'bg-slate-900 rotate-45' : 'bg-gradient-to-br from-blue-600 to-indigo-700'}`}
        title="Clinical AI Assistant"
      >
        {isOpen ? <X className="h-7 w-7 text-white" /> : <Stethoscope className="h-7 w-7 text-white" />}
      </button>

      {/* Panel */}
      {isOpen && (
        <div
          className={`fixed z-[155] bottom-24 right-6 flex flex-col bg-white border border-slate-200 rounded-[2rem] shadow-2xl transition-all duration-300 overflow-hidden
            ${isExpanded ? 'w-[640px] h-[80vh]' : 'w-96 h-[600px]'}`}
        >
          {/* Header */}
          <div className="flex items-center justify-between p-5 bg-gradient-to-r from-slate-900 to-blue-900 text-white flex-shrink-0">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-500/20 rounded-xl border border-blue-400/30">
                <Stethoscope className="h-5 w-5 text-blue-300" />
              </div>
              <div>
                <h4 className="font-black text-sm uppercase tracking-widest leading-none">{roleLabel.title}</h4>
                <p className="text-[9px] text-blue-300 font-bold mt-0.5 uppercase tracking-widest">Gemini-Powered • Live Hospital Data</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {messages.length > 1 && (
                <button onClick={clearChat} title="Clear chat" className="p-2 rounded-xl hover:bg-white/10 transition-all">
                  <RefreshCw className="h-4 w-4 text-slate-300" />
                </button>
              )}
              <button onClick={() => setIsExpanded(e => !e)} title={isExpanded ? 'Collapse' : 'Expand'} className="p-2 rounded-xl hover:bg-white/10 transition-all">
                {isExpanded ? <ChevronDown className="h-4 w-4 text-slate-300" /> : <ChevronUp className="h-4 w-4 text-slate-300" />}
              </button>
              <button onClick={() => setIsOpen(false)} className="p-2 rounded-xl hover:bg-white/10 transition-all">
                <X className="h-4 w-4 text-slate-300" />
              </button>
            </div>
          </div>

          {/* Quick actions */}
          <div className="px-4 py-3 border-b border-slate-100 bg-slate-50 flex-shrink-0">
            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">Quick Actions</p>
            <div className="grid grid-cols-2 gap-2">
              {quickActions.map(action => {
                const Icon = action.icon;
                return (
                  <button
                    key={action.id}
                    onClick={() => runAction(action)}
                    disabled={isLoading}
                    className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-left transition-all disabled:opacity-50 border border-transparent hover:border-current/20 ${action.color}`}
                  >
                    <Icon className="h-4 w-4 flex-shrink-0" />
                    <span className="text-[10px] font-black uppercase tracking-widest leading-tight">{action.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto custom-scrollbar p-4 space-y-3">
            {messages.map(msg => (
              <div key={msg.id} className={msg.role === 'user' ? 'flex justify-end' : 'flex justify-start'}>
                {msg.role === 'user' ? (
                  <div className="max-w-[85%] bg-slate-900 text-white px-4 py-3 rounded-2xl rounded-br-sm text-sm font-medium">
                    {msg.content}
                  </div>
                ) : (
                  <div className={`max-w-[95%] rounded-2xl rounded-bl-sm p-4 border ${MSG_STYLES[msg.type || 'info']}`}>
                    {msg.type === 'alert' && (
                      <div className="flex items-center gap-2 mb-2">
                        <AlertTriangle className="h-4 w-4 text-rose-600 flex-shrink-0" />
                        <span className="text-[9px] font-black text-rose-600 uppercase tracking-widest">Alert</span>
                      </div>
                    )}
                    {msg.type === 'success' && (
                      <div className="flex items-center gap-2 mb-2">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 flex-shrink-0" />
                        <span className="text-[9px] font-black text-emerald-600 uppercase tracking-widest">Complete</span>
                      </div>
                    )}
                    {msg.type === 'clinical' && (
                      <div className="flex items-center gap-2 mb-3">
                        <Sparkles className="h-3.5 w-3.5 text-blue-600 flex-shrink-0" />
                        <span className="text-[9px] font-black text-blue-600 uppercase tracking-widest">AI Clinical Analysis</span>
                      </div>
                    )}
                    {formatContent(msg.content)}
                  </div>
                )}
              </div>
            ))}
            {isLoading && (
              <div className="flex justify-start">
                <div className="bg-blue-50 border border-blue-100 rounded-2xl rounded-bl-sm px-5 py-4 flex items-center gap-3">
                  <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
                  <span className="text-xs font-bold text-blue-600 uppercase tracking-widest">Analysing hospital data…</span>
                </div>
              </div>
            )}
          </div>

          {/* Input */}
          <form onSubmit={handleSend} className="p-4 border-t border-slate-100 bg-white flex-shrink-0">
            <div className="flex gap-2 items-center bg-slate-50 rounded-2xl border border-slate-200 px-4 py-2 focus-within:border-blue-400 transition-colors">
              <input
                ref={inputRef}
                value={input}
                onChange={e => setInput(e.target.value)}
                placeholder="Ask a clinical question…"
                disabled={isLoading}
                className="flex-1 bg-transparent outline-none text-sm font-medium text-slate-800 placeholder:text-slate-400 disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={!input.trim() || isLoading}
                className="p-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 disabled:opacity-30 transition-all flex-shrink-0"
              >
                <Send className="h-4 w-4" />
              </button>
            </div>
            <p className="text-[8px] text-slate-400 font-bold uppercase tracking-widest mt-2 text-center">
              Powered by Gemini • Chikitsa Clinical AI • Not a substitute for clinical judgement
            </p>
          </form>
        </div>
      )}
    </>
  );
};

export default ClinicalAssistant;
