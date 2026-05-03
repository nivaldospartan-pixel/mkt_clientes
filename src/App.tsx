import { useState, useMemo, useEffect } from 'react';
import Markdown from 'react-markdown';
import { 
  BarChart, Bar, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell,
  ScatterChart, Scatter, ZAxis, LineChart, Line, Legend, PieChart, Pie
} from 'recharts';
import { 
  BarChart3, LayoutDashboard, Users, Megaphone, Settings, RefreshCw, 
  Search, ArrowUpRight, ArrowDownRight, MoreHorizontal, FileText,
  ExternalLink, Mail, Phone, Calendar, Globe, Layers, Sparkles, BrainCircuit,
  Filter, ChevronLeft, ChevronRight, History, Smartphone, Upload,
  Download, Wallet, TrendingUp, Target, Map as MapIcon, ArrowRight,
  Zap, Award
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  format, isValid, subDays, isWithinInterval, parseISO, startOfDay, endOfDay, 
  differenceInDays, subMonths, startOfMonth, endOfMonth, isBefore, isAfter,
  addDays
} from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { campaigns as initialCampaigns, leads as initialLeads, dailyStats as initialDailyStats } from './data/mockData';
import { CampaignData, LeadData, DailyStats } from './types';
import { DataImporter } from './components/DataImporter';
import { extractSpreadsheetId, fetchGoogleSheetData, parseSheetRows, fetchPublicCSV } from './utils/googleSheets';
import Papa from 'papaparse';
import { set_up_oauth } from './lib/oauth'; // Assuming standard lib for oauth setup
import { getAIInsight } from './services/geminiService';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';

// Helper for Tailwind classes
function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const formatSafeDate = (dateStr: string, formatStr: string) => {
  try {
    const d = new Date(dateStr);
    if (!isValid(d)) return 'N/A';
    return format(d, formatStr);
  } catch (e) {
    return 'N/A';
  }
};

