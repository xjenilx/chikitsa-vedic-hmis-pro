
import React, { useState, useEffect } from 'react';
import { 
  Stethoscope, Calendar, Activity, Pill, FileText, 
  ChevronRight, Microscope, Siren, ArrowRight,
  Heart, Brain, Bone, Baby, Eye, Sparkles, X, Briefcase, Scale, FlaskConical, Sparkle,
  GraduationCap, BookOpen, Award, ShieldCheck, Newspaper, PackageSearch
} from 'lucide-react';
import { getHealthPackages, getHealthNews, getBedStatus, addTestimonial, generateId, getUsers } from '../services/mockDatabase';
import { HealthPackage, HealthNews, Testimonial, BedStatus, Role, User } from '../types';

interface Props {
  onNavigateLogin: () => void;
}

const VedicLogoSmall = () => (
  <div className="relative flex items-center justify-center">
    <div className="absolute inset-0 bg-amber-500/20 blur-lg rounded-full"></div>
    <svg viewBox="0 0 24 24" className="h-7 w-7 text-amber-500 relative z-10" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2L15 8H21L16 12L18 18L12 14L6 18L8 12L3 8H9L12 2Z" fill="currentColor" fillOpacity="0.2"/>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 7v2m0 6v2M7 12h2m6 0h2" />
    </svg>
  </div>
);

