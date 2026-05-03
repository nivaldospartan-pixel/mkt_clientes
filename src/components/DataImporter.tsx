import React, { useRef } from 'react';
import { Upload, FileText, CheckCircle2, AlertCircle, RefreshCw } from 'lucide-react';
import { parseFile } from '../utils/parser';
import { CampaignData, LeadData } from '../types';
import { motion, AnimatePresence } from 'motion/react';

interface DataImporterProps {
  onDataLoaded: (data: { campaigns?: CampaignData[], leads?: LeadData[] }) => void;
}

export function DataImporter({ onDataLoaded }: DataImporterProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = React.useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [message, setMessage] = React.useState('');
  const [progress, setProgress] = React.useState(0);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setStatus('loading');
    setProgress(10);
    setMessage(`Lendo ${files.length} arquivo(s)...`);

    try {
      let count = 0;
      for (const file of files) {
        try {
          setMessage(`Processando: ${file.name}`);
          // Small delay for UI breath
          await new Promise(r => setTimeout(r, 400));
          
          const data = await parseFile(file);
          
          if (data.campaigns || data.leads) {
            const countItems = (data.campaigns?.length || 0) + (data.leads?.length || 0);
            setMessage(`Processado: ${file.name} (${countItems} itens)`);
            onDataLoaded(data);
          } else {
            setMessage(`Arquivo ign: ${file.name} (vazio)`);
            console.warn(`Arquivo ${file.name} não reconhecido.`);
          }
        } catch (fileErr) {
          console.error(`Erro no arquivo ${file.name}:`, fileErr);
        }
        
        count++;
        const percent = Math.round((count / files.length) * 100);
        setProgress(percent);
      }
      
      setStatus('success');
      setProgress(100);
      setMessage(`Importação concluída: ${files.length} arquivos.`);
      setTimeout(() => {
        setStatus('idle');
        setProgress(0);
      }, 4000);
    } catch (err) {
      setStatus('error');
      setMessage(err instanceof Error ? err.message : 'Erro ao processar arquivo.');
      setProgress(0);
    }
    
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-3">
        <input 
          type="file" 
          ref={fileInputRef}
          onChange={handleFileChange}
          className="hidden"
          accept=".csv, .xlsx, .xls"
          multiple
        />
        
        <button 
          onClick={() => fileInputRef.current?.click()}
          disabled={status === 'loading'}
          className={cn(
            "flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black transition-all shadow-sm border h-10",
            status === 'loading' ? "bg-slate-100 border-slate-200 text-slate-400" :
            status === 'success' ? "bg-emerald-50 border-emerald-200 text-emerald-700" :
            status === 'error' ? "bg-rose-50 border-rose-200 text-rose-700" :
            "bg-indigo-600 border-indigo-700 text-white hover:bg-indigo-700 shadow-indigo-200"
          )}
        >
          {status === 'loading' ? (
            <RefreshCw size={16} className="animate-spin" />
          ) : status === 'success' ? (
            <CheckCircle2 size={16} />
          ) : status === 'error' ? (
            <AlertCircle size={16} />
          ) : (
            <Upload size={16} />
          )}
          <span>{status === 'success' ? 'Importado!' : status === 'error' ? 'Falha' : status === 'loading' ? 'Importando...' : 'Importar Planilha'}</span>
        </button>

        {status !== 'idle' && (
          <div className="flex flex-col">
            <span className="text-[10px] font-black uppercase text-slate-400 tracking-tighter max-w-[120px] truncate leading-none mb-1">
              {message}
            </span>
            {status === 'loading' && (
              <span className="text-[10px] font-black text-indigo-600">{progress}%</span>
            )}
          </div>
        )}
      </div>

      {/* Progress Bar */}
      <AnimatePresence>
        {status === 'loading' && (
          <motion.div 
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 4 }}
            exit={{ opacity: 0, height: 0 }}
            className="w-full bg-slate-100 rounded-full overflow-hidden"
          >
            <motion.div 
              className="h-full bg-indigo-500"
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.3 }}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// Helper to keep code clean since we are in a subcomponent
function cn(...inputs: any[]) {
  return inputs.filter(Boolean).join(' ');
}