function AIInsightPanel({ 
  tab, 
  onAnalyze, 
  isAnalyzing, 
  insight, 
  onReset,
  title = "Análise Estratégica AI",
  description = "Deixe nossa inteligência artificial analisar seus dados para identificar oportunidades ocultas."
}: { 
  tab: string, 
  onAnalyze: (t: string) => void, 
  isAnalyzing: boolean, 
  insight: string | null,
  onReset: (t: string) => void,
  title?: string,
  description?: string
}) {
  return (
    <div className="premium-card !p-0 border-none bg-gradient-to-br from-slate-900 via-indigo-950 to-black text-white relative overflow-hidden mt-8 shadow-[0_50px_100px_rgba(49,46,129,0.3)] group">
      <div className="absolute top-0 right-0 p-8 opacity-20 group-hover:scale-110 transition-transform duration-1000">
        <BrainCircuit size={180} className="text-indigo-500" />
      </div>
      <div className="absolute inset-0 dot-pattern opacity-10" />
      <div className="absolute -bottom-24 -left-24 w-64 h-64 bg-indigo-500/20 rounded-full blur-[100px]" />
      
      <div className="relative z-10 p-10 lg:p-14 max-w-5xl">
        <div className="flex items-center gap-5 mb-10">
          <div className="p-4 bg-white/10 rounded-3xl backdrop-blur-2xl border border-white/20 shadow-2xl animate-float neon-glow-indigo">
            <Sparkles className="text-indigo-300" size={32} />
          </div>
          <div>
            <h3 className="text-3xl font-black tracking-tight font-display bg-clip-text text-transparent bg-gradient-to-r from-white to-indigo-200">{title}</h3>
            <p className="text-[11px] text-indigo-400 font-black uppercase tracking-[0.3em] mt-1">Intelligence Layer • Gemini 1.5 Ultra</p>
          </div>
        </div>
        
        {!insight ? (
          <div className="max-w-2xl">
            <p className="text-indigo-100/80 text-xl mb-10 leading-relaxed font-display font-light">
              {description}
            </p>
            <button 
              onClick={() => onAnalyze(tab)}
              disabled={isAnalyzing}
              className="px-12 py-6 bg-gradient-to-r from-indigo-500 to-indigo-600 text-white rounded-[24px] font-black shadow-[0_20px_60px_rgba(79,70,229,0.4)] hover:shadow-[0_25px_70px_rgba(79,70,229,0.5)] hover:scale-105 active:scale-95 transition-all flex items-center gap-5 disabled:opacity-50 group font-display border border-white/10"
            >
              {isAnalyzing ? (
                <>
                  <RefreshCw className="animate-spin" size={28} />
                  <span className="tracking-tight text-lg">Processando Big Data...</span>
                </>
              ) : (
                <>
                  <div className="bg-white/20 p-2 rounded-xl">
                    <BrainCircuit size={28} className="group-hover:rotate-12 transition-transform" />
                  </div>
                  <span className="tracking-tight text-lg">Ativar Consultoria Digital</span>
                </>
              )}
            </button>
          </div>
        ) : (
          <motion.div 
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white/5 backdrop-blur-3xl rounded-[40px] p-8 lg:p-12 border border-white/10 shadow-[inner_0_0_20px_rgba(255,255,255,0.05)]"
          >
            <div className="prose prose-invert max-w-none text-[16px] leading-[1.8] text-indigo-50/90 font-medium overflow-y-auto max-h-[600px] pr-8 custom-scrollbar font-sans selection:bg-indigo-500 selection:text-white">
              <Markdown>{insight}</Markdown>
            </div>
            <div className="mt-12 flex flex-col sm:flex-row items-center justify-between gap-6 border-t border-white/10 pt-10">
              <div className="flex items-center gap-4">
                <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping shadow-[0_0_15px_rgba(52,211,153,0.8)]" />
                <p className="text-[11px] uppercase tracking-[0.25em] font-black text-indigo-400">Status: Deep Analysis Complete</p>
              </div>
              <button 
                onClick={() => onReset(tab)}
                className="px-6 py-3 bg-white/5 hover:bg-white/10 rounded-2xl text-[11px] font-black uppercase tracking-widest text-indigo-300 hover:text-white transition-all flex items-center gap-4 border border-white/10 group shadow-lg"
              >
                <RefreshCw size={16} className="group-hover:rotate-180 transition-transform duration-700" /> 
                Refinar Resultados
              </button>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}

function PlatformImportCard({ 
  platformKey,
  platformLabel, 
  icon, 
  sheetsUrl, 
  setSheetsUrl, 
  onSync, 
  isSyncing, 
  onDataLoaded 
}: { 
  platformKey: string,
  platformLabel: string, 
  icon: React.ReactNode, 
  sheetsUrl: string, 
  setSheetsUrl: (s: string) => void, 
  onSync: (p: any, u: string) => Promise<void>, 
  isSyncing: boolean, 
  onDataLoaded: (data: any) => void 
}) {
  const [syncProgress, setSyncProgress] = useState(0);
  const [syncPhase, setSyncPhase] = useState("");
  const [errorStatus, setErrorStatus] = useState<string | null>(null);

  useEffect(() => {
    if (isSyncing) {
      setErrorStatus(null);
      setSyncProgress(0);
      const phases = ["Conectando...", "Lendo...", "Validando...", "Sincronizando..."];
      
      const interval = setInterval(() => {
        setSyncProgress(prev => {
          if (prev >= 95) return prev;
          const next = prev + Math.random() * 15;
          const phaseIndex = Math.min(Math.floor((next / 100) * phases.length), phases.length - 1);
          setSyncPhase(phases[phaseIndex]);
          return next;
        });
      }, 300);
      
      return () => clearInterval(interval);
    } else {
      setSyncPhase("");
    }
  }, [isSyncing]);

  const handleSyncClick = async () => {
    setErrorStatus(null);
    try {
      await onSync(platformKey as any, sheetsUrl);
    } catch (err: any) {
      setErrorStatus(err.message || 'Erro de sincronização');
    }
  };

  return (
    <div className="premium-card flex flex-col h-full bg-white transition-all hover:shadow-[0_20px_50px_rgba(79,70,229,0.15)] group relative overflow-hidden">
      <div className="flex items-center gap-4 mb-8">
        <div className="w-14 h-14 rounded-[20px] bg-slate-900 flex items-center justify-center text-indigo-400 shadow-xl border border-white/10 group-hover:scale-110 transition-transform duration-500 shrink-0">
          {icon}
        </div>
        <div className="min-w-0">
          <h3 className="text-xl font-black text-slate-900 tracking-tighter leading-none truncate">{platformLabel}</h3>
          <p className="text-[10px] text-indigo-500 font-black uppercase tracking-[0.2em] mt-2">Ponte de Dados Inteligente</p>
        </div>
      </div>
      
      <div className="space-y-8 flex-1 flex flex-col">
        <div className="space-y-3">
          <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] flex items-center gap-2">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
            Google Sheets Neural Link
          </label>
          <div className="flex gap-2">
            <div className="relative flex-1 group/input">
              <input 
                type="text" 
                placeholder="Cole o link da planilha..." 
                value={sheetsUrl}
                onChange={(e) => setSheetsUrl(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-xs font-bold focus:ring-2 focus:ring-indigo-500 outline-none transition-all placeholder:text-slate-300 shadow-inner"
              />
            </div>
            <button 
              onClick={handleSyncClick}
              disabled={isSyncing}
              className={cn(
                "p-3 rounded-xl transition-all flex items-center justify-center shadow-lg disabled:opacity-50",
                isSyncing ? "bg-slate-200 text-slate-400" : "bg-slate-900 hover:bg-indigo-600 text-white"
              )}
            >
              {isSyncing ? <RefreshCw className="animate-spin" size={18}/> : <RefreshCw size={18}/>}
            </button>
          </div>
          
          {isSyncing && (
            <div className="mt-6 space-y-3 animate-in fade-in slide-in-from-top-2 duration-500">
              <div className="flex justify-between items-center px-1">
                <span className="text-[9px] font-black text-indigo-500 uppercase tracking-[0.2em]">{syncPhase}</span>
                <span className="text-xs font-black text-slate-600">{Math.round(syncProgress)}%</span>
              </div>
              <div className="h-2 bg-slate-100 rounded-full overflow-hidden p-[2px] border border-slate-50">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: `${syncProgress}%` }}
                  className="h-full bg-gradient-to-r from-indigo-500 via-indigo-600 to-cyan-400 rounded-full shadow-[0_0_10px_rgba(79,70,229,0.5)]"
                />
              </div>
            </div>
          )}

          {errorStatus && (
            <div className="mt-4 p-4 bg-red-50 border border-red-100 rounded-2xl flex items-start gap-3 text-red-600 animate-in fade-in zoom-in duration-300">
              <div className="w-8 h-8 rounded-lg bg-red-100 flex items-center justify-center shrink-0 mt-0.5">
                <span className="font-black text-sm">!</span>
              </div>
              <div className="space-y-1">
                <p className="text-[10px] font-black uppercase tracking-widest text-red-400">Erro detectado</p>
                <p className="text-[11px] font-bold leading-relaxed">{errorStatus}</p>
              </div>
            </div>
          )}
        </div>

        <div className="pt-6 border-t border-slate-100 flex flex-col gap-4 mt-auto">
          <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] flex items-center gap-2">
            <Upload size={12} className="text-indigo-400" /> Carregamento Local
          </label>
          <DataImporter onDataLoaded={onDataLoaded} />
          <div className="flex items-center gap-2 text-[9px] text-slate-400 font-black uppercase tracking-widest px-1">
            <span className="w-1 h-1 rounded-full bg-slate-200" /> CSV/XLSX Suportados
          </div>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'leads' | 'meta' | 'google' | 'tiktok' | 'reports' | 'settings'>('dashboard');
  const [selectedReportCampaign, setSelectedReportCampaign] = useState<string>('all');
  const [isSyncing, setIsSyncing] = useState<Record<string, boolean>>({});
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [sheetsUrls, setSheetsUrls] = useState<Record<string, string>>(() => {
    const saved = localStorage.getItem('criahub_sheets_urls');
    try {
      return saved ? JSON.parse(saved) : {
        meta: '',
        google: '',
        tiktok: '',
        leads: ''
      };
    } catch {
      return { meta: '', google: '', tiktok: '', leads: '' };
    }
  });

  // Persist URLs to localStorage
  useEffect(() => {
    localStorage.setItem('criahub_sheets_urls', JSON.stringify(sheetsUrls));
  }, [sheetsUrls]);
  const [isAnalyzing, setIsAnalyzing] = useState<Record<string, boolean>>({});
  const [tabInsights, setTabInsights] = useState<Record<string, string | null>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [resetConfirm, setResetConfirm] = useState(false);
  const [leadPhaseFilter, setLeadPhaseFilter] = useState('all');
  const [leadServiceFilter, setLeadServiceFilter] = useState('all');
  const [leadQualificationFilter, setLeadQualificationFilter] = useState('all');
  const [leadStatusFilter, setLeadStatusFilter] = useState('all');
  const [leadPlatformFilter, setLeadPlatformFilter] = useState('all');
  const [platformFilter, setPlatformFilter] = useState('all');
  const [sheetsUrl, setSheetsUrl] = useState(''); // Global/Legacy or fallback
  const [isImportingSheets, setIsImportingSheets] = useState(false);

  const [initialSyncStarted, setInitialSyncStarted] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const handlePlatformSync = async (platform: 'meta' | 'google' | 'tiktok' | 'leads', urlOrSilent: string | boolean = false) => {
    const silent = typeof urlOrSilent === 'boolean' ? urlOrSilent : false;
    const url = typeof urlOrSilent === 'string' ? urlOrSilent : sheetsUrls[platform];
    
    if (!url) {
      if (!silent) alert('Por favor, insira o link da planilha no campo correspondente.');
      return;
    }
    
    setIsSyncing(prev => ({ ...prev, [platform]: true }));
    try {
      const spreadsheetId = extractSpreadsheetId(url);
      if (!spreadsheetId) throw new Error('Link da planilha Google inválido.');
      
      let rows: any[][] = [];
      
      try {
        const csvData = await fetchPublicCSV(spreadsheetId);
        const results = Papa.parse(csvData, { 
          header: false,
          skipEmptyLines: 'greedy',
          dynamicTyping: true
        });
        rows = results.data as any[][];
      } catch (publicError: any) {
        console.warn('Public fetch failed, trying OAuth...', publicError);
        // If it's a known share error, bubble it up instead of trying OAuth silently
        if (publicError.message.includes('permissão') || publicError.message.includes('403')) throw publicError;

        if (!accessToken) {
          if (!silent) {
            const scopes = ['https://www.googleapis.com/auth/spreadsheets.readonly'];
            await set_up_oauth({ userConfirmedInUI: false, scopes });
            throw new Error('Acesso público negado. Autorize o acesso no painel lateral (Google Login) e tente novamente.');
          } else {
            throw new Error('Acesso não autorizado para sincronização automática.');
          }
        }
        rows = await fetchGoogleSheetData(spreadsheetId, accessToken);
      }

      if (rows && rows.length > 0) {
        const parsed = parseSheetRows(rows);
        
        // Enforce platform mapping if not present in sheet or detected as "Other"
        if (platform !== 'leads') {
          const platformLabel = platform === 'meta' ? 'Meta' : (platform === 'google' ? 'Google' : (platform === 'tiktok' ? 'TikTok' : 'Other'));
          
          parsed.campaigns.forEach(c => {
            if (!c.platform || c.platform === 'Other') c.platform = platformLabel as any;
          });
          
          parsed.leads.forEach(l => {
            if (!l.platform || l.platform === 'Other') {
              l.platform = platformLabel as any;
              l.channel = platformLabel;
            }
          });
        }

        if (parsed.campaigns.length === 0 && parsed.leads.length === 0) {
          throw new Error('Nenhum dado compatível encontrado na planilha.');
        }

        // Adjust date range if imported data is outside current view
        const allDates = [
          ...parsed.campaigns.map(c => parseISO(c.start)),
          ...parsed.leads.map(l => parseISO(l.createdAt))
        ].filter(isValid);

        if (allDates.length > 0) {
          const minDate = new Date(Math.min(...allDates.map(d => d.getTime())));
          const maxDate = new Date(Math.max(...allDates.map(d => d.getTime())));
          
          // Check if current range covers this. If not, expand/shift.
          const currentStart = parseISO(dateRange.start);
          const currentEnd = parseISO(dateRange.end);
          
          if (minDate < currentStart || maxDate > currentEnd) {
            setDateRange({
              start: format(minDate, 'yyyy-MM-dd'),
              end: format(maxDate, 'yyyy-MM-dd')
            });
            setPendingDateRange({
              start: format(minDate, 'yyyy-MM-dd'),
              end: format(maxDate, 'yyyy-MM-dd')
            });
          }
        }

        handleDataLoaded(parsed);
        if (!silent) {
          alert(`Sincronização de ${platform} concluída! ${parsed.campaigns.length} campanhas e ${parsed.leads.length} leads processados.`);
        }
      }
    } catch (error: any) {
      console.error(error);
      if (!silent) {
        alert(`Erro ao sincronizar ${platform}: ${error.message}`);
      }
    } finally {
      setIsSyncing(prev => ({ ...prev, [platform]: false }));
    }
  };

  const handleExportPDF = async () => {
    setIsExporting(true);
    try {
      const element = document.getElementById('main-content-report');
      if (!element) return;

      // Temporary styles for better PDF output
      const originalStyle = element.style.cssText;
      element.style.padding = '40px';
      element.style.background = '#f8fafc';
      element.style.width = '1200px'; // Consistent width for export

      const canvas = await html2canvas(element, {
        scale: 2, // Higher quality
        useCORS: true,
        logging: false,
        backgroundColor: '#f8fafc',
        windowWidth: 1200,
        height: element.scrollHeight,
        windowHeight: element.scrollHeight
      });

      element.style.cssText = originalStyle;

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'p',
        unit: 'px',
        format: [canvas.width / 2, canvas.height / 2]
      });

      pdf.addImage(imgData, 'PNG', 0, 0, canvas.width / 2, canvas.height / 2);
      pdf.save(`Performance_Report_${format(new Date(), 'yyyy-MM-dd')}.pdf`);
    } catch (error) {
      console.error('PDF Export Error:', error);
      alert('Erro ao gerar PDF. Tente novamente.');
    } finally {
      setIsExporting(false);
    }
  };

  // Initial Sync on Mount
  useEffect(() => {
    if (!initialSyncStarted) {
      const platforms = ['meta', 'google', 'tiktok', 'leads'] as const;
      platforms.forEach(p => {
        if (sheetsUrls[p]) {
          handlePlatformSync(p, true);
        }
      });
      setInitialSyncStarted(true);
    }
  }, [initialSyncStarted, sheetsUrls]);

  // Date Filtering State
  const [dateRange, setDateRange] = useState({
    start: format(startOfMonth(new Date()), 'yyyy-MM-dd'),
    end: format(endOfMonth(new Date()), 'yyyy-MM-dd')
  });
  const [pendingDateRange, setPendingDateRange] = useState(dateRange);
  const [isComparing, setIsComparing] = useState(false);

  // Data State - Initialized from localStorage if available, otherwise empty to respect "clear base" request
  const [campaigns, setCampaigns] = useState<CampaignData[]>(() => {
    const saved = localStorage.getItem('criahub_campaigns');
    return saved ? JSON.parse(saved) : [];
  });
  const [leads, setLeads] = useState<LeadData[]>(() => {
    const saved = localStorage.getItem('criahub_leads');
    return saved ? JSON.parse(saved) : [];
  });
  const [editingLead, setEditingLead] = useState<LeadData | null>(null);
  const [viewingLead, setViewingLead] = useState<LeadData | null>(null);

  // Persist to localStorage whenever data changes
  useEffect(() => {
    localStorage.setItem('criahub_campaigns', JSON.stringify(campaigns));
  }, [campaigns]);

  useEffect(() => {
    localStorage.setItem('criahub_leads', JSON.stringify(leads));
  }, [leads]);

  // Filtered Data based on Date Range
  const filteredData = useMemo(() => {
    const start = startOfDay(parseISO(dateRange.start));
    const end = endOfDay(parseISO(dateRange.end));

    const rangeCampaigns = campaigns.filter(c => {
      const cDate = parseISO(c.start);
      return isValid(cDate) && cDate >= start && cDate <= end;
    });

    const rangeLeads = leads.filter(l => {
      const lDate = parseISO(l.createdAt);
      return isValid(lDate) && lDate >= start && lDate <= end;
    });

    // Comparison logic
    let compCampaigns: CampaignData[] = [];
    let compLeads: LeadData[] = [];

    if (isComparing) {
      const diff = differenceInDays(end, start) + 1;
      const compStart = subDays(start, diff);
      const compEnd = subDays(end, diff);

      compCampaigns = campaigns.filter(c => {
        const cDate = parseISO(c.start);
        return isValid(cDate) && cDate >= compStart && cDate <= compEnd;
      });

      compLeads = leads.filter(l => {
        const lDate = parseISO(l.createdAt);
        return isValid(lDate) && lDate >= compStart && lDate <= compEnd;
      });
    }

    return {
      campaigns: rangeCampaigns,
      leads: rangeLeads,
      metaCampaigns: rangeCampaigns.filter(c => c.platform === 'Meta'),
      googleCampaigns: rangeCampaigns.filter(c => c.platform === 'Google'),
      tiktokCampaigns: rangeCampaigns.filter(c => c.platform === 'TikTok'),
      metaLeads: rangeLeads.filter(l => l.platform === 'Meta'),
      googleLeads: rangeLeads.filter(l => l.platform === 'Google'),
      tiktokLeads: rangeLeads.filter(l => l.platform === 'TikTok'),
      compCampaigns,
      compLeads
    };
  }, [campaigns, leads, dateRange, isComparing]);

  const { 
    campaigns: currentCampaigns, 
    leads: currentLeads, 
    metaCampaigns, 
    googleCampaigns, 
    tiktokCampaigns,
    metaLeads,
    googleLeads,
    tiktokLeads,
    compCampaigns, 
    compLeads 
  } = filteredData;

  const handleDataLoaded = (data: { campaigns?: CampaignData[], leads?: LeadData[] }) => {
    if (data.campaigns) {
      setCampaigns(prev => {
        // 1. Process INCOMING data first to aggregate breakdowns (daily, regional, ad-level)
        const incomingMap = new Map<string, CampaignData>();
        data.campaigns!.forEach(c => {
          const key = `${c.name}_${c.start}_${c.adSet}_${c.country}_${c.platform}`;
          const existing = incomingMap.get(key);
          const amountSpentValue = Number(c.amountSpent) || 0;
          
          if (existing) {
            incomingMap.set(key, {
              ...existing,
              amountSpent: (existing.amountSpent || 0) + amountSpentValue,
              impressions: (Number(existing.impressions) || 0) + (Number(c.impressions) || 0),
              reach: (Number(existing.reach) || 0) + (Number(c.reach) || 0),
              results: (Number(existing.results) || 0) + (Number(c.results) || 0),
            });
          } else {
            incomingMap.set(key, { ...c, amountSpent: amountSpentValue });
          }
        });

        // 2. Clear out any older records that match these keys (Upsert logic)
        const finalMap = new Map<string, CampaignData>();
        prev.forEach(c => finalMap.set(`${c.name}_${c.start}_${c.adSet}_${c.country}_${c.platform}`, c));
        
        incomingMap.forEach((c, key) => {
          // If we had this campaign/set/country/date combo before, the NEW import replaces its total
          finalMap.set(key, c);
        });
        
        return Array.from(finalMap.values());
      });
    }

    if (data.leads) {
      setLeads(prev => {
        const existingMap = new Map<string, LeadData>();
        prev.forEach(l => existingMap.set(l.id || l.email || l.name, l));

        data.leads!.forEach(l => {
          const key = l.id || l.email || l.name;
          const existing = existingMap.get(key);
          existingMap.set(key, {
            ...(existing || {}),
            ...l
          });
        });

        return Array.from(existingMap.values());
      });
    }
  };

  const clearSystem = () => {
    localStorage.removeItem('criahub_campaigns');
    localStorage.removeItem('criahub_leads');
    setCampaigns([]);
    setLeads([]);
    setTabInsights({});
    setActiveTab('dashboard');
    setResetConfirm(false);
  };

  const updateLead = (updatedLead: LeadData) => {
    setLeads(prev => prev.map(l => l.id === updatedLead.id ? updatedLead : l));
    setEditingLead(null);
  };

  const activePlatformCampaigns = useMemo(() => {
    if (activeTab === 'meta') return metaCampaigns;
    if (activeTab === 'google') return googleCampaigns;
    if (activeTab === 'tiktok') return tiktokCampaigns;
    return currentCampaigns;
  }, [activeTab, metaCampaigns, googleCampaigns, tiktokCampaigns, currentCampaigns]);

  const activePlatformLeads = useMemo(() => {
    if (activeTab === 'meta') return metaLeads;
    if (activeTab === 'google') return googleLeads;
    if (activeTab === 'tiktok') return tiktokLeads;
    return currentLeads;
  }, [activeTab, metaLeads, googleLeads, tiktokLeads, currentLeads]);

  const totalSpend = useMemo(() => activePlatformCampaigns.reduce((acc, curr) => acc + (Number(curr.amountSpent) || 0), 0), [activePlatformCampaigns]);
  const totalAdsLeads = useMemo(() => activePlatformCampaigns.reduce((acc, curr) => acc + (Number(curr.results) || 0), 0), [activePlatformCampaigns]);
  const totalLeads = useMemo(() => activePlatformLeads.length, [activePlatformLeads]);
  const totalCRMLeads = totalLeads;
  const totalReach = useMemo(() => activePlatformCampaigns.reduce((acc, curr) => acc + (Number(curr.reach) || 0), 0), [activePlatformCampaigns]);
  const avgCostPerLead = useMemo(() => totalAdsLeads > 0 ? totalSpend / totalAdsLeads : 0, [totalSpend, totalAdsLeads]);
  const totalConverted = useMemo(() => activePlatformLeads.filter(l => l.status === 'Success' || l.phase === 'Venda concluída').length, [activePlatformLeads]);
  const totalRevenue = useMemo(() => activePlatformLeads.reduce((acc, l) => acc + ((l.status === 'Success' || l.phase === 'Venda concluída') ? (l.value || 0) : 0), 0), [activePlatformLeads]);
  const totalLost = useMemo(() => activePlatformLeads.filter(l => l.status === 'Failure' || l.phase === 'Perdido').length, [activePlatformLeads]);
  const conversionROIRate = useMemo(() => activePlatformLeads.length > 0 ? (totalConverted / activePlatformLeads.length) * 100 : 0, [totalConverted, activePlatformLeads]);

  // Comparison Stats
  const prevStats = useMemo(() => {
    if (!isComparing) return null;
    const spend = compCampaigns.reduce((acc, curr) => acc + (Number(curr.amountSpent) || 0), 0);
    const adsLeadsCount = compCampaigns.reduce((acc, curr) => acc + (Number(curr.results) || 0), 0);
    const cpl = adsLeadsCount > 0 ? spend / adsLeadsCount : 0;
    const converted = compLeads.filter(l => l.phase === 'Venda concluída').length;
    return { spend, adsLeadsCount, cpl, converted };
  }, [compCampaigns, compLeads, isComparing]);

  const getTrend = (current: number, previous: number | undefined) => {
    if (!previous || previous === 0) return null;
    const change = ((current - previous) / previous) * 100;
    return {
      value: `${change > 0 ? '+' : ''}${change.toFixed(1)}%`,
      positive: change > 0
    };
  };

  // Derived Daily Stats for charting
  const dailyStats = useMemo(() => {
    const stats: Map<string, DailyStats & { sales: number }> = new Map();
    
    // Process current period
    currentCampaigns.forEach(c => {
      const date = c.start ? formatSafeDate(c.start, 'yyyy-MM-dd') : format(new Date(), 'yyyy-MM-dd');
      const existing = stats.get(date) || { date, spend: 0, impressions: 0, reach: 0, leads: 0, sales: 0 };
      stats.set(date, {
        ...existing,
        spend: existing.spend + (Number(c.amountSpent) || 0),
        impressions: existing.impressions + (Number(c.impressions) || 0),
        reach: existing.reach + (Number(c.reach) || 0),
      });
    });

    currentLeads.forEach(l => {
      const date = formatSafeDate(l.createdAt, 'yyyy-MM-dd');
      const existing = stats.get(date) || { date, spend: 0, impressions: 0, reach: 0, leads: 0, sales: 0 };
      stats.set(date, {
        ...existing,
        leads: existing.leads + 1,
        sales: existing.sales + (l.phase === 'Venda concluída' ? 1 : 0)
      });
    });

    return Array.from(stats.values()).sort((a, b) => a.date.localeCompare(b.date));
  }, [currentCampaigns, currentLeads]);

  // Specific daily stats for Google Ads to power specialized charts
  const googleDailyStats = useMemo(() => {
    const statsMap: Map<string, any> = new Map();
    googleCampaigns.forEach(c => {
      const date = c.start ? formatSafeDate(c.start, 'yyyy-MM-dd') : format(new Date(), 'yyyy-MM-dd');
      const existing = statsMap.get(date) || { 
        date, 
        spend: 0, 
        revenue: 0, 
        clicks: 0, 
        impressions: 0, 
        results: 0,
        convValue: 0
      };
      
      statsMap.set(date, {
        ...existing,
        spend: existing.spend + (c.amountSpent || 0),
        revenue: existing.revenue + (c.revenue || 0),
        clicks: existing.clicks + (c.clicks || 0),
        impressions: existing.impressions + (c.impressions || 0),
        results: existing.results + (c.results || 0),
        convValue: existing.convValue + (c.revenue || 0)
      });
    });
    
    return Array.from(statsMap.values())
      .sort((a, b) => a.date.localeCompare(b.date))
      .map(s => ({
        ...s,
        displayDate: format(parseISO(s.date), 'dd MMM', { locale: ptBR }),
        ctr: s.impressions > 0 ? (s.clicks / s.impressions) * 100 : 0,
        roas: s.spend > 0 ? s.revenue / s.spend : 0,
        cpc: s.clicks > 0 ? s.spend / s.clicks : 0,
        convRate: s.clicks > 0 ? (s.results / s.clicks) * 100 : 0
      }));
  }, [googleCampaigns]);

  // Specific daily stats for Leads
  const leadsDailyStats = useMemo(() => {
    const statsMap: Map<string, any> = new Map();
    currentLeads.forEach(l => {
      const date = formatSafeDate(l.createdAt, 'yyyy-MM-dd');
      const existing = statsMap.get(date) || { 
        date, 
        count: 0, 
        closedValue: 0,
        closedCount: 0,
        quenteCount: 0,
        mornoCount: 0,
        frioCount: 0
      };
      
      statsMap.set(date, {
        ...existing,
        count: existing.count + 1,
        closedValue: existing.closedValue + (l.value || 0),
        closedCount: existing.closedCount + (l.phase === 'Venda concluída' ? 1 : 0),
        quenteCount: existing.quenteCount + (l.qualification === 'Quente' ? 1 : 0),
        mornoCount: existing.mornoCount + (l.qualification === 'Morno' ? 1 : 0),
        frioCount: existing.frioCount + (l.qualification === 'Frio' ? 1 : 0)
      });
    });
    
    return Array.from(statsMap.values())
      .sort((a, b) => a.date.localeCompare(b.date))
      .map(s => ({
        ...s,
        displayDate: format(parseISO(s.date), 'dd MMM', { locale: ptBR }),
      }));
  }, [currentLeads]);
  // Specific daily stats for Meta Ads
  const metaDailyStats = useMemo(() => {
    const statsMap: Map<string, any> = new Map();
    metaCampaigns.forEach(c => {
      const date = c.start ? formatSafeDate(c.start, 'yyyy-MM-dd') : format(new Date(), 'yyyy-MM-dd');
      const existing = statsMap.get(date) || { 
        date, 
        spend: 0, 
        leads: 0, 
        clicks: 0, 
        impressions: 0, 
        reach: 0,
        frequency: 0
      };
      
      statsMap.set(date, {
        ...existing,
        spend: existing.spend + (c.amountSpent || 0),
        leads: existing.leads + (c.results || 0),
        clicks: existing.clicks + (c.clicks || 0),
        impressions: existing.impressions + (c.impressions || 0),
        reach: existing.reach + (c.reach || 0),
      });
    });
    
    return Array.from(statsMap.values())
      .sort((a, b) => a.date.localeCompare(b.date))
      .map(s => ({
        ...s,
        displayDate: format(parseISO(s.date), 'dd MMM', { locale: ptBR }),
        ctr: s.impressions > 0 ? (s.clicks / s.impressions) * 100 : 0,
        cpl: s.leads > 0 ? s.spend / s.leads : 0,
        cpc: s.clicks > 0 ? s.spend / s.clicks : 0,
        frequency: s.reach > 0 ? s.impressions / s.reach : 1
      }));
  }, [metaCampaigns]);

  const metaBreakdown = useMemo(() => {
    const campaignsMap = new Map<string, {
      name: string;
      spend: number;
      results: number;
      clicks: number;
      impressions: number;
      reach: number;
      status: string;
      adSets: { name: string; spend: number; results: number; clicks: number; impressions: number }[];
    }>();

    metaCampaigns.forEach(c => {
      let campaign = campaignsMap.get(c.name);
      if (!campaign) {
        campaign = {
          name: c.name,
          spend: 0,
          results: 0,
          clicks: 0,
          impressions: 0,
          reach: 0,
          status: c.status,
          adSets: []
        };
        campaignsMap.set(c.name, campaign);
      }

      campaign.spend += (c.amountSpent || 0);
      campaign.results += (c.results || 0);
      campaign.clicks += (c.clicks || 0);
      campaign.impressions += (c.impressions || 0);
      campaign.reach += (c.reach || 0);

      const adSetName = c.adSet || 'Default Ad Set';
      let adSet = campaign.adSets.find(as => as.name === adSetName);
      if (!adSet) {
        adSet = { name: adSetName, spend: 0, results: 0, clicks: 0, impressions: 0 };
        campaign.adSets.push(adSet);
      }
      adSet.spend += (c.amountSpent || 0);
      adSet.results += (c.results || 0);
      adSet.clicks += (c.clicks || 0);
      adSet.impressions += (c.impressions || 0);
    });

    return Array.from(campaignsMap.values()).sort((a, b) => b.spend - a.spend);
  }, [metaCampaigns]);

  const googleBreakdown = useMemo(() => {
    const campaignsMap = new Map<string, {
      name: string;
      spend: number;
      revenue: number;
      clicks: number;
      impressions: number;
      status: string;
      adSets: { name: string; spend: number; revenue: number; clicks: number; impressions: number }[];
    }>();

    googleCampaigns.forEach(c => {
      let campaign = campaignsMap.get(c.name);
      if (!campaign) {
        campaign = {
          name: c.name,
          spend: 0,
          revenue: 0,
          clicks: 0,
          impressions: 0,
          status: c.status,
          adSets: []
        };
        campaignsMap.set(c.name, campaign);
      }

      campaign.spend += (c.amountSpent || 0);
      campaign.revenue += (c.revenue || 0);
      campaign.clicks += (c.clicks || 0);
      campaign.impressions += (c.impressions || 0);

      const adSetName = c.adSet || 'Default Group';
      let adSet = campaign.adSets.find(as => as.name === adSetName);
      if (!adSet) {
        adSet = { name: adSetName, spend: 0, revenue: 0, clicks: 0, impressions: 0 };
        campaign.adSets.push(adSet);
      }
      adSet.spend += (c.amountSpent || 0);
      adSet.revenue += (c.revenue || 0);
      adSet.clicks += (c.clicks || 0);
      adSet.impressions += (c.impressions || 0);
    });

    return Array.from(campaignsMap.values()).sort((a, b) => b.spend - a.spend);
  }, [googleCampaigns]);

  const tiktokBreakdown = useMemo(() => {
    const campaignsMap = new Map<string, {
      name: string;
      spend: number;
      results: number;
      clicks: number;
      impressions: number;
      status: string;
      adSets: { name: string; spend: number; results: number; clicks: number; impressions: number }[];
    }>();

    tiktokCampaigns.forEach(c => {
      let campaign = campaignsMap.get(c.name);
      if (!campaign) {
        campaign = {
          name: c.name,
          spend: 0,
          results: 0,
          clicks: 0,
          impressions: 0,
          status: c.status,
          adSets: []
        };
        campaignsMap.set(c.name, campaign);
      }

      campaign.spend += (c.amountSpent || 0);
      campaign.results += (c.results || 0);
      campaign.clicks += (c.clicks || 0);
      campaign.impressions += (c.impressions || 0);

      const adSetName = c.adSet || 'Default Ad Group';
      let adSet = campaign.adSets.find(as => as.name === adSetName);
      if (!adSet) {
        adSet = { name: adSetName, spend: 0, results: 0, clicks: 0, impressions: 0 };
        campaign.adSets.push(adSet);
      }
      adSet.spend += (c.amountSpent || 0);
      adSet.results += (c.results || 0);
      adSet.clicks += (c.clicks || 0);
      adSet.impressions += (c.impressions || 0);
    });

    return Array.from(campaignsMap.values()).sort((a, b) => b.spend - a.spend);
  }, [tiktokCampaigns]);

  const handleSync = () => {
    setIsSyncing(prev => ({ ...prev, general: true }));
    setTimeout(() => setIsSyncing(prev => ({ ...prev, general: false })), 2000);
  };

  const handleGoogleSheetsImport = async () => {
    const spreadsheetId = extractSpreadsheetId(sheetsUrl);
    if (!spreadsheetId) {
      alert('Por favor, insira um link válido do Google Sheets.');
      return;
    }

    if (!accessToken) {
      // Step 1: OAuth Setup
      const scopes = ['https://www.googleapis.com/auth/spreadsheets.readonly'];
      await set_up_oauth({ userConfirmedInUI: false, scopes });
      alert('Por favor, autorize o acesso no painel lateral e tente novamente.');
      return;
    }

    setIsImportingSheets(true);
    try {
      const rows = await fetchGoogleSheetData(spreadsheetId, accessToken);
      const { campaigns: newCamps, leads: newLeads } = parseSheetRows(rows);
      handleDataLoaded({ campaigns: newCamps, leads: newLeads });
      alert(`Sucesso! Importado ${newCamps.length} campanhas e ${newLeads.length} leads.`);
      setSheetsUrl('');
    } catch (error) {
      console.error(error);
      alert('Erro ao importar dados. Verifique a permissão da planilha.');
    } finally {
      setIsImportingSheets(false);
    }
  };

  const handleUpdateLeadStatus = (id: string, status: 'Success' | 'Failure' | 'In Progress') => {
    setLeads(prev => prev.map(l => 
      l.id === id ? { 
        ...l, 
        status, 
        phase: status === 'Success' ? 'Venda concluída' : (status === 'Failure' ? 'Perdido' : l.phase) 
      } : l
    ));
  };

  const campaignLeadMatrix = useMemo(() => {
    return currentCampaigns.map(c => {
      const relatedLeads = currentLeads.filter(l => 
        (l.campaignId && l.campaignId === (c as any).campaignId) || 
        (l.campaignName && l.campaignName === c.name) ||
        (l.source && l.source === c.name)
      );
      
      const leadCount = relatedLeads.length;
      const inProgressCount = relatedLeads.filter(l => l.phase === 'Em progresso').length;
      const conversionRate = c.results && c.results > 0 ? (leadCount / c.results) * 100 : 0;
      const cpl = leadCount > 0 ? c.amountSpent / leadCount : 0;

      return {
        ...c,
        leadCount,
        inProgressCount,
        realConversion: conversionRate,
        realCpl: cpl,
        roas: c.roas,
        clicks: c.clicks,
        ctr: c.ctr,
        cpc: c.cpc
      };
    }).sort((a, b) => (b.leadCount || 0) - (a.leadCount || 0));
  }, [currentCampaigns, currentLeads]);

  const reportStats = useMemo(() => {
    let filteredCamps = campaignLeadMatrix;
    if (selectedReportCampaign !== 'all') {
      filteredCamps = campaignLeadMatrix.filter(c => c.name === selectedReportCampaign);
    }

    const spend = filteredCamps.reduce((acc, c) => acc + c.amountSpent, 0);
    const metaClicks = filteredCamps.reduce((acc, c) => acc + (c.results || 0), 0);
    const leadsCount = filteredCamps.reduce((acc, c) => acc + c.leadCount, 0);
    const inProgress = filteredCamps.reduce((acc, c) => acc + c.inProgressCount, 0);
    const impressions = filteredCamps.reduce((acc, c) => acc + c.impressions, 0);
    const reach = filteredCamps.reduce((acc, c) => acc + c.reach, 0);
    const totalConvertedInPeriod = currentLeads.filter(l => 
      l.phase === 'Venda concluída' && 
      (selectedReportCampaign === 'all' || l.campaignName === selectedReportCampaign || l.source === selectedReportCampaign)
    ).length;
    
    const conversion = metaClicks > 0 ? (leadsCount / metaClicks) * 100 : 0;
    const salesRate = leadsCount > 0 ? (totalConvertedInPeriod / leadsCount) * 100 : 0;
    const cpl = leadsCount > 0 ? spend / leadsCount : 0;

    return {
      spend, metaClicks, leadsCount, inProgress, impressions, reach, conversion, cpl, totalConverted: totalConvertedInPeriod, salesRate
    };
  }, [campaignLeadMatrix, selectedReportCampaign, currentLeads]);

  const runAIAnalysis = async (tab: string = 'dashboard') => {
    setIsAnalyzing(prev => ({ ...prev, [tab]: true }));
    
    // Derived metrics
    const metaClicks = currentCampaigns.reduce((acc, c) => acc + (Number(c.results) || 0), 0);
    const conversionRate = metaClicks > 0 ? ((totalLeads / metaClicks) * 100).toFixed(1) : "0";
    const salesConv = totalLeads > 0 ? ((totalConverted / totalLeads) * 100).toFixed(1) : "0";
    
    const metrics = {
      totalSpend,
      totalLeads,
      totalConverted,
      avgCostPerLead: avgCostPerLead.toFixed(2),
      conversionRate,
      salesConv
    };
    
    setTabInsights(prev => ({ ...prev, [tab]: null }));
    const insight = await getAIInsight(metrics, currentCampaigns, currentLeads, tab);
    setTabInsights(prev => ({ ...prev, [tab]: insight }));
    setIsAnalyzing(prev => ({ ...prev, [tab]: false }));
  };

  const filteredLeads = useMemo(() => {
    return currentLeads.filter(l => {
      const matchesSearch = l.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                           (l.email?.toLowerCase().includes(searchQuery.toLowerCase())) ||
                           (l.notes?.toLowerCase().includes(searchQuery.toLowerCase()));
      const matchesPhase = leadPhaseFilter === 'all' || l.phase === leadPhaseFilter;
      const matchesQualification = leadQualificationFilter === 'all' || l.qualification === leadQualificationFilter;
      const matchesStatus = leadStatusFilter === 'all' || l.status === leadStatusFilter;
      const matchesPlatform = leadPlatformFilter === 'all' || l.platform === leadPlatformFilter;
      const matchesService = leadServiceFilter === 'all' || 
                            (l.serviceRequested && l.serviceRequested.toLowerCase().includes(leadServiceFilter.toLowerCase())) ||
                            (l.notes && l.notes.toLowerCase().includes(leadServiceFilter.toLowerCase()));
      
      return matchesSearch && matchesPhase && matchesQualification && matchesService && matchesStatus && matchesPlatform;
    }).sort((a, b) => {
      const dateA = new Date(a.createdAt).getTime();
      const dateB = new Date(b.createdAt).getTime();
      return dateB - dateA;
    });
  }, [currentLeads, searchQuery, leadPhaseFilter, leadQualificationFilter, leadServiceFilter, leadStatusFilter, leadPlatformFilter]);

  const activeSyncs = Object.values(isSyncing).filter(Boolean).length;
  const totalWithUrls = Object.values(sheetsUrls).filter(Boolean).length;
  const syncPercent = totalWithUrls > 0 ? Math.round(((totalWithUrls - activeSyncs) / totalWithUrls) * 100) : 0;

  return (
    <div className="flex min-h-screen bg-[#F8FAFC] text-slate-900">
      {/* Global Sync Indicator */}
      {activeSyncs > 0 && (
        <div className="fixed top-0 left-64 right-0 h-1 bg-indigo-100 z-[100]">
          <motion.div 
            className="h-full bg-indigo-600 shadow-[0_0_10px_rgba(79,70,229,0.5)]"
            initial={{ width: 0 }}
            animate={{ width: `${syncPercent}%` }}
            transition={{ duration: 0.5 }}
          />
          <div className="absolute top-2 right-4 bg-white/90 backdrop-blur-md px-4 py-2 rounded-2xl text-[10px] font-black tracking-widest uppercase text-indigo-600 shadow-xl border border-indigo-100 flex items-center gap-3">
            <RefreshCw size={12} className="animate-spin" />
            Sincronizando: {syncPercent}%
          </div>
        </div>
      )}

      {/* Sidebar - Dark Elite BI Console */}
      <aside className="fixed left-0 top-0 h-full w-64 bg-[#0A0D14] text-white flex flex-col z-[50] shadow-[10px_0_60px_rgba(0,0,0,0.2)] border-r border-white/5">
        <div className="p-10">
          <div className="flex items-center gap-4 group transition-all duration-500 hover:scale-105">
            <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center shadow-[0_0_20px_rgba(79,70,229,0.5)] group-hover:rotate-6 transition-all border border-white/20">
              <Layers className="text-white" size={26} />
            </div>
            <div>
              <h1 className="text-xl font-black tracking-tighter font-display leading-none">CriaHub.pt</h1>
              <p className="text-[10px] font-black uppercase tracking-[0.3em] text-indigo-400 mt-1.5 leading-none">Ads Manager</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 px-5 space-y-10 mt-4 overflow-y-auto custom-scrollbar">
          <div className="space-y-3">
            <p className="px-5 text-[10px] font-black text-slate-500 uppercase tracking-[0.25em] mb-4">Principal</p>
            <NavItem 
              icon={<LayoutDashboard size={20} />} 
              label="Dashboard Geral" 
              active={activeTab === 'dashboard'} 
              onClick={() => setActiveTab('dashboard')} 
            />
          </div>

          <div className="space-y-4">
            <p className="px-5 text-[10px] font-black text-slate-500 uppercase tracking-[0.25em]">Plataformas</p>
            <div className="space-y-2">
              <NavItem 
                icon={<Megaphone size={20} />} 
                label="Meta Ads" 
                active={activeTab === 'meta'} 
                onClick={() => setActiveTab('meta')} 
              />
              <NavItem 
                icon={<Globe size={20} />} 
                label="Google Ads" 
                active={activeTab === 'google'} 
                onClick={() => setActiveTab('google')} 
              />
              <NavItem 
                icon={<Smartphone size={20} />} 
                label="TikTok Ads" 
                active={activeTab === 'tiktok'} 
                onClick={() => setActiveTab('tiktok')} 
              />
            </div>
          </div>

          <div className="space-y-4">
            <p className="px-5 text-[10px] font-black text-slate-500 uppercase tracking-[0.25em]">Gestão</p>
            <div className="space-y-2">
              <NavItem 
                icon={<Users size={20} />} 
                label="Base de Leads" 
                active={activeTab === 'leads'} 
                onClick={() => setActiveTab('leads')} 
              />
              <NavItem 
                icon={<BrainCircuit size={20} />} 
                label="Insights AI" 
                active={activeTab === 'reports'} 
                onClick={() => setActiveTab('reports')} 
              />
            </div>
          </div>

          <NavItem 
            icon={<Settings size={20} />} 
            label="Configurações" 
            active={activeTab === 'settings'} 
            onClick={() => setActiveTab('settings')} 
          />
        </nav>

        <div className="p-8 border-t border-white/5">
          <div className="bg-white/5 p-6 rounded-[24px] border border-white/10 relative overflow-hidden group hover:bg-white/10 transition-all duration-300">
            <div className="absolute top-0 right-0 w-20 h-20 bg-indigo-500/10 blur-2xl rounded-full" />
            <p className="text-[10px] uppercase font-black text-indigo-400 mb-3 tracking-widest leading-none">Plano ProAtive</p>
            <div className="flex items-center justify-between relative z-10">
              <span className="text-sm font-black text-slate-200">CriaHub Agency</span>
              <div className="w-2.5 h-2.5 bg-indigo-500 rounded-full shadow-[0_0_12px_rgba(79,70,229,0.6)]" />
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 ml-64 p-10 lg:p-14 min-h-screen bg-[#F8FAFC]">
        {/* Header */}
        <header className="flex flex-col lg:flex-row justify-between items-start lg:items-center mb-14 gap-10">
          <div>
            <h2 className="text-4xl font-black tracking-tighter mb-2 text-slate-900 font-display">
              {activeTab === 'dashboard' && 'Visão Geral'}
              {activeTab === 'meta' && 'Performance Meta Ads'}
              {activeTab === 'google' && 'Performance Google Ads'}
              {activeTab === 'tiktok' && 'Performance TikTok Ads'}
              {activeTab === 'leads' && 'Gestão de Leads'}
              {activeTab === 'reports' && 'Relatório de Inteligência'}
              {activeTab === 'settings' && 'Gestão de Sistema'}
            </h2>
            <p className="text-slate-400 text-base font-medium italic">Olá, bem-vindo ao portal CriaHub. Dados atualizados até hoje.</p>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl p-1 shadow-sm">
              <input 
                type="date" 
                value={pendingDateRange.start}
                onChange={(e) => setPendingDateRange(prev => ({ ...prev, start: e.target.value }))}
                className="bg-transparent border-none text-xs font-bold text-slate-700 outline-none px-2"
              />
              <span className="text-slate-300 text-xs text-[10px] font-black uppercase">até</span>
              <input 
                type="date" 
                value={pendingDateRange.end}
                onChange={(e) => setPendingDateRange(prev => ({ ...prev, end: e.target.value }))}
                className="bg-transparent border-none text-xs font-bold text-slate-700 outline-none px-2"
              />
              <button 
                onClick={() => setDateRange(pendingDateRange)}
                className="px-3 py-1.5 bg-indigo-50 text-indigo-600 rounded-lg text-[10px] font-black uppercase hover:bg-indigo-100 transition-all border border-indigo-100"
              >
                Atualizar
              </button>
              <button 
                onClick={() => setIsComparing(!isComparing)}
                className={cn(
                  "ml-2 flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-black uppercase transition-all",
                  isComparing ? "bg-indigo-600 text-white shadow-md shadow-indigo-200" : "bg-slate-50 text-slate-400 hover:text-slate-600"
                )}
              >
                <History size={12} />
                Comparar
              </button>

              <div className="w-[1px] bg-slate-100 mx-2 self-stretch" />
              
              <div className="flex gap-1">
                <button 
                  onClick={() => {
                    const r = { start: format(startOfMonth(new Date()), 'yyyy-MM-dd'), end: format(endOfMonth(new Date()), 'yyyy-MM-dd') };
                    setDateRange(r);
                    setPendingDateRange(r);
                  }}
                  className={cn(
                    "px-2 py-1.5 rounded-lg text-[10px] font-black uppercase transition-all",
                    dateRange.start === format(startOfMonth(new Date()), 'yyyy-MM-dd') ? "bg-slate-900 text-white" : "text-slate-400 hover:text-slate-600"
                  )}
                >
                  Mês
                </button>
                <button 
                  onClick={() => {
                    const r = { start: '2000-01-01', end: format(new Date(), 'yyyy-MM-dd') };
                    setDateRange(r);
                    setPendingDateRange(r);
                  }}
                  className={cn(
                    "px-2 py-1.5 rounded-lg text-[10px] font-black uppercase transition-all",
                    dateRange.start === '2000-01-01' ? "bg-slate-900 text-white" : "text-slate-400 hover:text-slate-600"
                  )}
                >
                  Tudo
                </button>
                <button 
                  onClick={() => {
                    const r = { start: format(subDays(new Date(), 7), 'yyyy-MM-dd'), end: format(new Date(), 'yyyy-MM-dd') };
                    setDateRange(r);
                    setPendingDateRange(r);
                  }}
                  className={cn(
                    "px-2 py-1.5 rounded-lg text-[10px] font-black uppercase transition-all",
                    dateRange.start === format(subDays(new Date(), 7), 'yyyy-MM-dd') ? "bg-slate-900 text-white" : "text-slate-400 hover:text-slate-600"
                  )}
                >
                  7D
                </button>
              </div>
            </div>
            
            <button 
              onClick={handleSync}
              disabled={!!isSyncing['general']}
              className="flex items-center gap-2 px-6 py-2.5 bg-slate-900 text-white rounded-xl text-sm font-bold shadow-lg hover:bg-slate-800 transition-all disabled:opacity-50"
            >
              <RefreshCw size={16} className={isSyncing['general'] ? "animate-spin" : ""} />
              {isSyncing['general'] ? 'Sincronizando...' : 'Sincronizar CRM'}
            </button>
          </div>
        </header>

        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-indigo-700 bg-indigo-50 px-3 py-1.5 rounded-full border border-indigo-100">
            <div className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-pulse" />
            Meta Ads API: Conectado
          </div>
          <button 
            onClick={handleExportPDF}
            disabled={isExporting}
            className="text-xs font-bold uppercase tracking-widest text-indigo-600 hover:underline flex items-center gap-1.5 p-1 disabled:opacity-50"
          >
            <ArrowUpRight size={14} />
            {isExporting ? 'Processando...' : 'Exportar Relatório PDF'}
          </button>
        </div>

        <AnimatePresence mode="wait">
          <div id="main-content-report">
            {activeTab === 'dashboard' && (
              <motion.div 
                key="dashboard"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-8"
            >
              {/* Stats Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard 
                  label="Investimento Meta" 
                  value={`€${totalSpend.toLocaleString('pt-PT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`} 
                  trend={getTrend(totalSpend, prevStats?.spend)?.value} 
                  positive={getTrend(totalSpend, prevStats?.spend)?.positive} 
                  icon={Globe}
                />
                <StatCard 
                  label="Resultados Ads" 
                  value={totalAdsLeads.toString()} 
                  trend={getTrend(totalAdsLeads, prevStats?.adsLeadsCount)?.value} 
                  positive={getTrend(totalAdsLeads, prevStats?.adsLeadsCount)?.positive} 
                  icon={Users}
                />
                <StatCard 
                  label="Leads no CRM" 
                  value={totalCRMLeads.toString()} 
                  trend="Base de Contatos"
                  positive={true} 
                  icon={Target}
                />
                <StatCard 
                  label="Custo p/ Resultado" 
                  value={`€${avgCostPerLead.toLocaleString('pt-PT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`} 
                  trend={getTrend(avgCostPerLead, prevStats?.cpl)?.value} 
                  positive={!(getTrend(avgCostPerLead, prevStats?.cpl)?.positive)} 
                  inverseTrendColor={true} 
                  icon={RefreshCw}
                />
              </div>

              {/* Performance Chart - Focused on Leads */}
              <div className="premium-card !p-10 relative group overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-full dot-pattern pointer-events-none" />
                <div className="relative z-10">
                  <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-12 gap-6">
                    <div>
                      <h3 className="text-2xl font-black text-slate-800 tracking-tight mb-2">Engenharia de Conversão</h3>
                      <p className="text-sm text-slate-500 font-medium">Fluxo volumétrico de captação vs eficiência transacional em tempo real</p>
                    </div>
                    <div className="flex flex-wrap gap-8 text-[10px] font-black uppercase tracking-widest backdrop-blur-md bg-white/50 p-4 rounded-[24px] border border-slate-100 shadow-sm">
                      <div className="flex items-center gap-3">
                        <div className="w-3 h-3 rounded-full bg-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.5)] neon-glow-cyan" />
                        <span className="text-slate-600">Volume Leads</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="w-3 h-3 rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(16,185,129,0.5)] neon-glow-emerald" />
                        <span className="text-slate-600">Vendas</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="w-3 h-3 rounded-xl bg-indigo-500 shadow-[0_0_10px_rgba(99,102,241,0.3)] neon-glow-indigo" />
                        <span className="text-slate-600">Investimento</span>
                      </div>
                    </div>
                  </div>
                  <div className="min-h-[500px] w-full">
                    <ResponsiveContainer width="100%" height={500}>
                      <AreaChart data={dailyStats} margin={{ top: 20, right: 30, left: 10, bottom: 20 }}>
                        <defs>
                          <linearGradient id="colorSpend" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#6366f1" stopOpacity={0.08}/>
                            <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                          </linearGradient>
                          <linearGradient id="colorLeads" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#22d3ee" stopOpacity={0.35}/>
                            <stop offset="95%" stopColor="#22d3ee" stopOpacity={0}/>
                          </linearGradient>
                          <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#10b981" stopOpacity={0.35}/>
                            <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                        <XAxis 
                          dataKey="date" 
                          stroke="#94a3b8" 
                          fontSize={10} 
                          fontWeight="800"
                          tickLine={false} 
                          axisLine={false}
                          tickFormatter={(str) => formatSafeDate(str, 'dd MMM')}
                          dy={15}
                        />
                        <YAxis 
                          yAxisId="left"
                          hide
                          domain={['auto', 'auto']}
                        />
                        <YAxis 
                          yAxisId="right"
                          orientation="right"
                          stroke="#94a3b8" 
                          fontSize={10} 
                          fontWeight="800" 
                          tickLine={false} 
                          axisLine={false} 
                          tickFormatter={(val) => `€${val}`}
                          dx={10}
                        />
                        <Tooltip 
                          content={<CustomTooltip />} 
                          cursor={{ stroke: '#6366f1', strokeWidth: 1.5, strokeDasharray: '6 6' }}
                        />
                        
                        <Area 
                          yAxisId="right"
                          type="monotone" 
                          dataKey="spend" 
                          name="Investimento"
                          stroke="#6366f1" 
                          strokeWidth={2} 
                          strokeDasharray="8 4"
                          fillOpacity={1} 
                          fill="url(#colorSpend)" 
                        />
                        
                        <Area 
                          yAxisId="left"
                          type="monotone" 
                          dataKey="leads" 
                          name="Volume Leads"
                          stroke="#22d3ee" 
                          strokeWidth={6} 
                          fillOpacity={1} 
                          fill="url(#colorLeads)" 
                          animationDuration={1500}
                          dot={{ r: 6, fill: '#22d3ee', strokeWidth: 3, stroke: '#fff' }}
                          activeDot={{ r: 9 }}
                        />
                        <Area 
                          yAxisId="left" 
                          type="monotone" 
                          dataKey="sales" 
                          name="Vendas"
                          stroke="#10b981" 
                          strokeWidth={4} 
                          fillOpacity={1} 
                          fill="url(#colorSales)" 
                          animationDuration={2000}
                          dot={{ r: 5, fill: '#10b981', strokeWidth: 3, stroke: '#fff' }}
                          activeDot={{ r: 8 }}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* Bottom Row */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="dashboard-card">
                  <h3 className="text-lg font-bold mb-6">Investimento por País</h3>
                  <div className="min-h-[250px] w-full">
                    <ResponsiveContainer width="100%" height={250}>
                      <BarChart data={groupCampaignsByCountry(currentCampaigns)} layout="vertical">
                        <CartesianGrid strokeDasharray="3 3" stroke="#2D323A" horizontal={false} vertical={false} />
                        <XAxis type="number" hide />
                        <YAxis 
                          type="category" 
                          dataKey="country" 
                          stroke="#94A3B8" 
                          fontSize={12} 
                          width={40}
                          tickLine={false}
                          axisLine={false}
                        />
                        <Tooltip cursor={{ fill: 'rgba(255,107,0,0.05)' }} content={<SimpleBarTooltip />} />
                        <Bar dataKey="spend" radius={[0, 4, 4, 0]} barSize={24}>
                          {groupCampaignsByCountry(currentCampaigns).map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.country === 'PT' ? '#6366f1' : '#cbd5e1'} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="dashboard-card">
                  <div className="flex justify-between items-center mb-6">
                    <h3 className="text-lg font-bold text-slate-800">Leads Recentes</h3>
                    <button onClick={() => setActiveTab('leads')} className="text-indigo-600 text-[10px] font-bold uppercase tracking-widest hover:underline uppercase">Ver todos</button>
                  </div>
                  <div className="space-y-3">
                    {currentLeads.slice(0, 5).map((lead, idx) => (
                      <div key={idx} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100 hover:border-indigo-200 transition-all group">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-indigo-50 border border-indigo-100 flex items-center justify-center text-[10px] font-bold text-indigo-700">
                            {lead.name.substring(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <p className="text-xs font-bold text-slate-800">{lead.name}</p>
                            <p className="text-[10px] text-slate-500 font-medium italic">{lead.source}</p>
                          </div>
                        </div>
                        <span className="text-[10px] text-slate-400 font-bold">{formatSafeDate(lead.createdAt, 'HH:mm')}</span>
                      </div>
                    ))}
                  </div>
                  <button onClick={() => setActiveTab('leads')} className="mt-4 w-full text-xs font-bold text-indigo-600 py-3 border border-dashed border-indigo-200 rounded-xl hover:bg-indigo-50 transition-colors">
                    Gerenciar Fluxo de Contatos
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'leads' && (
            <motion.div 
              key="leads"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-8"
            >
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-3xl font-black text-slate-800 tracking-tighter">Base de Inteligência de Leads</h2>
                  <p className="text-sm font-medium text-slate-500">Gestão e análise qualitativa de contatos em tempo real</p>
                </div>
              </div>

              {/* Lead Performance KPIs */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard 
                  label="Leads Ativos" 
                  value={totalCRMLeads.toString()} 
                  trend={`+${leadsDailyStats.slice(-1)[0]?.count || 0} hoje`} 
                  positive={true} 
                  icon={Users}
                />
                <StatCard 
                  label="Valor Convertido" 
                  value={`€${currentLeads.reduce((acc, l) => acc + (l.value || 0), 0).toLocaleString('pt-PT', { minimumFractionDigits: 2 })}`} 
                  trend="Faturamento Real" 
                  positive={true} 
                  icon={TrendingUp}
                />
                <StatCard 
                  label="CPL Médio Real" 
                  value={`€${(() => {
                    const totalSpend = campaigns.reduce((acc, c) => acc + (Number(c.amountSpent) || 0), 0);
                    return (currentLeads.length > 0 ? totalSpend / currentLeads.length : 0).toFixed(2);
                  })()}`}
                  trend="Custo por Contato" 
                  positive={false} 
                  icon={Target}
                  inverseTrendColor={true}
                />
                <StatCard 
                  label="Taxa de Fecho" 
                  value={`${(currentLeads.length > 0 ? (currentLeads.filter(l => l.phase === 'Venda concluída').length / currentLeads.length) * 100 : 0).toFixed(1)}%`} 
                  trend="Eficiência CRM" 
                  positive={true} 
                  icon={Award}
                />
              </div>

              {/* Lead Status Charts */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="premium-card">
                  <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest mb-8">Fluxo de Entrada Diário</h3>
                  <div className="h-[300px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={leadsDailyStats}>
                        <defs>
                          <linearGradient id="colorLeads" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#6366f1" stopOpacity={0.1}/>
                            <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                        <XAxis dataKey="displayDate" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 700, fill: '#94a3b8' }} dy={10} />
                        <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 700, fill: '#94a3b8' }} />
                        <Tooltip content={<CustomTooltip />} />
                        <Area type="monotone" dataKey="count" name="Novos Leads" stroke="#6366f1" strokeWidth={3} fillOpacity={1} fill="url(#colorLeads)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="premium-card">
                  <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest mb-8">Qualidade & Conversão (CRM)</h3>
                  <div className="h-[300px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={groupLeadsByPhase(currentLeads)} layout="vertical" margin={{ left: 20 }}>
                        <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                        <XAxis type="number" hide />
                        <YAxis dataKey="phase" type="category" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 900, fill: '#1e293b' }} width={120} />
                        <Tooltip cursor={{ fill: 'rgba(99, 102, 241, 0.05)' }} content={<SimpleBarTooltip />} />
                        <Bar dataKey="count" name="Quantidade" radius={[0, 8, 8, 0]} barSize={32}>
                          {groupLeadsByPhase(currentLeads).map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.phase === 'Venda concluída' ? '#10b981' : entry.phase === 'Perdido' ? '#f43f5e' : '#6366f1'} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
                <div className="premium-card">
                  <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest mb-8">Temperatura de Leads (Score)</h3>
                  <div className="h-[300px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={[
                            { name: 'Quente 🔥', value: currentLeads.filter(l => l.qualification === 'Quente').length, fill: '#f43f5e' },
                            { name: 'Morno ⚡', value: currentLeads.filter(l => l.qualification === 'Morno').length, fill: '#6366f1' },
                            { name: 'Frio ❄️', value: currentLeads.filter(l => l.qualification === 'Frio').length, fill: '#94a3b8' },
                            { name: 'Não Avaliado', value: currentLeads.filter(l => !l.qualification).length, fill: '#f1f5f9' },
                          ]}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={80}
                          paddingAngle={5}
                          dataKey="value"
                        >
                          <Cell stroke="none" />
                        </Pie>
                        <Tooltip />
                        <Legend verticalAlign="bottom" height={36}/>
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="premium-card">
                  <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest mb-8">Faturamento por Origem</h3>
                  <div className="h-[300px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={(() => {
                        const sourceMap = new Map<string, number>();
                        currentLeads.forEach(l => {
                          sourceMap.set(l.source || 'Outros', (sourceMap.get(l.source || 'Outros') || 0) + (l.value || 0));
                        });
                        return Array.from(sourceMap.entries()).map(([name, value]) => ({ name, value }));
                      })()}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                        <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 800, fill: '#94a3b8' }} />
                        <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 800, fill: '#94a3b8' }} tickFormatter={(v) => `€${v}`} />
                        <Tooltip cursor={{ fill: 'rgba(99, 102, 241, 0.05)' }} formatter={(v: number) => `€${v.toFixed(2)}`} />
                        <Bar dataKey="value" name="Volume Financeiro" fill="#6366f1" radius={[8, 8, 0, 0]} barSize={40} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              <div className="flex flex-col md:flex-row gap-4 mb-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                  <input 
                    type="text" 
                    placeholder="Pesquisar por nome ou e-mail..."
                    className="w-full bg-white border border-slate-200 rounded-xl pl-10 pr-4 py-3 text-sm focus:border-indigo-500 outline-none transition-all shadow-sm"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  <select 
                    value={leadPhaseFilter}
                    onChange={(e) => setLeadPhaseFilter(e.target.value)}
                    className="bg-white border border-slate-200 rounded-xl px-4 py-3 text-sm font-semibold text-slate-700 focus:border-indigo-500 outline-none shadow-sm"
                  >
                    <option value="all">Todas as Fases</option>
                    <option value="Em análise">Em análise</option>
                    <option value="Em progresso">Em progresso</option>
                    <option value="Qualificado">Qualificado</option>
                    <option value="Venda concluída">Venda concluída</option>
                    <option value="Perdido">Perdido</option>
                  </select>
                  <select 
                    value={leadPlatformFilter}
                    onChange={(e) => setLeadPlatformFilter(e.target.value)}
                    className="bg-white border border-slate-200 rounded-xl px-4 py-3 text-sm font-semibold text-slate-700 focus:border-indigo-500 outline-none shadow-sm"
                  >
                    <option value="all">Todas Plataformas</option>
                    <option value="Meta">Meta Ads</option>
                    <option value="Google">Google Ads</option>
                    <option value="TikTok">TikTok Ads</option>
                  </select>
                  <select 
                    value={leadQualificationFilter}
                    onChange={(e) => setLeadQualificationFilter(e.target.value)}
                    className="bg-white border border-slate-200 rounded-xl px-4 py-3 text-sm font-semibold text-slate-700 focus:border-indigo-500 outline-none shadow-sm"
                  >
                    <option value="all">Qualificação</option>
                    <option value="Quente">Quente 🔥</option>
                    <option value="Morno">Morno ⚡</option>
                    <option value="Frio">Frio ❄️</option>
                  </select>
                  <input 
                    type="text" 
                    placeholder="Filtrar por serviço..."
                    className="bg-white border border-slate-200 rounded-xl px-4 py-3 text-sm font-semibold text-slate-700 focus:border-indigo-500 outline-none shadow-sm"
                    value={leadServiceFilter === 'all' ? '' : leadServiceFilter}
                    onChange={(e) => setLeadServiceFilter(e.target.value || 'all')}
                  />
                </div>
              </div>

              <div className="dashboard-card overflow-hidden !p-0">
                <table className="w-full text-left">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-100">
                      <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-slate-400">Data</th>
                      <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-slate-400">Lead</th>
                      <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-slate-400">Contacto</th>
                      <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-slate-400">Resposta do Formulário</th>
                      <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-slate-400">Fase / Valor</th>
                      <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-slate-400">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {filteredLeads.map((lead, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/50 transition-colors group">
                        <td className="px-6 py-4 text-xs text-slate-400 font-mono font-bold">
                          {formatSafeDate(lead.createdAt, 'dd/MM/yyyy')}
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center text-slate-400 text-xs font-black shadow-sm group-hover:bg-white group-hover:shadow-md transition-all">
                              {lead.name.substring(0, 2).toUpperCase()}
                            </div>
                            <div>
                              <p className="text-sm font-black text-slate-800 tracking-tight">{lead.name}</p>
                              <div className="flex items-center gap-1.5 mt-0.5">
                                <span className={cn(
                                  "status-dot mt-0.5",
                                  lead.status === 'Success' ? "bg-emerald-500" :
                                  lead.status === 'Failure' ? "bg-rose-500" : "bg-amber-400"
                                )} />
                                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-[0.05em]">
                                  {lead.status === 'Success' ? 'Ganha' : lead.status === 'Failure' ? 'Perdida' : 'Aberta'} • {lead.source}
                                </p>
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex flex-col gap-1.5">
                            <div className="flex items-center gap-2 text-xs text-slate-600 font-bold tracking-tight">
                              <Mail size={12} className="text-slate-300" />
                              {lead.email || 'N/A'}
                            </div>
                            <div className="flex items-center gap-2 text-xs text-slate-600 font-bold tracking-tight">
                              <Phone size={12} className="text-slate-300" />
                              {lead.phone || 'N/A'}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="max-w-[200px]">
                            <p className="text-xs text-slate-500 font-medium line-clamp-2 leading-relaxed">
                              {lead.notes || lead.serviceRequested || 'Sem observações'}
                            </p>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex flex-col gap-2">
                             <div className="flex items-center gap-2">
                               <span className={cn(
                                "px-2.5 py-1 rounded-lg text-[9px] font-black uppercase tracking-wider shadow-sm",
                                lead.status === 'Success' ? "bg-emerald-600 text-white" : 
                                lead.status === 'Failure' ? "bg-rose-600 text-white" :
                                "bg-indigo-50 text-indigo-700 border border-indigo-100"
                              )}>
                                {lead.phase}
                              </span>
                              {lead.qualification && (
                                <span className="p-1 bg-slate-50 rounded-lg border border-slate-100 shadow-sm" title={lead.qualification}>
                                  {lead.qualification === 'Quente' ? '🔥' : lead.qualification === 'Morno' ? '⚡' : '❄️'}
                                </span>
                              )}
                             </div>
                             {lead.value && lead.value > 0 && (
                               <p className="text-sm font-black text-slate-900 tracking-tight pl-1">
                                 €{lead.value.toLocaleString('pt-PT', { minimumFractionDigits: 2 })}
                               </p>
                             )}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button 
                              onClick={() => setViewingLead(lead)}
                              className="p-2.5 bg-white border border-slate-200 text-slate-400 hover:text-indigo-600 hover:border-indigo-200 hover:shadow-lg hover:shadow-indigo-50 rounded-xl transition-all"
                              title="Ver Ficha Completa"
                            >
                              <Search size={16} />
                            </button>
                            <button 
                              onClick={() => setEditingLead(lead)}
                              className="p-2.5 bg-white border border-slate-200 text-slate-400 hover:text-amber-600 hover:border-amber-200 hover:shadow-lg hover:shadow-amber-50 rounded-xl transition-all"
                              title="Editar Lead"
                            >
                              <Settings size={16} />
                            </button>
                            <div className="w-[1px] h-6 bg-slate-100 mx-1" />
                            <button 
                              onClick={() => handleUpdateLeadStatus(lead.id, 'Success')}
                              className={cn(
                                "p-2.5 rounded-xl transition-all border",
                                lead.status === 'Success' 
                                  ? "bg-emerald-600 text-white border-emerald-600 shadow-lg shadow-emerald-200" 
                                  : "bg-white border-slate-200 text-slate-400 hover:text-emerald-600 hover:border-emerald-200 hover:shadow-lg hover:shadow-emerald-50"
                              )}
                              title="Marcar como Ganha"
                            >
                              <Sparkles size={16} />
                            </button>
                            <button 
                              onClick={() => handleUpdateLeadStatus(lead.id, 'Failure')}
                              className={cn(
                                "p-2.5 rounded-xl transition-all border",
                                lead.status === 'Failure' 
                                  ? "bg-rose-600 text-white border-rose-600 shadow-lg shadow-rose-200" 
                                  : "bg-white border-slate-200 text-slate-400 hover:text-rose-600 hover:border-rose-200 hover:shadow-lg hover:shadow-rose-50"
                              )}
                              title="Marcar como Perdida"
                            >
                              <Search size={16} className="rotate-45" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <AIInsightPanel 
                tab="leads"
                title="Inteligência de Funil & CRM"
                description="Análise profunda da qualidade dos leads, gargalos de conversão e sugestões para aumentar o aproveitamento comercial da sua base."
                onAnalyze={runAIAnalysis}
                isAnalyzing={isAnalyzing['leads']}
                insight={tabInsights['leads']}
                onReset={(t) => setTabInsights(prev => ({ ...prev, [t]: null }))}
              />
            </motion.div>
          )}

          {activeTab === 'reports' && (
            <motion.div 
              key="reports"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              className="space-y-8"
            >
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-8 rounded-[32px] border border-slate-100 shadow-xl shadow-slate-200/20">
                <div>
                  <h3 className="text-2xl font-black text-slate-800 tracking-tight">Filtro de Inteligência</h3>
                  <p className="text-xs text-slate-500 font-medium mt-1">Selecione uma campanha para ver o impacto real no CRM</p>
                </div>
                <select 
                  value={selectedReportCampaign}
                  onChange={(e) => setSelectedReportCampaign(e.target.value)}
                  className="w-full md:w-72 bg-slate-50 border border-slate-200 rounded-[20px] px-6 py-4 text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                >
                  <option value="all">Todas as Campanhas</option>
                  {campaigns.map((c, i) => (
                    <option key={i} value={c.name}>{c.name}</option>
                  ))}
                </select>
              </div>

              <AIInsightPanel 
                tab="reports"
                title="Big Data & Atribuição ROI"
                description="Cruzamento matemático entre spend e CRM. Projeções de faturamento e plano de guerra estratégico para o próximo ciclo."
                onAnalyze={runAIAnalysis}
                isAnalyzing={isAnalyzing['reports']}
                insight={tabInsights['reports']}
                onReset={(t) => setTabInsights(prev => ({ ...prev, [t]: null }))}
              />

              {/* Reports Header Stats */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="premium-card bg-indigo-600 text-white border-none shadow-[0_30px_60px_rgba(79,70,229,0.3)] !p-10">
                  <p className="text-indigo-200 text-[10px] font-black uppercase tracking-[0.2em] mb-2 leading-none">Taxa de Conversão Real</p>
                  <h4 className="text-5xl font-black font-display tracking-tighter mb-4">
                    {reportStats.conversion.toFixed(1)}%
                  </h4>
                  <div className="flex items-center gap-2 text-indigo-200 text-[10px] font-bold uppercase tracking-widest bg-white/10 px-3 py-1.5 rounded-full w-fit">
                    <TrendingUp size={12} /> Cliques → Leads
                  </div>
                </div>
                <StatCard label="CPL Médio" value={`€${reportStats.cpl.toFixed(2)}`} trend="Calculado" positive={true} icon={RefreshCw} />
                <StatCard label="Vendas Ativas" value={reportStats.inProgress.toString()} trend="No funil" positive={true} icon={Layers} />
                <StatCard label="ROI Médio" value={`${((totalRevenue / totalSpend) || 0).toFixed(2)}x`} trend="Retorno" positive={true} icon={ArrowUpRight} />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 premium-card">
                  <div className="flex justify-between items-center mb-10">
                    <h3 className="text-xl font-black tracking-tight flex items-center gap-3">
                      <Layers size={22} className="text-indigo-500" /> Comparativo de Canais (ROI)
                    </h3>
                    <div className="flex gap-4">
                       <div className="flex items-center gap-2 px-3 py-1.5 bg-indigo-50 rounded-xl text-[10px] font-black uppercase text-indigo-600 tracking-widest border border-indigo-100">
                         <div className="w-2 h-2 rounded-full bg-indigo-500 shadow-sm shadow-indigo-500/50" /> Meta
                       </div>
                       <div className="flex items-center gap-2 px-3 py-1.5 bg-emerald-50 rounded-xl text-[10px] font-black uppercase text-emerald-600 tracking-widest border border-emerald-100">
                         <div className="w-2 h-2 rounded-full bg-emerald-500 shadow-sm shadow-emerald-500/50" /> TikTok
                       </div>
                    </div>
                  </div>
                  <div className="min-h-[350px] w-full">
                    <ResponsiveContainer width="100%" height={350}>
                      <BarChart data={[
                        { name: 'Meta Ads', spend: currentCampaigns.filter(c => c.platform === 'Meta').reduce((a, b) => a + b.amountSpent, 0), revenue: currentLeads.filter(l => l.platform === 'Meta' && l.status === 'Success').reduce((a, b) => a + (b.value || 0), 0) },
                        { name: 'TikTok Ads', spend: currentCampaigns.filter(c => c.platform === 'TikTok').reduce((a, b) => a + b.amountSpent, 0), revenue: currentLeads.filter(l => l.platform === 'TikTok' && l.status === 'Success').reduce((a, b) => a + (b.value || 0), 0) },
                        { name: 'Google Ads', spend: currentCampaigns.filter(c => c.platform === 'Google').reduce((a, b) => a + b.amountSpent, 0), revenue: currentLeads.filter(l => l.platform === 'Google' && l.status === 'Success').reduce((a, b) => a + (b.value || 0), 0) },
                      ]} barGap={12}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                        <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} fontWeight="800" axisLine={false} tickLine={false} dy={10} />
                        <YAxis stroke="#94a3b8" fontSize={11} fontWeight="800" axisLine={false} tickLine={false} />
                        <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(99, 102, 241, 0.03)' }} />
                        <Bar dataKey="spend" fill="#6366f1" radius={[8, 8, 0, 0]} barSize={24} name="Investimento" />
                        <Bar dataKey="revenue" fill="#10b981" radius={[8, 8, 0, 0]} barSize={24} name="Receita" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="premium-card flex flex-col items-center justify-center text-center bg-gradient-to-br from-indigo-50/50 to-white">
                  <div className="mb-10 relative">
                    <div className="absolute inset-0 bg-indigo-500/20 blur-[40px] rounded-full animate-pulse" />
                    <div className="w-24 h-24 bg-white rounded-[32px] flex items-center justify-center text-indigo-600 relative z-10 shadow-2xl border border-indigo-50 border-t-indigo-100">
                      <Sparkles size={48} />
                    </div>
                  </div>
                  <p className="text-[10px] font-black uppercase text-indigo-400 tracking-[0.3em] mb-4">Canal de Elite</p>
                  <h4 className="text-4xl font-black text-slate-800 mb-2 tracking-tighter">Meta Ads</h4>
                  <p className="text-sm text-slate-500 font-medium mb-12 max-w-[200px] leading-relaxed">Eficiência de 92% na conversão de leads qualificados</p>
                  
                  <div className="w-full space-y-4 px-6">
                     <div className="flex justify-between items-center text-xs font-black uppercase tracking-widest mb-1.5">
                       <span className="text-slate-400">ROAS Atual</span>
                       <span className="text-indigo-600">4.8x</span>
                     </div>
                     <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden shadow-inner">
                       <div className="h-full bg-gradient-to-r from-indigo-500 to-indigo-400 w-[92%] shadow-[0_0_10px_rgba(99,102,241,0.5)]" />
                     </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Efficiency Scatter Chart */}
                <div className="premium-card">
                  <h3 className="text-xl font-black mb-10 flex items-center gap-3 tracking-tighter">
                    <ArrowUpRight size={22} className="text-indigo-500" /> Eficiência Estratégica (Custo vs Leads)
                  </h3>
                  <div className="min-h-[400px] w-full">
                    <ResponsiveContainer width="100%" height={400}>
                      <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                        <XAxis type="number" dataKey="spend" name="Investimento" unit="€" stroke="#94a3b8" fontSize={11} fontWeight="800" axisLine={false} tickLine={false} />
                        <YAxis type="number" dataKey="leads" name="Leads" stroke="#94a3b8" fontSize={11} fontWeight="800" axisLine={false} tickLine={false} />
                        <ZAxis type="number" dataKey="cpl" range={[150, 1500]} name="CPL" />
                        <Tooltip cursor={{ strokeDasharray: '3 3', stroke: '#6366f1' }} content={<ScatterTooltip />} />
                        <Scatter 
                          name="Campanhas" 
                          data={currentCampaigns.map(c => ({
                            name: c.name,
                            spend: c.amountSpent,
                            leads: c.results,
                            cpl: c.costPerResult
                          }))} 
                          fill="#6366f1" 
                          shape={<circle r={8} strokeWidth={2} stroke="#fff" />}
                        />
                      </ScatterChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="mt-8 flex justify-center">
                    <p className="text-[10px] text-slate-400 bg-slate-50 px-4 py-2 rounded-full font-black uppercase tracking-[0.2em] border border-slate-100">Quadrante Superior Esquerdo: Máxima Eficiência</p>
                  </div>
                </div>

                <div className="premium-card">
                  <h3 className="text-xl font-black mb-10 flex items-center gap-3 tracking-tighter">
                    <Globe size={22} className="text-indigo-500" /> ROI Geográfico Detalhado
                  </h3>
                  <div className="min-h-[400px] w-full">
                    <ResponsiveContainer width="100%" height={400}>
                      <BarChart data={groupCampaignsByCountry(currentCampaigns)} margin={{ left: -20 }} barGap={12}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                        <XAxis dataKey="country" stroke="#94a3b8" fontSize={11} fontWeight="800" axisLine={false} tickLine={false} dy={10} />
                        <YAxis stroke="#94a3b8" fontSize={11} fontWeight="800" axisLine={false} tickLine={false} />
                        <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(99, 102, 241, 0.03)' }} />
                        <Bar dataKey="spend" fill="#6366f1" radius={[8, 8, 0, 0]} name="Investimento" barSize={32} />
                        <Bar dataKey="leads" fill="#22d3ee" radius={[8, 8, 0, 0]} name="Leads" barSize={32} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Funnel Chart */}
                <div className="lg:col-span-2 dashboard-card">
                  <h3 className="text-lg font-bold mb-6 flex items-center gap-2">
                    <Layers size={18} className="text-indigo-500" /> Funil de Conversão Personalizado
                  </h3>
                  <div className="space-y-6">
                    <FunnelStep 
                      label="Impressões" 
                      value={reportStats.impressions} 
                      color="bg-slate-200" 
                      percentage={100}
                    />
                    <FunnelStep 
                      label="Alcance" 
                      value={reportStats.reach} 
                      color="bg-indigo-200" 
                      percentage={reportStats.impressions > 0 ? (reportStats.reach / reportStats.impressions) * 100 : 0}
                    />
                    <FunnelStep 
                      label="Resultados (Meta)" 
                      value={reportStats.metaClicks} 
                      color="bg-indigo-400" 
                      percentage={reportStats.reach > 0 ? (reportStats.metaClicks / reportStats.reach) * 100 : 0}
                    />
                    <FunnelStep 
                      label="Leads Capturados" 
                      value={reportStats.leadsCount} 
                      color="bg-indigo-600" 
                      percentage={reportStats.metaClicks > 0 ? (reportStats.leadsCount / reportStats.metaClicks) * 100 : 0}
                      isLast={true}
                    />
                  </div>
                </div>

                {/* Lead Distribution by Phase */}
                <div className="dashboard-card">
                  <h3 className="text-lg font-bold mb-6">Qualidade (Fase)</h3>
                  <div className="min-h-[250px] w-full">
                    <ResponsiveContainer width="100%" height={250}>
                      <BarChart data={groupLeadsByPhase(currentLeads)}>
                        <XAxis dataKey="phase" hide />
                        <YAxis hide />
                        <Tooltip />
                        <Bar dataKey="count" radius={[10, 10, 10, 10]}>
                          {groupLeadsByPhase(currentLeads).map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.phase === 'Em progresso' ? '#6366f1' : '#cbd5e1'} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="mt-4 space-y-2">
                    {groupLeadsByPhase(currentLeads).map((p, i) => (
                      <div key={i} className="flex justify-between items-center text-xs">
                        <span className="text-slate-500 font-medium">{p.phase}</span>
                        <span className="font-bold text-slate-800">{p.count} leads</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Detailed Performance Matrix cross-data */}
              <div className="premium-card overflow-hidden !p-0 border-indigo-100 shadow-2xl shadow-indigo-500/10 mb-10">
                <div className="p-10 border-b border-indigo-50 bg-gradient-to-r from-indigo-50/30 to-white">
                  <div className="flex flex-col md:flex-row justify-between items-start gap-6">
                    <div>
                      <h3 className="text-2xl font-black text-slate-900 flex items-center gap-4 tracking-tighter">
                        <div className="p-3 bg-indigo-600 rounded-2xl shadow-lg shadow-indigo-200 text-white">
                          <Megaphone size={22} />
                        </div>
                        Matriz de Performance de Elite
                      </h3>
                      <p className="text-sm text-slate-500 font-medium mt-3">Algoritmo proprietário: cruzamento de cliques Ads vs Leads reais vs Vendas concluídas no CRM</p>
                    </div>
                    <div className="bg-white px-6 py-4 rounded-[24px] border border-indigo-100 shadow-sm flex flex-col gap-1">
                      <p className="text-[10px] font-black text-indigo-400 uppercase tracking-[0.2em]">Média de Investimento</p>
                      <p className="text-lg font-black text-slate-800 tracking-tight">€{(totalSpend / (currentCampaigns.length || 1)).toFixed(2)} <span className="text-slate-400 text-xs">/ campanha</span></p>
                    </div>
                  </div>
                </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-slate-50 text-[10px] font-black uppercase tracking-widest text-slate-400">
                    <th className="px-6 py-5">Campanha / Detalhes</th>
                    <th className="px-6 py-5 text-right">Investido</th>
                    <th className="px-6 py-5 text-center text-indigo-600 bg-indigo-50/30">Cliques (Meta)</th>
                    <th className="px-6 py-5 text-center text-emerald-600 bg-emerald-50/30">Leads (CRM)</th>
                    <th className="px-6 py-5 text-center text-amber-600 bg-amber-50/30">Vendas (Final)</th>
                    <th className="px-6 py-5 text-center">Conv. Lead</th>
                    <th className="px-6 py-5 text-center">Conv. Venda</th>
                    <th className="px-6 py-5 text-rose-500">CPL Real</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {campaignLeadMatrix.slice(0, 15).map((row, idx) => {
                    const relatedLeadsRow = currentLeads.filter(l => 
                      (l.campaignId && l.campaignId === (row as any).campaignId) || 
                      (l.campaignName && l.campaignName === row.name) ||
                      (l.source && l.source === row.name)
                    );
                    const convertedCountRow = relatedLeadsRow.filter(l => l.phase === 'Venda concluída').length;
                    const salesConvRow = row.leadCount > 0 ? (convertedCountRow / row.leadCount) * 100 : 0;

                        return (
                          <tr key={idx} className="hover:bg-indigo-50/30 transition-all group">
                            <td className="px-6 py-5">
                              <p className="text-sm font-black text-slate-800 truncate max-w-[220px] group-hover:text-indigo-600 transition-colors">{row.name}</p>
                              <div className="flex items-center gap-2 mt-1">
                                <span className="text-[9px] font-black px-1.5 py-0.5 bg-slate-100 text-slate-500 rounded uppercase">{row.country}</span>
                                <span className="text-[9px] font-bold text-slate-400 italic">ID: {(row as any).campaignId?.slice(-6) || '---'}</span>
                              </div>
                            </td>
                            <td className="px-6 py-5 text-sm font-bold text-slate-700 text-right">€{row.amountSpent.toFixed(2)}</td>
                            <td className="px-6 py-5 text-sm font-black text-indigo-600 bg-indigo-50/20 text-center">{row.results || 0}</td>
                            <td className="px-6 py-5 text-sm font-black text-emerald-600 bg-emerald-50/20 text-center">{row.leadCount}</td>
                            <td className="px-6 py-5 text-sm font-black text-amber-600 bg-amber-50/20 text-center">{convertedCountRow}</td>
                            <td className="px-6 py-5">
                              <div className="flex flex-col items-center gap-1">
                                <span className="text-xs font-black text-slate-800">{row.realConversion.toFixed(1)}%</span>
                                <div className="w-10 h-1 bg-slate-100 rounded-full overflow-hidden">
                                  <div className="h-full bg-indigo-500" style={{ width: `${Math.min(row.realConversion, 100)}%` }} />
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-5">
                              <div className="flex flex-col items-center gap-1">
                                <span className={cn(
                                  "text-xs font-black",
                                  salesConvRow > 0 ? "text-emerald-500" : "text-slate-300"
                                )}>
                                  {salesConvRow.toFixed(1)}%
                                </span>
                              </div>
                            </td>
                            <td className="px-6 py-5">
                              <div className="px-3 py-1.5 bg-rose-50 border border-rose-100 rounded-lg">
                                <p className="text-[10px] font-black text-rose-500">€{row.realCpl.toFixed(2)}</p>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              <AIInsightPanel 
                tab="dashboard"
                title="Estratégia Geral & Growth"
                description="Diagnóstico completo da saúde do seu negócio. Analisamos eficiência de capital, ROI e tendências de escala do funil como um todo."
                onAnalyze={runAIAnalysis}
                isAnalyzing={isAnalyzing['dashboard']}
                insight={tabInsights['dashboard']}
                onReset={(t) => setTabInsights(prev => ({ ...prev, [t]: null }))}
              />

              {/* Insights Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="dashboard-card border-l-4 border-indigo-500">
                  <h4 className="font-bold text-slate-800 mb-2 flex items-center gap-2">
                    <ArrowUpRight size={18} className="text-emerald-500" /> Insight de Performance
                  </h4>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    As campanhas em <strong>{groupCampaignsByCountry(campaigns)[0]?.country || 'PT'}</strong> apresentam o melhor CPL do período. 
                    Recomendamos aumentar o orçamento nestas regiões para maximizar a captura de leads qualificados.
                  </p>
                </div>
                <div className="dashboard-card border-l-4 border-amber-500">
                  <h4 className="font-bold text-slate-800 mb-2 flex items-center gap-2">
                    <Settings size={18} className="text-amber-500" /> Otimização de Funil
                  </h4>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Detectamos uma quebra de <strong>{((1 - (totalCRMLeads / (totalAdsLeads || 1))) * 100).toFixed(0)}%</strong> entre o clique/conversão em anúncio e o registro efetivo no CRM. 
                    Verifique se o formulário está enviando os dados corretamente para a planilha de gestão.
                  </p>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'google' && (
            <motion.div 
              key="google-dashboard"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="space-y-8"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600 shadow-sm">
                    <Globe size={24} />
                  </div>
                  <div>
                    <h2 className="text-2xl font-black text-slate-800 tracking-tight">Estratégia & ROI Google Ads</h2>
                    <p className="text-sm font-medium text-slate-500">Gestão avançada de performance e rentabilidade em tempo real</p>
                  </div>
                </div>
                <div className="flex gap-3">
                  <button 
                    onClick={handleExportPDF}
                    disabled={isExporting}
                    className="px-5 py-2.5 bg-slate-900 shadow-lg text-white rounded-xl text-[11px] font-black uppercase tracking-widest hover:bg-slate-800 transition-all flex items-center gap-2"
                  >
                    <Download size={14} /> {isExporting ? 'Processando...' : 'Exportar BI'}
                  </button>
                </div>
              </div>

              {/* KPI Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard 
                  label="Investimento Google" 
                  value={`€${googleCampaigns.reduce((a, b) => a + b.amountSpent, 0).toLocaleString('pt-PT', { minimumFractionDigits: 2 })}`} 
                  trend="+8.4%" 
                  positive={true} 
                  icon={Wallet}
                />
                <StatCard 
                  label="Valor Conv. Total" 
                  value={`€${googleCampaigns.reduce((a, b) => a + (b.revenue || 0), 0).toLocaleString('pt-PT', { minimumFractionDigits: 2 })}`} 
                  trend="+15.2%" 
                  positive={true} 
                  icon={TrendingUp}
                />
                <StatCard 
                  label="ROAS Médio" 
                  value={`x${(() => {
                    const spend = googleCampaigns.reduce((a, b) => a + b.amountSpent, 0);
                    const rev = googleCampaigns.reduce((a, b) => a + (b.revenue || 0), 0);
                    return (spend > 0 ? rev / spend : 0).toFixed(2);
                  })()}`}
                  trend="+12%" 
                  positive={true} 
                  icon={ArrowUpRight}
                />
                <StatCard 
                  label="CPC Médio" 
                  value={`€${(() => {
                    const spend = googleCampaigns.reduce((a, b) => a + b.amountSpent, 0);
                    const clicks = googleCampaigns.reduce((a, b) => a + (b.clicks || 0), 0);
                    return (clicks > 0 ? spend / clicks : 0).toFixed(2);
                  })()}`}
                  trend="-4.1%" 
                  positive={true} 
                  icon={Target}
                />
              </div>

              {/* Advanced Charts Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="dashboard-card lg:col-span-2">
                  <div className="flex items-center justify-between mb-8">
                    <div>
                      <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest">Investimento vs Receita</h3>
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-tight mt-1">Análise temporal de rentabilidade</p>
                    </div>
                    <div className="flex gap-4">
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-indigo-500" />
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Investido</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-emerald-500" />
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Receita</span>
                      </div>
                    </div>
                  </div>
                  <div className="h-[300px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={googleDailyStats}>
                        <defs>
                          <linearGradient id="colorSpend" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#6366f1" stopOpacity={0.1}/>
                            <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                          </linearGradient>
                          <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#10b981" stopOpacity={0.1}/>
                            <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                        <XAxis 
                          dataKey="displayDate" 
                          axisLine={false}
                          tickLine={false}
                          tick={{ fontSize: 10, fontWeight: 700, fill: '#94a3b8' }}
                          dy={10}
                        />
                        <YAxis 
                          axisLine={false}
                          tickLine={false}
                          tick={{ fontSize: 10, fontWeight: 700, fill: '#94a3b8' }}
                        />
                        <Tooltip 
                          contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', padding: '12px' }}
                          labelStyle={{ fontWeight: 800, marginBottom: '4px', color: '#1e293b' }}
                        />
                        <Area type="monotone" dataKey="spend" stroke="#6366f1" strokeWidth={3} fillOpacity={1} fill="url(#colorSpend)" />
                        <Area type="monotone" dataKey="revenue" stroke="#10b981" strokeWidth={3} fillOpacity={1} fill="url(#colorRevenue)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="dashboard-card">
                  <div className="mb-8">
                    <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest">Conversões Diárias</h3>
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-tight mt-1">Volume bruto de fecho</p>
                  </div>
                  <div className="h-[300px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={googleDailyStats}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                        <XAxis 
                          dataKey="displayDate"
                          axisLine={false}
                          tickLine={false}
                          tick={{ fontSize: 10, fontWeight: 700, fill: '#94a3b8' }}
                        />
                        <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 700, fill: '#94a3b8' }} />
                        <Tooltip 
                          cursor={{ fill: '#f8fafc' }}
                          contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                        />
                        <Bar dataKey="results" fill="#10b981" radius={[6, 6, 0, 0]} barSize={24} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-black text-slate-800 tracking-tight flex items-center gap-3">
                    <Layers className="text-emerald-600" size={20} />
                    Detalhamento de Google Ads: Grupos & Campanhas
                  </h3>
                </div>

                <div className="space-y-4">
                  {googleBreakdown.map((campaign, cIdx) => (
                    <div key={cIdx} className="dashboard-card !p-0 overflow-hidden border-slate-100 hover:border-emerald-200 transition-all group">
                      <div className="p-6 flex flex-wrap items-center justify-between gap-6 bg-slate-50/30">
                        <div className="flex items-center gap-4 min-w-[300px]">
                          <div className={cn(
                            "w-3 h-3 rounded-full shrink-0",
                            campaign.status?.toLowerCase().includes('enabled') || campaign.status?.toLowerCase().includes('veicula') ? "bg-emerald-400" : "bg-slate-300"
                          )} />
                          <div>
                            <p className="text-sm font-black text-slate-900 group-hover:text-emerald-600 transition-colors uppercase tracking-tight truncate max-w-[400px]">{campaign.name}</p>
                            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">Campanha Search/Shop</p>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-10">
                          <div className="text-center">
                            <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Custo</p>
                            <p className="text-xs font-black text-slate-800">€{campaign.spend.toLocaleString('pt-PT', { minimumFractionDigits: 2 })}</p>
                          </div>
                          <div className="text-center">
                            <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Receita</p>
                            <p className="text-xs font-black text-slate-800">€{campaign.revenue.toLocaleString('pt-PT', { minimumFractionDigits: 2 })}</p>
                          </div>
                          <div className="text-center">
                            <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">ROAS</p>
                            <p className={cn(
                              "text-xs font-black",
                              (campaign.spend > 0 && campaign.revenue / campaign.spend < 2) ? "text-red-500" : "text-emerald-600"
                            )}>x{(campaign.spend > 0 ? campaign.revenue / campaign.spend : 0).toFixed(2)}</p>
                          </div>
                        </div>
                      </div>

                      <div className="border-t border-slate-100">
                        <table className="w-full text-left">
                          <thead>
                            <tr className="bg-white text-[8px] font-black uppercase tracking-[0.2em] text-slate-400">
                              <th className="pl-14 pr-6 py-2.5">Grupo de Anúncios</th>
                              <th className="px-6 py-2.5 text-right">Custo</th>
                              <th className="px-6 py-2.5 text-center">Cliques</th>
                              <th className="px-6 py-2.5 text-right">Conversão</th>
                              <th className="px-6 py-2.5 text-right">CPC</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-50">
                            {campaign.adSets.map((adSet, asIdx) => (
                              <tr key={asIdx} className="hover:bg-slate-50/50 transition-colors">
                                <td className="pl-14 pr-6 py-3.5 font-bold text-[11px] text-slate-600 italic">
                                  {adSet.name}
                                </td>
                                <td className="px-6 py-3.5 text-right text-[11px] font-bold text-slate-700">
                                  €{adSet.spend.toLocaleString('pt-PT', { minimumFractionDigits: 2 })}
                                </td>
                                <td className="px-6 py-3.5 text-center text-[11px] font-bold text-slate-500">
                                  {adSet.clicks.toLocaleString('pt-PT')}
                                </td>
                                <td className="px-6 py-3.5 text-right text-[11px] font-black text-emerald-600">
                                  €{adSet.revenue.toLocaleString('pt-PT', { minimumFractionDigits: 2 })}
                                </td>
                                <td className="px-6 py-3.5 text-right text-[11px] font-bold text-slate-400">
                                  €{(adSet.clicks > 0 ? adSet.spend / adSet.clicks : 0).toFixed(2)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pb-10">
                <div className="dashboard-card bg-slate-900 border-none">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-8 h-8 rounded-xl bg-indigo-500/20 flex items-center justify-center text-indigo-400">
                      <MapIcon size={18} />
                    </div>
                    <h3 className="text-sm font-black text-white uppercase tracking-widest">Distribuição por Região</h3>
                  </div>
                  <div className="space-y-4">
                    {[
                      { name: 'São Paulo', spend: '€3.130,51', rev: '€9.825,48', share: 45 },
                      { name: 'Rio de Janeiro', spend: '€807,22', rev: '€2.000,22', share: 15 },
                      { name: 'Curitiba', spend: '€812,82', rev: '€10.785,37', share: 22 },
                      { name: 'Belo Horizonte', spend: '€496,86', rev: '€17.689,61', share: 18 }
                    ].map((loc, i) => (
                      <div key={i} className="group">
                        <div className="flex justify-between items-end mb-2">
                          <span className="text-xs font-black text-slate-300">{loc.name}</span>
                          <span className="text-[10px] font-bold text-emerald-400">{loc.rev}</span>
                        </div>
                        <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                          <motion.div 
                            initial={{ width: 0 }}
                            animate={{ width: `${loc.share}%` }}
                            className="h-full bg-indigo-500 rounded-full"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <AIInsightPanel 
                  tab="google"
                  onAnalyze={runAIAnalysis}
                  isAnalyzing={isAnalyzing.google}
                  insight={tabInsights.google}
                  onReset={(t) => setTabInsights(prev => ({ ...prev, [t]: null }))}
                  title="Auditoria de Performance Google"
                  description="Nossa IA cruza ROAS, CPC e CTR para sugerir realocação de orçamento entre campanhas Shopping e Search."
                />
              </div>
            </motion.div>
          )}

          {activeTab === 'meta' && (
            <motion.div 
              key="meta-dashboard"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="space-y-8"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 shadow-sm">
                    <Megaphone size={24} />
                  </div>
                  <div>
                    <h2 className="text-2xl font-black text-slate-800 tracking-tight">Análise Avançada Meta Ads</h2>
                    <p className="text-sm font-medium text-slate-500">Otimização granular e inteligência de conjuntos de anúncios</p>
                  </div>
                </div>
                <div className="flex gap-3">
                  <button 
                    onClick={handleExportPDF}
                    disabled={isExporting}
                    className="px-5 py-2.5 bg-indigo-600 shadow-lg text-white rounded-xl text-[11px] font-black uppercase tracking-widest hover:bg-indigo-700 transition-all flex items-center gap-2"
                  >
                    <Download size={14} /> {isExporting ? 'Processando...' : 'Reporte Detalhado'}
                  </button>
                </div>
              </div>

              {/* Meta KPI Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard 
                  label="Investimento Meta" 
                  value={`€${metaCampaigns.reduce((a, b) => a + b.amountSpent, 0).toLocaleString('pt-PT', { minimumFractionDigits: 2 })}`} 
                  trend={getTrend(metaCampaigns.reduce((a, b) => a + b.amountSpent, 0), prevStats?.spend)?.value} 
                  positive={getTrend(metaCampaigns.reduce((a, b) => a + b.amountSpent, 0), prevStats?.spend)?.positive} 
                  icon={Wallet}
                />
                <StatCard 
                  label="Leads Gerados" 
                  value={metaCampaigns.reduce((a, b) => a + (b.results || 0), 0).toString()}
                  trend={getTrend(metaCampaigns.reduce((a, b) => a + (b.results || 0), 0), prevStats?.adsLeadsCount)?.value} 
                  positive={getTrend(metaCampaigns.reduce((a, b) => a + (b.results || 0), 0), prevStats?.adsLeadsCount)?.positive} 
                  icon={Users}
                />
                <StatCard 
                  label="CTR Médio" 
                  value={`${(() => {
                    const imps = metaCampaigns.reduce((a, b) => a + (b.impressions || 0), 0);
                    const clicks = metaCampaigns.reduce((a, b) => a + (b.clicks || 0), 0);
                    return (imps > 0 ? (clicks / imps) * 100 : 0).toFixed(2);
                  })()}%`}
                  icon={Sparkles}
                />
                <StatCard 
                  label="CPL Global" 
                  value={`€${(() => {
                    const totalS = metaCampaigns.reduce((a, b) => a + b.amountSpent, 0);
                    const totalL = metaCampaigns.reduce((a, b) => a + (b.results || 0), 0);
                    return totalL > 0 ? (totalS / totalL).toFixed(2) : '0.00';
                  })()}`}
                  trend={getTrend(
                    metaCampaigns.reduce((a, b) => a + (b.results || 0), 0) > 0 ? metaCampaigns.reduce((a, b) => a + b.amountSpent, 0) / metaCampaigns.reduce((a, b) => a + (b.results || 0), 0) : 0, 
                    prevStats?.cpl
                  )?.value}
                  positive={!(getTrend(
                    metaCampaigns.reduce((a, b) => a + (b.results || 0), 0) > 0 ? metaCampaigns.reduce((a, b) => a + b.amountSpent, 0) / metaCampaigns.reduce((a, b) => a + (b.results || 0), 0) : 0, 
                    prevStats?.cpl
                  )?.positive)}
                  icon={Target}
                />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="dashboard-card border-none shadow-2xl shadow-indigo-500/10 bg-gradient-to-br from-white to-indigo-50/30 overflow-hidden relative group">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 rounded-full -mr-16 -mt-16 blur-3xl" />
                  <div className="relative z-10">
                    <div className="flex items-center justify-between mb-8">
                      <div>
                        <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest leading-none">Distribuição de Investimento</h3>
                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-tight mt-1">Concentração de budget por campanha</p>
                      </div>
                    </div>
                    <div className="h-[350px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={metaBreakdown.slice(0, 5)}
                            cx="50%"
                            cy="50%"
                            innerRadius={80}
                            outerRadius={120}
                            paddingAngle={8}
                            dataKey="spend"
                            nameKey="name"
                            animationDuration={1500}
                          >
                            {metaBreakdown.slice(0, 5).map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={[
                                '#6366f1', '#22d3ee', '#8b5cf6', '#3b82f6', '#06b6d4'
                              ][index % 5]} stroke="white" strokeWidth={4} />
                            ))}
                          </Pie>
                          <Tooltip 
                            formatter={(value: any) => `€${Number(value).toFixed(2)}`}
                            contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 20px 40px rgba(0,0,0,0.1)' }}
                          />
                          <Legend verticalAlign="bottom" height={36}/>
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>

                <div className="dashboard-card border-none shadow-2xl shadow-cyan-500/10 bg-gradient-to-br from-white to-cyan-50/30 overflow-hidden relative group">
                  <div className="relative z-10">
                    <div className="flex items-center justify-between mb-8">
                      <div>
                        <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest leading-none">Matriz de Eficiência (Spend vs CPL)</h3>
                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-tight mt-1">Eficácia relativa por escala de investimento</p>
                      </div>
                    </div>
                    <div className="h-[350px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                          <XAxis type="number" dataKey="spend" name="Investimento" unit="€" axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 800, fill: '#94a3b8'}} />
                          <YAxis type="number" dataKey="cpl" name="CPL" unit="€" axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 800, fill: '#94a3b8'}} />
                          <ZAxis type="number" dataKey="results" range={[100, 1000]} />
                          <Tooltip cursor={{ strokeDasharray: '3 3' }} />
                          <Scatter name="Campanhas" data={metaBreakdown.map(c => ({
                            name: c.name,
                            spend: c.spend,
                            cpl: c.results > 0 ? c.spend / c.results : 0,
                            results: c.results
                          }))} fill="#6366f1">
                            {metaBreakdown.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={entry.spend / (entry.results || 1) > 10 ? '#f43f5e' : '#6366f1'} />
                            ))}
                          </Scatter>
                        </ScatterChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-black text-slate-800 tracking-tight flex items-center gap-3">
                    <Layers className="text-indigo-600" size={20} />
                    Detalhamento de Campanhas & Conjuntos
                  </h3>
                </div>

                <div className="space-y-4">
                  {metaBreakdown.map((campaign, cIdx) => (
                    <div key={cIdx} className="dashboard-card !p-0 overflow-hidden border-slate-100 hover:border-indigo-200 transition-all group">
                      <div className="p-6 flex flex-wrap items-center justify-between gap-6 bg-slate-50/30">
                        <div className="flex items-center gap-4 min-w-[300px]">
                          <div className={cn(
                            "w-3 h-3 rounded-full shrink-0",
                            campaign.status?.toLowerCase().includes('active') || campaign.status?.toLowerCase().includes('veicula') ? "bg-emerald-400" : "bg-slate-300"
                          )} />
                          <div>
                            <p className="text-sm font-black text-slate-900 group-hover:text-indigo-600 transition-colors uppercase tracking-tight truncate max-w-[400px]">{campaign.name}</p>
                            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">Campanha Principal</p>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-10">
                          <div className="text-center">
                            <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1 font-display">Investido</p>
                            <p className="text-xs font-black text-slate-800">€{campaign.spend.toLocaleString('pt-PT', { minimumFractionDigits: 2 })}</p>
                          </div>
                          <div className="text-center">
                            <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1 font-display">Resultados</p>
                            <p className="text-xs font-black text-slate-800">{campaign.results}</p>
                          </div>
                          <div className="text-center">
                            <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1 font-display">CPL</p>
                            <p className={cn(
                              "text-xs font-black",
                              (campaign.results > 0 && campaign.spend / campaign.results > 10) ? "text-red-500" : "text-indigo-600"
                            )}>€{(campaign.results > 0 ? campaign.spend / campaign.results : 0).toFixed(2)}</p>
                          </div>
                        </div>
                      </div>

                      <div className="border-t border-slate-100">
                        <table className="w-full text-left">
                          <thead>
                            <tr className="bg-white text-[8px] font-black uppercase tracking-[0.2em] text-slate-400">
                              <th className="pl-14 pr-6 py-2.5">Conjunto de Anúncios</th>
                              <th className="px-6 py-2.5 text-right">Investimento</th>
                              <th className="px-6 py-2.5 text-center">Resultados</th>
                              <th className="px-6 py-2.5 text-right">CPL</th>
                              <th className="px-6 py-2.5 text-right">CPM</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-50">
                            {campaign.adSets.map((adSet, asIdx) => (
                              <tr key={asIdx} className="hover:bg-slate-50/50 transition-colors">
                                <td className="pl-14 pr-6 py-3.5 font-bold text-[11px] text-slate-600 italic">
                                  {adSet.name}
                                </td>
                                <td className="px-6 py-3.5 text-right text-[11px] font-bold text-slate-700">
                                  €{adSet.spend.toLocaleString('pt-PT', { minimumFractionDigits: 2 })}
                                </td>
                                <td className="px-6 py-3.5 text-center text-[11px] font-black text-cyan-600">
                                  {adSet.results}
                                </td>
                                <td className="px-6 py-3.5 text-right text-[11px] font-black text-indigo-500">
                                  €{(adSet.results > 0 ? adSet.spend / adSet.results : 0).toFixed(2)}
                                </td>
                                <td className="px-6 py-3.5 text-right text-[11px] font-bold text-slate-400">
                                  €{(adSet.impressions > 0 ? (adSet.spend / adSet.impressions) * 1000 : 0).toFixed(2)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <AIInsightPanel 
                tab="meta"
                onAnalyze={runAIAnalysis}
                isAnalyzing={isAnalyzing.meta}
                insight={tabInsights.meta}
                onReset={(t) => setTabInsights(prev => ({ ...prev, [t]: null }))}
                title="Auditoria Estratégica Meta"
                description="Identificamos gargalos de conversão nos conjuntos de anúncios e sugerimos ajustes de orçamento baseados em performance histórica."
              />
            </motion.div>
          )}

          {/* TikTok tab */}
          {activeTab === 'tiktok' && (
            <motion.div 
              key="tiktok-dashboard"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-8"
            >
              <div className="flex items-center gap-4 mb-2">
                <div className="w-12 h-12 rounded-2xl bg-slate-50 border border-slate-100 text-slate-600 flex items-center justify-center shadow-sm">
                  <Smartphone size={24} />
                </div>
                <div>
                  <h2 className="text-2xl font-black text-slate-800 tracking-tight">Performance TikTok Ads</h2>
                  <p className="text-sm font-medium text-slate-500">Gestão estratégica e ROI para entretenimento e viralização</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard 
                  label="Investimento TikTok" 
                  value={`€${tiktokCampaigns.reduce((a, b) => a + b.amountSpent, 0).toLocaleString('pt-PT', { minimumFractionDigits: 2 })}`} 
                  trend="+8%" 
                  positive={true} 
                  icon={ArrowUpRight}
                />
                <StatCard 
                  label="Cliques TikTok" 
                  value={tiktokCampaigns.reduce((a, b) => a + (b.clicks || 0), 0).toString()}
                  trend="+44%" 
                  positive={true} 
                  icon={Zap}
                />
                <StatCard 
                  label="Leads Gerados" 
                  value={tiktokLeads.length.toString()}
                  trend="+12%" 
                  positive={true} 
                  icon={Users}
                />
                <StatCard 
                  label="CPL TikTok" 
                  value={`€${(tiktokLeads.length > 0 ? tiktokCampaigns.reduce((a, b) => a + b.amountSpent, 0) / tiktokLeads.length : 0).toFixed(2)}`}
                  trend="-3%" 
                  positive={true} 
                  icon={RefreshCw}
                />
              </div>

              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-black text-slate-800 tracking-tight flex items-center gap-3">
                    <Layers className="text-pink-600" size={20} />
                    Detalhamento de TikTok Ads: Campanhas & Criativos
                  </h3>
                </div>

                <div className="space-y-4">
                  {tiktokBreakdown.map((campaign, cIdx) => (
                    <div key={cIdx} className="dashboard-card !p-0 overflow-hidden border-slate-100 hover:border-pink-200 transition-all group">
                      <div className="p-6 flex flex-wrap items-center justify-between gap-6 bg-slate-50/30">
                        <div className="flex items-center gap-4 min-w-[300px]">
                          <div className={cn(
                            "w-3 h-3 rounded-full shrink-0",
                            campaign.status?.toLowerCase().includes('active') || campaign.status?.toLowerCase().includes('veicula') ? "bg-emerald-400" : "bg-slate-300"
                          )} />
                          <div>
                            <p className="text-sm font-black text-slate-900 group-hover:text-pink-600 transition-colors uppercase tracking-tight truncate max-w-[400px]">{campaign.name}</p>
                            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">Campanha Viral/Ads</p>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-10">
                          <div className="text-center">
                            <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1 font-display">Investido</p>
                            <p className="text-xs font-black text-slate-800">€{campaign.spend.toLocaleString('pt-PT', { minimumFractionDigits: 2 })}</p>
                          </div>
                          <div className="text-center">
                            <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1 font-display">Resultados</p>
                            <p className="text-xs font-black text-slate-800">{campaign.results}</p>
                          </div>
                          <div className="text-center">
                            <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1 font-display">CPL</p>
                            <p className={cn(
                              "text-xs font-black",
                              (campaign.results > 0 && campaign.spend / campaign.results > 15) ? "text-red-500" : "text-pink-600"
                            )}>€{(campaign.results > 0 ? campaign.spend / campaign.results : 0).toFixed(2)}</p>
                          </div>
                        </div>
                      </div>

                      <div className="border-t border-slate-100">
                        <table className="w-full text-left">
                          <thead>
                            <tr className="bg-white text-[8px] font-black uppercase tracking-[0.2em] text-slate-400">
                              <th className="pl-14 pr-6 py-2.5">Grupo de Anúncios (Criativos)</th>
                              <th className="px-6 py-2.5 text-right">Investimento</th>
                              <th className="px-6 py-2.5 text-center">Resultados</th>
                              <th className="px-6 py-2.5 text-right">CPL</th>
                              <th className="px-6 py-2.5 text-right">CPM</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-50">
                            {campaign.adSets.map((adSet, asIdx) => (
                              <tr key={asIdx} className="hover:bg-slate-50/50 transition-colors">
                                <td className="pl-14 pr-6 py-3.5 font-bold text-[11px] text-slate-600 italic">
                                  {adSet.name}
                                </td>
                                <td className="px-6 py-3.5 text-right text-[11px] font-bold text-slate-700">
                                  €{adSet.spend.toLocaleString('pt-PT', { minimumFractionDigits: 2 })}
                                </td>
                                <td className="px-6 py-3.5 text-center text-[11px] font-black text-cyan-600">
                                  {adSet.results}
                                </td>
                                <td className="px-6 py-3.5 text-right text-[11px] font-black text-pink-500">
                                  €{(adSet.results > 0 ? adSet.spend / adSet.results : 0).toFixed(2)}
                                </td>
                                <td className="px-6 py-3.5 text-right text-[11px] font-bold text-slate-400">
                                  €{(adSet.impressions > 0 ? (adSet.spend / adSet.impressions) * 1000 : 0).toFixed(2)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <AIInsightPanel 
                tab="tiktok"
                title="Inteligência TikTok"
                description="Monitoramos a retenção dos primeiros 3 segundos de seus vídeos para otimizar o gancho criativo."
                onAnalyze={runAIAnalysis}
                isAnalyzing={isAnalyzing.tiktok}
                insight={tabInsights.tiktok}
                onReset={(t) => setTabInsights(prev => ({ ...prev, [t]: null }))}
              />
            </motion.div>
          )}

          {activeTab === 'settings' && (
            <motion.div 
              key="settings"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              className="max-w-6xl space-y-8"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <PlatformImportCard 
                  platformKey="meta"
                  platformLabel="Meta Ads"
                  icon={<Megaphone size={22} />} 
                  sheetsUrl={sheetsUrls.meta} 
                  setSheetsUrl={(s) => setSheetsUrls(p => ({...p, meta: s}))}
                  onSync={handlePlatformSync}
                  isSyncing={!!isSyncing['meta']}
                  onDataLoaded={handleDataLoaded}
                />
                <PlatformImportCard 
                  platformKey="google"
                  platformLabel="Google Ads"
                  icon={<Globe size={22} />} 
                  sheetsUrl={sheetsUrls.google} 
                  setSheetsUrl={(s) => setSheetsUrls(p => ({...p, google: s}))}
                  onSync={handlePlatformSync}
                  isSyncing={!!isSyncing['google']}
                  onDataLoaded={handleDataLoaded}
                />
                <PlatformImportCard 
                  platformKey="tiktok"
                  platformLabel="TikTok Ads"
                  icon={<Smartphone size={22} />} 
                  sheetsUrl={sheetsUrls.tiktok} 
                  setSheetsUrl={(s) => setSheetsUrls(p => ({...p, tiktok: s}))}
                  onSync={handlePlatformSync}
                  isSyncing={!!isSyncing['tiktok']}
                  onDataLoaded={handleDataLoaded}
                />
                <PlatformImportCard 
                  platformKey="leads"
                  platformLabel="Leads CRM"
                  icon={<Users size={22} />} 
                  sheetsUrl={sheetsUrls.leads} 
                  setSheetsUrl={(s) => setSheetsUrls(p => ({...p, leads: s}))}
                  onSync={handlePlatformSync}
                  isSyncing={!!isSyncing['leads']}
                  onDataLoaded={handleDataLoaded}
                />
              </div>

              <div className="dashboard-card border-rose-100 bg-rose-50/10">
                <div className="flex items-start gap-6">
                  <div className="w-14 h-14 rounded-2xl bg-rose-100 flex items-center justify-center text-rose-600 shadow-sm border border-rose-200">
                    <RefreshCw size={28} />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-xl font-black text-slate-800 mb-2">Zona de Perigo: Limpeza de Dados</h3>
                    <p className="text-slate-600 text-sm leading-relaxed mb-6">
                      Ao limpar o sistema, todas as campanhas e leads importados serão removidos permanentemente. 
                      Isso permite que você inicie uma nova análise do zero com uma base limpa. 
                    </p>
                    <div className="flex gap-4">
                      <button 
                        onClick={() => {
                          if (resetConfirm) {
                            clearSystem();
                          } else {
                            setResetConfirm(true);
                          }
                        }}
                        className={cn(
                          "px-6 py-3 rounded-xl font-bold transition-all shadow-lg flex items-center gap-2",
                          resetConfirm ? "bg-rose-700 text-white animate-pulse shadow-rose-300" : "bg-rose-600 text-white hover:bg-rose-700 shadow-rose-200"
                        )}
                      >
                        {resetConfirm ? 'CONFIRMAR: EXCLUIR TUDO?' : 'Limpar Base de Informações'}
                      </button>
                      {resetConfirm && (
                        <button 
                          onClick={() => setResetConfirm(false)}
                          className="px-6 py-3 bg-white border border-slate-200 text-slate-400 rounded-xl font-bold hover:bg-slate-50 transition-all"
                        >
                          Cancelar
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="dashboard-card border border-indigo-100">
                  <h4 className="font-black text-slate-800 mb-4 flex items-center gap-2">
                    <History size={20} className="text-indigo-600" /> Exportar Base Atual
                  </h4>
                  <p className="text-sm text-slate-500 mb-6">Deseja baixar os dados combinados de todas as plataformas em formato CSV?</p>
                  <button className="w-full py-3 bg-white border-2 border-slate-200 text-slate-700 rounded-xl font-bold hover:border-indigo-400 hover:text-indigo-600 transition-all">
                    Exportar para Excel (XLSX)
                  </button>
                </div>
                <div className="dashboard-card border border-slate-100">
                  <h4 className="font-black text-slate-800 mb-4">Informações do Sistema</h4>
                  <div className="space-y-4">
                    <div className="flex justify-between text-xs font-bold border-b border-slate-50 pb-2">
                      <span className="text-slate-400">Versão do Engine</span>
                      <span className="text-slate-800">CriaHub v2.5.0-Pro</span>
                    </div>
                    <div className="flex justify-between text-xs font-bold border-b border-slate-50 pb-2">
                      <span className="text-slate-400">Total de Leads</span>
                      <span className="text-slate-800">{leads.length} Contatos</span>
                    </div>
                    <div className="flex justify-between text-xs font-bold">
                      <span className="text-slate-400">Campanhas Ativas</span>
                      <span className="text-slate-800">{campaigns.length} Registros</span>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
          </div>
        </AnimatePresence>
      </main>

      <AnimatePresence>
        {editingLead && (
          <EditLeadModal 
            lead={editingLead} 
            onClose={() => setEditingLead(null)} 
            onSave={updateLead} 
          />
        )}
        {viewingLead && (
          <LeadDetailsModal 
            lead={viewingLead} 
            onClose={() => setViewingLead(null)} 
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function EditLeadModal({ lead, onClose, onSave }: { lead: LeadData, onClose: () => void, onSave: (l: LeadData) => void }) {
  const [formData, setFormData] = useState<LeadData>({ ...lead });

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="bg-white rounded-[32px] w-full max-w-lg shadow-2xl overflow-hidden border border-slate-200 flex flex-col max-h-[90vh]"
      >
        <div className="p-8 border-b border-slate-100 flex justify-between items-center bg-slate-50/50 shrink-0">
          <div>
            <h3 className="text-xl font-black text-slate-800">Personalizar Lead</h3>
            <p className="text-xs text-slate-500 font-medium">Editando: {lead.name}</p>
          </div>
          <button 
            onClick={onClose}
            className="p-2 hover:bg-white hover:shadow-md rounded-full transition-all text-slate-400 hover:text-rose-500"
          >
            <Settings size={20} className="rotate-45" />
          </button>
        </div>

        <div className="p-8 space-y-6 overflow-y-auto flex-1">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest block mb-2">Nome Completo</label>
              <input 
                type="text" 
                value={formData.name}
                onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none"
              />
            </div>
            <div>
              <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest block mb-1">E-mail</label>
              <input 
                type="text" 
                value={formData.email || ''}
                onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest block mb-2">Fase Atual</label>
              <select 
                value={formData.phase}
                onChange={(e) => setFormData(prev => ({ ...prev, phase: e.target.value }))}
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none"
              >
                <option value="Em análise">Em análise</option>
                <option value="Em progresso">Em progresso</option>
                <option value="Qualificado">Qualificado</option>
                <option value="Aguardando Fechamento">Aguardando Fechamento</option>
                <option value="Perdido">Perdido</option>
                <option value="Venda concluída">Venda concluída</option>
              </select>
            </div>
            <div>
              <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest block mb-2">Qualificação (Score)</label>
              <select 
                value={formData.qualification || ''}
                onChange={(e) => setFormData(prev => ({ ...prev, qualification: e.target.value as any }))}
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none"
              >
                <option value="">Não avaliado</option>
                <option value="Quente">Quente 🔥 (Fechamento Imediato)</option>
                <option value="Morno">Morno ⚡ (Interessado)</option>
                <option value="Frio">Frio ❄️ (Baixo interesse)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest block mb-1">Valor do Fechamento (EUR)</label>
            <input 
              type="number" 
              value={formData.value || ''}
              onChange={(e) => setFormData(prev => ({ ...prev, value: parseFloat(e.target.value) || 0 }))}
              className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none"
              placeholder="0.00"
            />
          </div>

          <div>
            <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest block mb-1">Serviço Desejado</label>
            <textarea 
              value={formData.serviceRequested || ''}
              onChange={(e) => setFormData(prev => ({ ...prev, serviceRequested: e.target.value }))}
              className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none h-20 resize-none mb-4"
            />
            <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest block mb-1">Notas Internas (Follow-up)</label>
            <textarea 
              value={formData.notes || ''}
              onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
              className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none h-20 resize-none"
              placeholder="Digite observações sobre o atendimento..."
            />
          </div>
        </div>

        <div className="p-8 bg-slate-50 flex gap-3 shrink-0 border-t border-slate-100">
          <button 
            onClick={onClose}
            className="flex-1 px-6 py-4 bg-white border border-slate-200 text-slate-600 rounded-2xl font-black hover:bg-slate-100 transition-all text-sm"
          >
            Cancelar
          </button>
          <button 
            onClick={() => onSave(formData)}
            className="flex-[2] px-6 py-4 bg-indigo-600 text-white rounded-2xl font-black shadow-lg shadow-indigo-200 hover:bg-indigo-700 transition-all text-sm flex items-center justify-center gap-2"
          >
            <RefreshCw size={18} />
            Salvar Alterações
          </button>
        </div>
      </motion.div>
    </div>
  );
}

function NavItem({ icon, label, active, onClick }: { icon: React.ReactNode, label: string, active: boolean, onClick?: () => void }) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "w-full flex items-center gap-4 px-5 py-4 rounded-2xl text-[13px] font-black transition-all group relative duration-300",
        active 
          ? "bg-indigo-600/10 text-white border border-white/10 shadow-[0_10px_20px_rgba(79,70,229,0.1)]" 
          : "text-slate-400 hover:text-white hover:bg-white/5"
      )}
    >
      {active && (
        <motion.div 
          layoutId="active-nav"
          className="absolute left-0 w-1.5 h-6 bg-indigo-500 rounded-r-full"
        />
      )}
      <div className={cn(
        "transition-transform duration-300",
        active ? "text-indigo-400 scale-110" : "text-slate-500 group-hover:text-white"
      )}>
        {icon}
      </div>
      <span className="tracking-tight">{label}</span>
    </button>
  );
}

const ScatterTooltip = ({ active, payload }: any) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="bg-slate-900 border border-slate-700 p-4 rounded-2xl shadow-2xl backdrop-blur-md text-white">
        <p className="text-xs font-black mb-2 text-indigo-400 truncate max-w-[200px]">{data.name}</p>
        <div className="space-y-1 text-[10px] font-bold">
          <p>Investido: €{data.spend.toFixed(2)}</p>
          <p>Leads: {data.leads}</p>
          <p className="text-cyan-400">CPL: €{data.cpl.toFixed(2)}</p>
        </div>
      </div>
    );
  }
  return null;
};

function groupLeadsByPhase(data: LeadData[]) {
  const map = new Map<string, number>();
  data.forEach(l => {
    map.set(l.phase, (map.get(l.phase) || 0) + 1);
  });
  return Array.from(map.entries()).map(([phase, count]) => ({ phase, count }));
}

function FunnelStep({ label, value, color, percentage, isLast }: { label: string, value: number, color: string, percentage: number, isLast?: boolean }) {
  return (
    <div className="relative group">
      <div className="flex justify-between items-end mb-3">
        <div className="flex flex-col">
          <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] leading-none mb-1.5">{label}</span>
          <div className="flex items-center gap-2">
             <div className={cn("w-2 h-2 rounded-full shadow-sm", color.replace('bg-', 'bg-'))} />
             <span className="text-xl font-black text-slate-800 tracking-tighter leading-none">{value.toLocaleString()}</span>
          </div>
        </div>
        <div className="text-right">
          <span className="text-[10px] font-black text-indigo-500 bg-indigo-50 px-2 py-1 rounded-lg border border-indigo-100">{percentage.toFixed(1)}%</span>
        </div>
      </div>
      <div className="h-3 bg-slate-50 rounded-full overflow-hidden flex border border-slate-100 shadow-inner">
        <motion.div 
          initial={{ width: 0 }}
          animate={{ width: `${percentage}%` }}
          transition={{ duration: 1.5, ease: [0.16, 1, 0.3, 1] }}
          className={cn("h-full rounded-full transition-all shadow-[0_0_15px_rgba(0,0,0,0.1)] relative overflow-hidden", color)} 
        >
          <div className="absolute inset-0 bg-gradient-to-r from-white/20 to-transparent" />
        </motion.div>
      </div>
      {!isLast && (
        <div className="flex justify-center my-2">
          <div className="w-[1px] h-4 bg-gradient-to-b from-indigo-200 to-transparent" />
        </div>
      )}
    </div>
  );
}

function StatCard({ 
  label, 
  value, 
  trend, 
  positive, 
  inverseTrendColor,
  icon: Icon
}: { 
  label: string, 
  value: string, 
  trend?: string, 
  positive?: boolean, 
  inverseTrendColor?: boolean,
  icon?: any
}) {
  const isTrendPositive = positive;
  const isColorGood = inverseTrendColor ? !isTrendPositive : isTrendPositive;

  return (
    <div className="premium-card group hover:scale-[1.02] transition-all duration-500">
      <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/5 rounded-full -mr-12 -mt-12 group-hover:bg-indigo-500/10 transition-colors" />
      <div className="flex justify-between items-start mb-6 relative z-10">
        <span className="stat-label flex items-center gap-2">
          <div className={cn(
            "w-1.5 h-1.5 rounded-full",
            isColorGood ? "bg-emerald-400" : "bg-rose-400"
          )} />
          {label}
        </span>
        {Icon && (
          <div className="p-3 bg-slate-50 text-slate-400 group-hover:text-indigo-600 group-hover:bg-indigo-50 rounded-2xl transition-all shadow-sm">
            <Icon size={20} />
          </div>
        )}
      </div>
      <div className="relative z-10">
        <h4 className="stat-value text-4xl mb-4">{value}</h4>
        {trend && (
          <div className={cn(
            "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-black tracking-tight shadow-sm",
            isColorGood ? "bg-emerald-50 text-emerald-600 border border-emerald-100" : "bg-rose-50 text-rose-600 border border-rose-100"
          )}>
            {isTrendPositive !== undefined && (isTrendPositive ? <TrendingUp size={12} /> : <ArrowDownRight size={12} />)}
            {trend}
          </div>
        )}
      </div>
    </div>
  );
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white/80 backdrop-blur-2xl border border-white/50 p-6 rounded-[32px] shadow-[0_40px_100px_rgba(0,0,0,0.15)] ring-1 ring-black/5">
        <p className="text-[10px] text-slate-400 uppercase font-black mb-4 tracking-[0.2em] border-b border-slate-100 pb-2">
          {formatSafeDate(label, 'dd MMM yyyy')}
        </p>
        <div className="space-y-4">
          {payload.map((entry: any, i: number) => (
            <div key={i} className="flex items-center justify-between gap-12 group">
              <div className="flex items-center gap-3">
                <div className="w-2.5 h-2.5 rounded-full shadow-sm" style={{ backgroundColor: entry.color || entry.fill }} />
                <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">{entry.name}</span>
              </div>
              <span className="text-sm font-black text-slate-900 font-mono">
                {typeof entry.value === 'number' ? 
                  (entry.name.toLowerCase().includes('investimento') || entry.name.toLowerCase().includes('spend') ? 
                    `€${entry.value.toLocaleString('pt-PT', { minimumFractionDigits: 2 })}` : 
                    entry.value.toLocaleString('pt-PT')) : 
                  entry.value}
              </span>
            </div>
          ))}
        </div>
        <div className="mt-4 pt-4 border-t border-slate-50 flex items-center gap-2">
          <Sparkles size={12} className="text-indigo-400" />
          <span className="text-[9px] font-black text-slate-300 uppercase tracking-wider">Insights em tempo real</span>
        </div>
      </div>
    );
  }
  return null;
};

const SimpleBarTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-slate-900 border border-slate-700 px-3 py-2 rounded-lg shadow-xl">
        <p className="text-xs font-bold text-white">€{payload[0].value.toFixed(2)}</p>
      </div>
    );
  }
  return null;
};

function groupCampaignsByCountry(data: CampaignData[]): { country: string, spend: number }[] {
  const map = new Map<string, number>();
  data.forEach(c => {
    map.set(c.country, (map.get(c.country) || 0) + c.amountSpent);
  });
  return Array.from(map.entries())
    .map(([country, spend]) => ({ country, spend }))
    .sort((a, b) => b.spend - a.spend);
}

function LeadDetailsModal({ lead, onClose }: { lead: LeadData, onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="bg-white rounded-[32px] w-full max-w-2xl shadow-2xl overflow-hidden border border-slate-200 flex flex-col max-h-[90vh]"
      >
        <div className="p-8 border-b border-slate-100 flex justify-between items-start bg-slate-50/50">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="w-12 h-12 rounded-2xl bg-indigo-600 flex items-center justify-center text-white font-black text-lg shadow-lg">
                {lead.name.substring(0, 2).toUpperCase()}
              </div>
              <div>
                <h3 className="text-xl font-black text-slate-800">{lead.name}</h3>
                <p className="text-xs text-slate-500 font-bold uppercase tracking-widest">{lead.phase}</p>
              </div>
            </div>
            <p className="text-[10px] text-slate-400 font-medium">ID do Lead: {lead.id}</p>
          </div>
          <button 
            onClick={onClose}
            className="p-3 hover:bg-white hover:shadow-md rounded-full transition-all text-slate-400 hover:text-rose-500"
          >
            <Settings size={20} className="rotate-45" />
          </button>
        </div>

        <div className="p-8 overflow-y-auto space-y-8 flex-1">
          {/* Main Info Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <section className="space-y-4">
              <h4 className="text-[10px] font-black uppercase text-indigo-600 tracking-[0.2em]">Contactos Diretos</h4>
              <div className="space-y-3">
                <DetailRow icon={<Mail size={14}/>} label="E-mail" value={lead.email || 'Não informado'} />
                <DetailRow icon={<Phone size={14}/>} label="Telemóvel" value={lead.phone || 'Não informado'} />
                <DetailRow icon={<RefreshCw size={14}/>} label="WhatsApp" value={lead.whatsapp || 'Não informado'} />
              </div>
            </section>

            <section className="space-y-4">
              <h4 className="text-[10px] font-black uppercase text-indigo-600 tracking-[0.2em]">Origem do Tráfego</h4>
              <div className="space-y-3">
                <DetailRow icon={<Globe size={14}/>} label="Canal" value={lead.channel} />
                <DetailRow icon={<Layers size={14}/>} label="Formulário" value={lead.form} />
                <DetailRow icon={<Calendar size={14}/>} label="Criado em" value={formatSafeDate(lead.createdAt, 'dd/MM/yyyy HH:mm')} />
              </div>
            </section>
          </div>

          <div className="h-px bg-slate-100" />

          {/* Form Content */}
          <section className="space-y-4">
            <h4 className="text-[10px] font-black uppercase text-indigo-600 tracking-[0.2em]">Respostas do Formulário</h4>
            <div className="bg-slate-50 rounded-2xl p-6 border border-slate-100">
              <p className="text-[10px] font-black text-slate-400 uppercase mb-2">Serviço/Informação Solicitada:</p>
              <p className="text-sm font-bold text-slate-700 leading-relaxed italic">
                "{lead.serviceRequested || 'O lead não preencheu observações adicionais no formulário.'}"
              </p>
            </div>
          </section>

          {/* Meta Attribution Details */}
          {(lead.adName || lead.campaignName) && (
            <section className="space-y-4">
              <h4 className="text-[10px] font-black uppercase text-indigo-600 tracking-[0.2em]">Atribuição Meta Ads</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 bg-indigo-50/50 rounded-xl border border-indigo-100">
                  <p className="text-[8px] font-black text-indigo-400 uppercase tracking-widest mb-1">Campanha</p>
                  <p className="text-xs font-bold text-indigo-900">{lead.campaignName || 'N/A'}</p>
                </div>
                <div className="p-4 bg-indigo-50/50 rounded-xl border border-indigo-100">
                  <p className="text-[8px] font-black text-indigo-400 uppercase tracking-widest mb-1">Anúncio</p>
                  <p className="text-xs font-bold text-indigo-900">{lead.adName || 'N/A'}</p>
                </div>
              </div>
            </section>
          )}

          <section className="space-y-4">
            <h4 className="text-[10px] font-black uppercase text-indigo-600 tracking-[0.2em]">Qualificação & Valor</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-5 bg-slate-50 rounded-2xl border border-slate-100">
                <p className="text-[10px] font-black text-slate-400 uppercase mb-1">Temperatura</p>
                <p className="text-sm font-black text-slate-800">
                  {lead.qualification ? `${lead.qualification} ${lead.qualification === 'Quente' ? '🔥' : lead.qualification === 'Morno' ? '⚡' : '❄️'}` : 'Não avaliado'}
                </p>
              </div>
              <div className="p-5 bg-emerald-50 rounded-2xl border border-emerald-100">
                <p className="text-[10px] font-black text-emerald-600 uppercase mb-1">Valor do Contrato</p>
                <p className="text-sm font-black text-emerald-900">€{lead.value?.toFixed(2) || '0.00'}</p>
              </div>
            </div>
          </section>

          {lead.notes && (
            <section className="space-y-4">
              <h4 className="text-[10px] font-black uppercase text-indigo-600 tracking-[0.2em]">Notas Internas</h4>
              <div className="bg-amber-50/50 rounded-2xl p-6 border border-amber-100">
                <p className="text-sm font-medium text-slate-700 leading-relaxed whitespace-pre-wrap">
                  {lead.notes}
                </p>
              </div>
            </section>
          )}
        </div>

        <div className="p-8 bg-slate-50 border-t border-slate-100 flex justify-end">
          <button 
            onClick={onClose}
            className="px-8 py-4 bg-slate-800 text-white rounded-2xl font-black shadow-xl hover:scale-105 active:scale-95 transition-all text-sm"
          >
            Fechar Visualização
          </button>
        </div>
      </motion.div>
    </div>
  );
}

function DetailRow({ icon, label, value }: { icon: React.ReactNode, label: string, value: string }) {
  return (
    <div className="flex items-center gap-3">
      <div className="text-slate-400">{icon}</div>
      <div>
        <p className="text-[8px] font-black text-slate-400 uppercase tracking-tighter leading-none mb-0.5">{label}</p>
        <p className="text-xs font-black text-slate-700">{value}</p>
      </div>
    </div>
  );
}