const HomePage: React.FC<Props> = ({ onNavigateLogin }) => {
  const [packages, setPackages] = useState<HealthPackage[]>([]);
  const [news, setNews] = useState<HealthNews[]>([]);
  const [beds, setBeds] = useState<BedStatus[]>([]);
  const [doctors, setDoctors] = useState<User[]>([]);
  
  const [showDoctorsModal, setShowDoctorsModal] = useState(false);
  const [selectedSpecialty, setSelectedSpecialty] = useState<string | null>(null);
  const [showResearchModal, setShowResearchModal] = useState(false);
  const [showAcademyModal, setShowAcademyModal] = useState(false);
  const [showEthicsModal, setShowEthicsModal] = useState(false);
  const [selectedNews, setSelectedNews] = useState<HealthNews | null>(null);
  const [selectedResearch, setSelectedResearch] = useState<{ title: string; summary: string; badge: string } | null>(null);

  useEffect(() => {
    const refresh = () => {
      setPackages(getHealthPackages());
      setNews(getHealthNews());
      setBeds(getBedStatus());
      setDoctors(getUsers().filter(u => u.role === Role.DOCTOR));
    };
    refresh();
    window.addEventListener('storage', refresh);
    return () => window.removeEventListener('storage', refresh);
  }, []);

  const scrollToSection = (id: string) => {
    const element = document.getElementById(id);
    if (element) {
      const offset = 80;
      const bodyRect = document.body.getBoundingClientRect().top;
      const elementRect = element.getBoundingClientRect().top;
      const elementPosition = elementRect - bodyRect;
      const offsetPosition = elementPosition - offset;
      window.scrollTo({ top: offsetPosition, behavior: 'smooth' });
    }
  };

  const specialties = [
    { name: 'Cardiology', icon: Heart, desc: 'Advanced heart care with integrated precision.' },
    { name: 'Neurology', icon: Brain, desc: 'Mapping cognitive health through neural precision.' },
    { name: 'Oncology', icon: FlaskConical, desc: 'Pioneering therapies for restorative recovery.' },
    { name: 'Pediatrics', icon: Baby, desc: 'Gentle, digital care for the next generation.' },
    { name: 'Orthopedics', icon: Bone, desc: 'Restoring mobility with surgical excellence.' },
    { name: 'Dermatology', icon: Sparkles, desc: 'Digital aesthetic monitoring and skin health.' },
    { name: 'Ophthalmology', icon: Eye, desc: 'Precision vision restoration and surgical care.' },
    { name: 'Radiology', icon: Microscope, desc: 'AI-enhanced diagnostic imaging and scans.' },
    { name: 'General Medicine', icon: Stethoscope, desc: 'Comprehensive health tracking for everyone.' }
  ];

  const filteredDoctors = selectedSpecialty 
    ? doctors.filter(d => d.department === selectedSpecialty)
    : doctors;

  const handleSpecialtyClick = (specialtyName: string) => {
    setSelectedSpecialty(specialtyName);
    setShowDoctorsModal(true);
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans">
      <header className="bg-white/80 backdrop-blur-md shadow-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-4 cursor-pointer group" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
            <VedicLogoSmall />
            <div>
              <h1 className="text-2xl font-black text-slate-800 tracking-tighter leading-none flex items-center gap-2">
                Chikitsa
                <span className="text-[10px] bg-amber-500/10 text-amber-600 px-1.5 py-0.5 rounded font-black tracking-widest border border-amber-500/10">चिकित्सा</span>
              </h1>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mt-1">Vedic Digital Health</p>
            </div>
          </div>
          <nav className="hidden lg:flex items-center gap-10 font-black text-xs uppercase tracking-widest text-slate-500">
            <button onClick={() => scrollToSection('vision')} className="hover:text-amber-600 transition-colors">Vision</button>
            <button onClick={() => { setSelectedSpecialty(null); setShowDoctorsModal(true); }} className="hover:text-amber-600 transition-colors">Specialists</button>
            <button onClick={() => setShowResearchModal(true)} className="hover:text-amber-600 transition-colors">Research</button>
            <button onClick={onNavigateLogin} className="hover:text-amber-600 transition-colors">Portal</button>
          </nav>
          <button 
            onClick={onNavigateLogin}
            className="bg-slate-900 hover:bg-amber-500 text-white hover:text-slate-950 px-8 py-3 rounded-2xl font-black transition-all shadow-xl uppercase tracking-widest text-xs"
          >
            Sign In
          </button>
        </div>
      </header>

      <div className="bg-slate-900 py-3 text-white">
        <div className="max-w-7xl mx-auto px-4 flex items-center justify-between gap-8 overflow-hidden">
           <span className="flex items-center gap-2 text-[10px] font-black text-amber-500 uppercase tracking-widest bg-amber-500/10 px-2 py-1 rounded">
             <Activity className="h-3 w-3" /> Live Capacity
           </span>
           <div className="flex gap-10 flex-1 justify-center">
             {beds.map((b, i) => (
               <div key={i} className="text-xs flex items-center gap-3 whitespace-nowrap">
                 <span className="text-slate-400 font-bold uppercase tracking-widest text-[8px]">{b.department}:</span>
                 <span className={`${b.available < 2 ? 'text-red-400' : 'text-amber-400'} font-black`}>{b.available}/{b.total} Free</span>
               </div>
             ))}
           </div>
        </div>
      </div>

      <section id="vision" className="relative bg-slate-900 py-24 lg:py-40 overflow-hidden">
        <div className="absolute inset-0 z-0">
           <div className="absolute inset-0 bg-gradient-to-r from-slate-950 via-slate-900/90 to-transparent z-10"></div>
           <img src="https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&q=80&w=2000" className="w-full h-full object-cover grayscale opacity-40" />
        </div>
        <div className="relative z-20 max-w-7xl mx-auto px-4 sm:px-6">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 bg-amber-500/10 text-amber-500 border border-amber-500/20 px-4 py-2 rounded-2xl text-xs font-black mb-8 uppercase tracking-widest backdrop-blur-md">
              <Sparkle className="h-4 w-4" /> Harmonizing Ancient Wisdom with Precision
            </span>
            <h2 className="text-7xl md:text-9xl font-black text-white mb-8 leading-[0.9] tracking-tighter">
              Restoring <br/> <span className="bg-clip-text text-transparent bg-gradient-to-r from-amber-400 to-amber-600">Pure Life.</span>
            </h2>
            <p className="text-slate-400 text-lg md:text-2xl max-w-xl mb-12 leading-relaxed font-medium italic">
              "Svasthasya Svasthya Rakshanam" — Protecting the health of the healthy and healing the ailing through Vedic Digital Precision.
            </p>
            <div className="flex flex-col sm:flex-row gap-5">
              <button onClick={onNavigateLogin} className="bg-amber-500 hover:bg-amber-600 text-slate-950 px-10 py-5 rounded-3xl font-black transition-all shadow-2xl flex items-center justify-center gap-3 uppercase tracking-widest text-sm">
                <Calendar className="h-6 w-6" /> Portal Access <ArrowRight className="h-5 w-5" />
              </button>
              <button onClick={() => window.open('tel:108')} className="bg-white/5 hover:bg-red-500 text-white border border-white/10 px-10 py-5 rounded-3xl font-black transition-all flex items-center justify-center gap-3 uppercase tracking-widest text-sm">
                <Siren className="h-6 w-6 animate-pulse" /> Emergency Response
              </button>
            </div>
          </div>
        </div>
      </section>

      <section id="specialists" className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 text-center mb-20">
          <h3 className="text-amber-600 font-black uppercase tracking-widest text-xs mb-4">Ancient Roots, Modern Reach</h3>
          <h2 className="text-5xl md:text-7xl font-black text-slate-900 tracking-tighter">Clinical Expertise</h2>
        </div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
           {specialties.map((spec, i) => (
              <div key={i} onClick={() => handleSpecialtyClick(spec.name)} className="group bg-slate-50 p-10 rounded-[3.5rem] border border-slate-100 hover:bg-white hover:shadow-2xl hover:border-amber-200 transition-all cursor-pointer">
                 <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 w-fit text-amber-600 mb-8 group-hover:bg-slate-900 group-hover:text-amber-500 transition-all">
                   <spec.icon className="h-8 w-8" />
                 </div>
                 <h4 className="text-2xl font-black text-slate-800 mb-3 tracking-tight">{spec.name}</h4>
                 <p className="text-slate-500 font-medium text-sm leading-relaxed mb-6">{spec.desc}</p>
                 <span className="text-[10px] font-black uppercase text-amber-600 tracking-widest border-b border-amber-600/20 pb-1 group-hover:border-amber-600 transition-all">View Faculty</span>
              </div>
           ))}
        </div>
      </section>

      <section id="news" className="py-24 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex justify-between items-end mb-16">
           <div>
             <h3 className="text-amber-600 font-black uppercase tracking-widest text-xs mb-4">Vedic Insights</h3>
             <h2 className="text-5xl md:text-6xl font-black text-slate-800 tracking-tighter uppercase">Clinical Research</h2>
           </div>
           <button onClick={() => setShowResearchModal(true)} className="text-slate-900 font-black flex items-center gap-3 hover:gap-5 transition-all text-xs uppercase tracking-widest">
             Research Hub <ArrowRight className="h-6 w-6"/>
           </button>
        </div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
           {news.map(n => (
             <div key={n.id} onClick={() => setSelectedNews(n)} className="bg-white rounded-[3rem] overflow-hidden shadow-sm hover:shadow-2xl transition-all group cursor-pointer border border-slate-100 flex flex-col h-full">
                <img src={n.image} className="h-60 w-full object-cover grayscale group-hover:grayscale-0 transition-all duration-700" />
                <div className="p-10 flex-1 flex flex-col">
                   <p className="text-[10px] text-amber-600 font-black mb-4 uppercase tracking-widest">{n.date}</p>
                   <h4 className="text-xl font-black text-slate-800 mb-4 tracking-tight leading-tight group-hover:text-blue-600 transition-colors">{n.title}</h4>
                   <p className="text-slate-500 leading-relaxed font-medium text-sm line-clamp-2">{n.summary}</p>
                </div>
             </div>
           ))}
        </div>
      </section>

      <section className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-2 gap-20 items-center">
           <div className="relative">
              <div className="absolute inset-0 bg-blue-500/20 blur-[100px] rounded-full"></div>
              <img src="https://images.unsplash.com/photo-1551076805-e1869033e561?auto=format&fit=crop&q=80&w=1000" className="rounded-[4rem] shadow-2xl relative z-10 border-[10px] border-slate-50" />
           </div>
           <div className="space-y-8">
              <h3 className="text-emerald-600 font-black uppercase tracking-widest text-xs">Modern Diagnostics</h3>
              <h2 className="text-5xl md:text-7xl font-black text-slate-900 tracking-tighter uppercase leading-none">Universal <br/>Screening.</h2>
              <p className="text-slate-500 text-lg leading-relaxed font-medium">Book a comprehensive health scan today. Our screening centers use the latest precision optics and digital pathology for instant insights.</p>
              <div className="grid grid-cols-2 gap-4">
                 {packages.slice(0, 2).map(p => (
                   <div key={p.id} className="p-6 bg-slate-50 rounded-3xl border border-slate-100">
                      <p className="font-black text-slate-800">{p.title}</p>
                      <p className="text-2xl font-black text-blue-600 mt-2">₹{p.price}</p>
                   </div>
                 ))}
              </div>
              <button onClick={onNavigateLogin} className="bg-slate-900 text-white px-10 py-5 rounded-[2rem] font-black uppercase text-xs tracking-widest shadow-2xl hover:bg-emerald-600 transition-all">Explore All Packages</button>
           </div>
        </div>
      </section>

      <footer className="bg-slate-950 text-slate-300 py-32 border-t border-white/5">
         <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 md:grid-cols-4 gap-20">
            <div className="col-span-1 md:col-span-2">
               <div className="flex items-center gap-4 mb-10 text-white cursor-pointer" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
                 <VedicLogoSmall />
                 <span className="text-4xl font-black tracking-tighter">Chikitsa</span>
               </div>
               <p className="text-xl text-slate-500 max-w-md mb-12 font-medium leading-relaxed">Synthesis of Vedic healing tradition and precision digital clinical excellence.</p>
               <div className="flex gap-4">
                  <div className="p-4 bg-white/5 rounded-2xl text-slate-500 border border-white/5 hover:border-amber-500/50 transition-all"><Heart className="h-6 w-6"/></div>
                  <div className="p-4 bg-white/5 rounded-2xl text-slate-500 border border-white/5 hover:border-amber-500/50 transition-all"><ShieldCheck className="h-6 w-6"/></div>
               </div>
            </div>
            <div>
               <h4 className="text-amber-500 font-black mb-10 uppercase tracking-widest text-[10px]">Registry</h4>
               <ul className="space-y-6 text-sm font-black uppercase tracking-widest">
                 <li><button onClick={onNavigateLogin} className="hover:text-white transition-colors">Patient Portal</button></li>
                 <li><button onClick={() => setShowResearchModal(true)} className="hover:text-white transition-colors">Research Hub</button></li>
                 <li><button onClick={() => setShowAcademyModal(true)} className="hover:text-white transition-colors">Medical Academy</button></li>
                 <li><button onClick={() => setShowEthicsModal(true)} className="hover:text-white transition-colors">Ethics Board</button></li>
               </ul>
            </div>
            <div>
               <h4 className="text-red-500 font-black mb-10 uppercase tracking-widest text-[10px]">Contact MHBC</h4>
               <p className="font-black text-4xl text-white mb-6">108 / 112</p>
               <div className="space-y-2 text-xs font-bold text-slate-500">
                  <p>Universal Healthcare Hub</p>
                  <p>contact@chikitsa.mhbc</p>
               </div>
            </div>
         </div>
      </footer>

      {showDoctorsModal && (
        <div className="fixed inset-0 bg-slate-900/95 z-[100] flex items-center justify-center p-4">
           <div className="bg-white w-full max-w-4xl rounded-[4rem] overflow-hidden flex flex-col max-h-[90vh] shadow-2xl animate-fade-in">
              <div className="p-10 border-b bg-slate-50 flex justify-between items-center">
                 <div className="flex flex-col">
                    <h2 className="text-4xl font-black text-slate-800 tracking-tighter uppercase">
                      {selectedSpecialty ? `${selectedSpecialty} Specialists` : 'Global Faculty Registry'}
                    </h2>
                    {selectedSpecialty && (
                      <button onClick={() => setSelectedSpecialty(null)} className="text-[10px] font-black text-blue-600 uppercase tracking-widest mt-2 hover:underline text-left">View All Registry Members</button>
                    )}
                 </div>
                 <button onClick={() => setShowDoctorsModal(false)} className="p-4 bg-white rounded-full shadow-sm hover:rotate-90 transition-transform"><X className="h-6 w-6"/></button>
              </div>
              <div className="p-10 overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-8 custom-scrollbar">
                 {filteredDoctors.map(d => (
                    <div key={d.id} className="flex items-center gap-6 p-8 bg-slate-50 rounded-[3rem] border border-slate-100 hover:bg-white hover:border-amber-500/20 hover:shadow-xl transition-all group">
                       <img src={d.avatar} className="h-24 w-24 rounded-3xl object-cover shadow-lg" />
                       <div>
                          <h4 className="font-black text-slate-800 text-2xl tracking-tight">{d.name}</h4>
                          <p className="text-amber-600 font-black text-[10px] uppercase tracking-widest mt-1">Consultant • {d.department}</p>
                          <button onClick={() => { setShowDoctorsModal(false); onNavigateLogin(); }} className="mt-4 text-[10px] font-black text-white bg-slate-900 px-6 py-3 rounded-xl hover:bg-amber-500 hover:text-slate-900 transition-all uppercase tracking-widest shadow-lg">Request Visit</button>
                       </div>
                    </div>
                 ))}
              </div>
           </div>
        </div>
      )}

      {showResearchModal && (
        <div className="fixed inset-0 bg-slate-900/95 z-[100] flex items-center justify-center p-4">
           <div className="bg-white w-full max-w-5xl rounded-[4rem] overflow-hidden flex flex-col max-h-[90vh] shadow-2xl animate-fade-in">
              <div className="p-10 border-b bg-indigo-900 text-white flex justify-between items-center">
                 <div className="flex items-center gap-4"><Microscope className="h-10 w-10 text-amber-400" /><h2 className="text-4xl font-black tracking-tighter uppercase">Clinical Research Hub</h2></div>
                 <button onClick={() => setShowResearchModal(false)} className="p-4 bg-white/10 rounded-full hover:bg-white/20 transition-all"><X className="h-6 w-6"/></button>
              </div>
              <div className="p-12 overflow-y-auto space-y-12 custom-scrollbar">
                 <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    <div className="p-10 bg-slate-50 rounded-[3rem] border border-slate-100 shadow-inner">
                       <h3 className="text-5xl font-black text-slate-900 mb-2">14</h3>
                       <p className="text-xs font-black uppercase text-slate-400 tracking-widest">Active Trials</p>
                    </div>
                    <div className="p-10 bg-slate-50 rounded-[3rem] border border-slate-100 shadow-inner">
                       <h3 className="text-5xl font-black text-slate-900 mb-2">128</h3>
                       <p className="text-xs font-black uppercase text-slate-400 tracking-widest">Verified Papers</p>
                    </div>
                    <div className="p-10 bg-slate-50 rounded-[3rem] border border-slate-100 shadow-inner">
                       <h3 className="text-5xl font-black text-slate-900 mb-2">842</h3>
                       <p className="text-xs font-black uppercase text-slate-400 tracking-widest">Enrolled Subjects</p>
                    </div>
                 </div>
                 <div className="space-y-6">
                    <h3 className="text-xl font-black text-slate-800 uppercase tracking-widest border-b pb-4">Latest Breakthroughs</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                       <div className="p-10 bg-white border-2 border-slate-50 rounded-[3rem] flex flex-col justify-between group hover:border-amber-500/20 hover:shadow-2xl transition-all">
                          <div>
                            <h4 className="text-3xl font-black text-slate-800 leading-none mb-4">CardioVeda Protocol</h4>
                            <p className="text-slate-500 font-medium leading-relaxed">Integrated herbal-digital atrial recovery monitoring.</p>
                          </div>
                          <div className="mt-8 flex justify-between items-center"><span className="bg-amber-100 text-amber-700 px-6 py-2 rounded-2xl text-[10px] font-black uppercase tracking-widest">PHASE III</span><button onClick={() => setSelectedResearch({ title: 'CardioVeda Protocol', summary: 'Integrated herbal-digital atrial recovery monitoring combining Arjuna bark extract with real-time cardiac telemetry. Phase III results show 23% reduction in adverse events compared to control group. 420 patients enrolled across 6 centres.', badge: 'PHASE III' })} className="text-blue-600 font-black text-xs uppercase tracking-widest hover:underline">Read More</button></div>
                       </div>
                       <div className="p-10 bg-white border-2 border-slate-50 rounded-[3rem] flex flex-col justify-between group hover:border-amber-500/20 hover:shadow-2xl transition-all">
                          <div>
                            <h4 className="text-3xl font-black text-slate-800 leading-none mb-4">NeuroSync Scan</h4>
                            <p className="text-slate-500 font-medium leading-relaxed">Precision mapping of neural states during restorative yoga.</p>
                          </div>
                          <div className="mt-8 flex justify-between items-center"><span className="bg-blue-100 text-blue-700 px-6 py-2 rounded-2xl text-[10px] font-black uppercase tracking-widest">ACTIVE</span><button onClick={() => setSelectedResearch({ title: 'NeuroSync Scan', summary: 'Precision EEG mapping of neural coherence states during restorative yoga and pranayama. Active study with 45 enrolled subjects across the neurology department. Early data shows 18% improvement in delta-wave coherence markers.', badge: 'ACTIVE' })} className="text-blue-600 font-black text-xs uppercase tracking-widest hover:underline">Read More</button></div>
                       </div>
                    </div>
                 </div>
              </div>
           </div>
        </div>
      )}

      {showAcademyModal && (
        <div className="fixed inset-0 bg-slate-900/95 z-[100] flex items-center justify-center p-4">
           <div className="bg-white w-full max-w-5xl rounded-[4rem] overflow-hidden flex flex-col max-h-[90vh] shadow-2xl animate-fade-in">
              <div className="p-10 border-b bg-emerald-900 text-white flex justify-between items-center">
                 <div className="flex items-center gap-4"><GraduationCap className="h-10 w-10 text-emerald-400" /><h2 className="text-4xl font-black tracking-tighter uppercase">Vedic Medical Academy</h2></div>
                 <button onClick={() => setShowAcademyModal(false)} className="p-4 bg-white/10 rounded-full hover:bg-white/20 transition-all"><X className="h-6 w-6"/></button>
              </div>
              <div className="p-12 overflow-y-auto space-y-12 custom-scrollbar">
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
                    <div className="space-y-8">
                       <h3 className="text-3xl font-black text-slate-800 border-b pb-4 uppercase tracking-widest">Program Registry</h3>
                       <div className="space-y-6">
                          <div className="p-8 bg-slate-50 rounded-[2.5rem] flex justify-between items-center border border-slate-100 group hover:bg-white hover:shadow-xl transition-all">
                             <div className="flex items-center gap-6"><div className="bg-emerald-100 p-4 rounded-2xl text-emerald-600"><BookOpen className="h-8 w-8"/></div><span className="font-black text-slate-800 text-xl leading-none">B.Vedic Medicine <br/><span className="text-[10px] text-slate-400 uppercase tracking-widest mt-2 block">Undergraduate</span></span></div>
                          </div>
                          <div className="p-8 bg-slate-50 rounded-[2.5rem] flex justify-between items-center border border-slate-100 group hover:bg-white hover:shadow-xl transition-all">
                             <div className="flex items-center gap-6"><div className="bg-blue-100 p-4 rounded-2xl text-blue-600"><Award className="h-8 w-8"/></div><span className="font-black text-slate-800 text-xl leading-none">MD: NeuroPrecision <br/><span className="text-[10px] text-slate-400 uppercase tracking-widest mt-2 block">Specialization</span></span></div>
                          </div>
                       </div>
                    </div>
                    <div className="bg-slate-900 p-12 rounded-[4rem] text-white flex flex-col justify-between min-h-[400px]">
                       <div>
                          <h3 className="text-5xl font-black mb-8 text-emerald-400 leading-none">Spring 2025 Admissions.</h3>
                          <p className="text-slate-400 text-xl leading-relaxed mb-8">Pioneering the synthesis of ancient medical manuscripts and modern clinical technology. Secure your seat in the future of integrated health.</p>
                       </div>
                       <button onClick={() => { setShowAcademyModal(false); onNavigateLogin(); }} className="w-full bg-emerald-500 text-slate-950 py-6 rounded-[2rem] font-black uppercase tracking-widest text-sm hover:bg-emerald-400 transition-all shadow-2xl">Start Application</button>
                    </div>
                 </div>
              </div>
           </div>
        </div>
      )}

      {showEthicsModal && (
        <div className="fixed inset-0 bg-slate-900/95 z-[100] flex items-center justify-center p-4">
           <div className="bg-white w-full max-w-4xl rounded-[4rem] overflow-hidden flex flex-col max-h-[90vh] shadow-2xl animate-fade-in">
              <div className="p-10 border-b bg-amber-900 text-white flex justify-between items-center">
                 <div className="flex items-center gap-4"><ShieldCheck className="h-10 w-10 text-amber-400" /><h2 className="text-4xl font-black tracking-tighter uppercase">Board of Ethics</h2></div>
                 <button onClick={() => setShowEthicsModal(false)} className="p-4 bg-white/10 rounded-full hover:bg-white/20 transition-all"><X className="h-6 w-6"/></button>
              </div>
              <div className="p-12 overflow-y-auto space-y-12 custom-scrollbar">
                 <div className="bg-amber-50 p-12 rounded-[3.5rem] border border-amber-100 text-center">
                    <h3 className="text-4xl font-black text-amber-900 mb-6">Clinical Integrity.</h3>
                    <p className="text-amber-800 font-bold italic leading-relaxed text-lg max-w-2xl mx-auto">"Ensuring that the path of healing always respects human dignity, Vedic sanctity, and rigorous scientific transparency."</p>
                 </div>
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                    <div className="p-10 bg-slate-50 rounded-[3rem] border border-slate-100 shadow-inner">
                       <Scale className="h-12 w-12 text-amber-600 mb-8" />
                       <h4 className="text-2xl font-black text-slate-800 mb-4">Patient Rights</h4>
                       <p className="text-slate-500 font-medium leading-relaxed">Strict protection of informed consent and global privacy standards for every clinical participant.</p>
                    </div>
                    <div className="p-10 bg-slate-50 rounded-[3rem] border border-slate-100 shadow-inner">
                       <Activity className="h-12 w-12 text-emerald-600 mb-8" />
                       <h4 className="text-2xl font-black text-slate-800 mb-4">Protocol Review</h4>
                       <p className="text-slate-500 font-medium leading-relaxed">Vigilant oversight of clinical trials to ensure adherence to universal safety and research standards.</p>
                    </div>
                 </div>
              </div>
           </div>
        </div>
      )}
      {selectedResearch && (
        <div className="fixed inset-0 bg-slate-900/95 z-[100] flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-xl rounded-[4rem] overflow-hidden shadow-2xl animate-fade-in">
            <div className="p-8 border-b bg-slate-50 flex justify-between items-center">
              <div>
                <span className="text-[9px] font-black text-blue-600 uppercase tracking-widest bg-blue-50 px-3 py-1 rounded-full">{selectedResearch.badge}</span>
                <h2 className="text-2xl font-black text-slate-900 tracking-tighter mt-2">{selectedResearch.title}</h2>
              </div>
              <button onClick={() => setSelectedResearch(null)} className="p-3 bg-slate-100 rounded-full hover:bg-slate-200 transition-all"><X className="h-5 w-5 text-slate-500" /></button>
            </div>
            <div className="p-10">
              <p className="text-slate-600 leading-relaxed font-medium text-lg">{selectedResearch.summary}</p>
              <button onClick={() => { setSelectedResearch(null); setShowResearchModal(false); onNavigateLogin(); }} className="mt-10 bg-slate-900 text-white px-8 py-4 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-blue-600 transition-all flex items-center gap-3">View Full Data in Portal <ArrowRight className="h-5 w-5" /></button>
            </div>
          </div>
        </div>
      )}

      {selectedNews && (
        <div className="fixed inset-0 bg-slate-900/95 z-[100] flex items-center justify-center p-4">
           <div className="bg-white w-full max-w-2xl rounded-[4rem] overflow-hidden flex flex-col max-h-[90vh] shadow-2xl animate-fade-in">
              <div className="relative">
                 <img src={selectedNews.image} className="h-64 w-full object-cover" alt={selectedNews.title} />
                 <button onClick={() => setSelectedNews(null)} className="absolute top-6 right-6 p-3 bg-white/90 rounded-full hover:bg-white transition-all shadow-lg"><X className="h-5 w-5 text-slate-700" /></button>
              </div>
              <div className="p-10 overflow-y-auto custom-scrollbar">
                 <div className="flex items-center gap-4 mb-6">
                    <span className="px-4 py-1.5 rounded-full bg-amber-100 text-amber-700 text-[10px] font-black uppercase tracking-widest">{selectedNews.category}</span>
                    <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest">{selectedNews.date}</p>
                 </div>
                 <h2 className="text-3xl font-black text-slate-900 tracking-tighter mb-6 leading-tight">{selectedNews.title}</h2>
                 <p className="text-slate-600 leading-relaxed font-medium text-lg">{selectedNews.summary}</p>
                 <button onClick={() => { setSelectedNews(null); onNavigateLogin(); }} className="mt-10 bg-slate-900 text-white px-8 py-4 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-blue-600 transition-all flex items-center gap-3">Enter Portal <ArrowRight className="h-5 w-5" /></button>
              </div>
           </div>
        </div>
      )}
    </div>
  );
};

export default HomePage;
