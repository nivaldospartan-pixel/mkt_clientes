
import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import { CampaignData, LeadData } from '../types';
import { parse as parseDate, isValid } from 'date-fns';

// Helper to transform various date formats found in Meta exports
const robustParseDate = (dateStr: string): string => {
  if (!dateStr) return new Date().toISOString();
  const clean = String(dateStr).trim().toLowerCase();
  
  // 1. Try DD/MM/YYYY (Common in PT/BR) - PRIORITIZE THIS
  const dmY = parseDate(clean, 'dd/MM/yyyy', new Date());
  if (isValid(dmY)) return dmY.toISOString();

  // 2. Try "1 de março de 2026" (Google Ads PT-BR format)
  if (clean.includes(' de ')) {
    const months: Record<string, number> = {
      'janeiro': 0, 'fevereiro': 1, 'março': 2, 'abril': 3, 'maio': 4, 'junho': 5,
      'julho': 6, 'agosto': 7, 'setembro': 8, 'outubro': 9, 'novembro': 10, 'dezembro': 11
    };
    const parts = clean.split(/\s+de\s+/);
    if (parts.length === 3) {
      const day = parseInt(parts[0]);
      const month = months[parts[1]];
      const year = parseInt(parts[2]);
      if (!isNaN(day) && month !== undefined && !isNaN(year)) {
        const d = new Date(year, month, day);
        if (isValid(d)) return d.toISOString();
      }
    }
  }

  // 3. Try direct ISO YYYY-MM-DD
  const d = new Date(clean);
  if (isValid(d) && clean.includes('-')) return d.toISOString();

  // 3. Try MM/DD/YYYY
  const mdY = parseDate(clean, 'MM/dd/yyyy', new Date());
  if (isValid(mdY)) return mdY.toISOString();

  // 4. Fallback for time components or other native formats
  const cleaned = clean.replace(/([ap]m)$/i, ' $1').trim();
  const d2 = new Date(cleaned);
  if (isValid(d2)) return d2.toISOString();

  return new Date().toISOString();
};

export const parseFile = async (file: File): Promise<{ campaigns?: CampaignData[], leads?: LeadData[] }> => {
  const extension = file.name.split('.').pop()?.toLowerCase();

  return new Promise((resolve, reject) => {
    if (extension === 'csv') {
      const reader = new FileReader();
      reader.onload = (e) => {
        const buffer = e.target?.result as ArrayBuffer;
        const uint8 = new Uint8Array(buffer);
        
        // Detect UTF-16 (common in Meta exports) by looking for null bytes
        let content = '';
        const hasNulls = uint8.slice(0, 1000).some(b => b === 0);
        
        if (hasNulls) {
          const decoder = new TextDecoder('utf-16');
          content = decoder.decode(uint8);
        } else {
          const decoder = new TextDecoder('utf-8');
          content = decoder.decode(uint8);
        }

        const lines = content.split(/\r?\n/).filter(l => l.trim().length > 0);
        
        let detectedDate: string | null = null;
        // Try to find a date range in the first few lines
        for (let i = 0; i < 8; i++) {
          if (lines[i] && (lines[i].includes(' de ') || lines[i].includes('/') || lines[i].includes('-'))) {
            const months = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
            if (months.some(m => lines[i].toLowerCase().includes(m))) {
              const match = lines[i].match(/(\d{1,2}\s+de\s+[^\d\s,]+\s+de\s+\d{4})/i);
              if (match) {
                detectedDate = match[1];
                break;
              }
            }
          }
        }

        // FIND TRUE HEADER INDEX
        // We look for a line that has many columns AND contains key ad metrics in the header
        let headerIndex = lines.findIndex(line => {
          const l = line.toLowerCase();
          const colCount = l.split(/[;,]/).length;
          if (colCount < 4) return false;

          // Must contain at least two heavy keywords or certain specific headers
          const keywords = [
            'campanha', 'campaign', 'status', 'orçamento', 'budget', 
            'cliques', 'clicks', 'custo', 'cost', 'spend', 'impressed', 
            'lead', 'convers', 'result'
          ];
          const matches = keywords.filter(k => l.includes(k));
          
          // Specific unique platform triggers
          const uniqueTriggers = [
            'início dos relatórios', 'montante gasto', 'nome do anúncio',
            'taxa de interação', 'roas desejado', 'tipo de estratégia de lances'
          ];
          const hasTrigger = uniqueTriggers.some(t => l.includes(t));

          return matches.length >= 3 || hasTrigger;
        });

        if (headerIndex === -1) headerIndex = 0;
        
        const csvContent = lines.slice(headerIndex).join('\n');
        
        Papa.parse(csvContent, {
          header: true,
          skipEmptyLines: true,
          dynamicTyping: true,
          delimiter: "", // Auto-detect delimiter
          complete: (results) => {
            const data = results.data as any[];
            // Inject the detected date into rows if they don't have one
            const processedData = data.map(row => {
              if (detectedDate && !row['Início'] && !row['Start'] && !row['Data'] && !row['Início dos relatórios'] && !row['Início dos relatórios']) {
                return { ...row, _detectedDate: detectedDate };
              }
              return row;
            });
            resolve(processParsedData(processedData));
          },
          error: (error) => reject(error),
        });
      };
      reader.onerror = (error) => reject(error);
      reader.readAsArrayBuffer(file);
    } else if (extension === 'xlsx' || extension === 'xls') {
      const reader = new FileReader();
      reader.onload = (e) => {
        const bstr = e.target?.result;
        const wb = XLSX.read(bstr, { type: 'binary' });
        const wsname = wb.SheetNames[0];
        const ws = wb.Sheets[wsname];
        const data = XLSX.utils.sheet_to_json(ws);
        resolve(processParsedData(data as any[]));
      };
      reader.onerror = (error) => reject(error);
      reader.readAsBinaryString(file);
    } else {
      reject(new Error('Formato de arquivo não suportado. Use CSV ou Excel.'));
    }
  });
};

const processParsedData = (data: any[]): { campaigns?: CampaignData[], leads?: LeadData[] } => {
  if (data.length === 0) return {};

  const headers = Object.keys(data[0]);
  const headersLower = headers.map(k => k.toLowerCase().trim());
  
  const isLead = (headersLower.some(h => h === 'id' || h === 'lead_id' || h === 'id do lead') && 
                  (headersLower.some(h => h.includes('time') || h.includes('criação') || h.includes('criado')))) || 
                 (headersLower.includes('ad_id') && headersLower.includes('campaign_id')) ||
                 (headersLower.some(h => h.includes('nome') || h.includes('name')) && headersLower.some(h => h.includes('email') || h.includes('e-mail'))) ||
                 (headersLower.some(h => h.includes('formulário') || h.includes('form')) && headersLower.some(h => h.includes('id') || h.includes('nome') || h.includes('name'))) ||
                 (headersLower.some(h => h.includes('email')) && (headersLower.some(h => h.includes('phone') || h.includes('tel') || h.includes('nome'))));
  
  const isGenericLead = !isLead && headersLower.some(h => h.includes('criado') || h.includes('time')) && 
                       (headersLower.some(h => h.includes('nome') || h.includes('name'))) && 
                       (headersLower.some(h => h.includes('telemóvel') || h.includes('phone') || h.includes('telefone') || h.includes('mobile')));

  const isCampaign = headersLower.some(h => 
    h.includes('início dos relatórios') || 
    h.includes('nome do anúncio') || 
    h.includes('montante gasto') || 
    h.includes('campaign name') ||
    h.includes('campanha') ||
    h.includes('status da campanha') ||
    h.includes('conversões') ||
    h.includes('amount spent') ||
    h.includes('investment')
  );

  const cleanStr = (val: any): string => {
    if (val === null || val === undefined) return '';
    return String(val).replace(/\0/g, '').replace(/^"|"$/g, '').trim();
  };

  if (isLead || isGenericLead) {
    // ... no changes to lead mapping needed, it's already robust
    const leads: LeadData[] = data.map(row => {
      const findVal = (possibleKeys: string[]) => {
        let key = headers.find(h => possibleKeys.includes(cleanStr(h).toLowerCase()));
        if (!key) {
          key = headers.find(h => possibleKeys.some(pk => cleanStr(h).toLowerCase().includes(pk)));
        }
        return key ? cleanStr(row[key]) : null;
      };

      const name = findVal(['nome completo', 'nome', 'full_name', 'name', 'primeiro nome']) || 'Lead S/N';
      const email = findVal(['e-mail', 'email', 'email_field', 'e_mail']) || '';
      const phone = findVal(['telemóvel', 'phone_number', 'phone', 'número_de_telemóvel', 'telefone']) || '';
      const leadId = findVal(['id', 'lead_id', 'id do lead']) || `lead_${Math.random().toString(36).substr(2, 9)}`;
      const phase = findVal(['fase', 'lead_status', 'status', 'etapa']) || 'Em análise';

      return {
        id: leadId,
        status: phase === 'Venda concluída' ? 'Success' : (phase === 'Perdido' ? 'Failure' : 'In Progress'),
        platform: (findVal(['platform', 'plataforma', 'canal', 'source']) as any) || 'Meta',
        createdAt: robustParseDate(findVal(['criado', 'created_time', 'time', 'data'])),
        name,
        email,
        phone,
        source: findVal(['fonte', 'source', 'campaign_name', 'nome da campanha']) || 'Manual',
        form: findVal(['formulário', 'form_name', 'form']) || 'N/A',
        channel: findVal(['canal', 'channel', 'platform']) || 'N/A',
        phase,
        whatsapp: findVal(['whatsapp', 'número do whatsapp']),
        value: parseFloat(findVal(['valor', 'value', 'fechamento'])?.replace(/[^0-9.]/g, '') || '0') || undefined,
        qualification: findVal(['qualificação', 'temperatura', 'qualification']) as any,
        serviceRequested: findVal(['serviço', 'que_serviço_procuras?', 'service_requested']),
      };
    });
    return { leads };
  }

  if (isCampaign) {
    const campaigns: CampaignData[] = data.map(row => {
      const findVal = (possibleKeys: string[]) => {
        let found = headers.find(h => possibleKeys.includes(cleanStr(h).toLowerCase()));
        if (!found) found = headers.find(h => possibleKeys.some(pk => cleanStr(h).toLowerCase().includes(pk)));
        return found ? row[found] : null;
      };

      const cleanNumeric = (val: any): number => {
        if (val === null || val === undefined) return 0;
        let s = String(val).replace(/[€$R$\s"]/g, '').trim();
        
        if (!s) return 0;

        // Pattern for BR/PT formats (1.234,56 or 3.039,79)
        // If it has a comma, it's likely the decimal separator
        if (s.includes(',')) {
          // Remove ALL dots (thousands) and replace comma with dot (decimal)
          s = s.replace(/\./g, '').replace(',', '.');
        } else {
          // If no comma but has a dot, we need to decide if it's thousands or decimal
          // In Google Ads PT-BR, dots are usually thousands: 278.318
          // If the dot is followed by 1 or 2 digits, it might be decimal. 
          // If followed by 3 digits, it's almost certainly thousands.
          const parts = s.split('.');
          if (parts.length > 1 && parts[parts.length - 1].length === 3) {
            s = s.replace(/\./g, '');
          }
        }
        
        const n = parseFloat(s);
        return isNaN(n) ? 0 : n;
      };

      const rawName = findVal(['campanha', 'campaign name', 'nome do anúncio', 'name']);
      const name = cleanStr(rawName);
      
      if (!name || name === 'N/A' || name.toLowerCase().includes('total')) return null;

      const results = cleanNumeric(findVal(['conversões', 'resultados', 'results', 'conversions']));
      const amountSpent = cleanNumeric(findVal(['custo', 'montante gasto', 'amount spent', 'spend', 'investment', 'cost', 'montante gasto (eur)', 'montante gasto (brl)', 'investimento']));
      
      // Platform detection
      let platformValue: any = 'Meta';
      if (headersLower.some(h => 
          h.includes('status da campanha') || 
          h.includes('estratégia de lances') || 
          h.includes('valor conv.') ||
          h.includes('lead telefônico') ||
          h.includes('pontuação de otimização') ||
          h.includes('tipo de estratégia de lances')
      )) {
        platformValue = 'Google';
      } else if (headersLower.some(h => h.includes('ad group') || h.includes('tiktok') || h.includes('tt_'))) {
        platformValue = 'TikTok';
      } else if (headersLower.some(h => 
          h.includes('início dos relatórios') || 
          h.includes('classificação de qualidade') ||
          h.includes('definição de atribuição') ||
          h.includes('apresentação de anúncios')
      )) {
        platformValue = 'Meta';
      }

      const clicks = cleanNumeric(findVal(['cliques', 'clicks', 'interações', 'interactions', 'cliques no ligação', 'link clicks']));
      const roas = cleanNumeric(findVal(['valor conv. / custo', 'roas', 'return on ad spend', 'roas de compra', 'valor da conv./custo']));
      const impressions = cleanNumeric(findVal(['impr.', 'impressões', 'impressions', 'impressoes']));
      const ctr = cleanNumeric(findVal(['ctr', 'taxa de interação', 'interaction rate', 'ctr (cliques no ligação)']));
      const revenue = cleanNumeric(findVal(['valor conv.', 'valor da conversão', 'valor total de conversão', 'conv. value']));
      const convRate = cleanNumeric(findVal(['taxa de conv.', 'conversion rate', 'taxa de conversão']));

      // Filter out meta-rows like "Total: Conta" or blank rows
      if (!name || name.length < 2 || name.toLowerCase().startsWith('total:') || name.toLowerCase() === 'campanha' || name.toLowerCase().includes('relatório')) return null;

      return {
        id: findVal(['id', 'campaign_id', 'id do anúncio']) || `camp_${Math.random().toString(36).substr(2, 9)}`,
        platform: platformValue,
        start: robustParseDate(findVal(['início', 'periíodo', 'start', 'data', 'início dos relatórios']) || row['_detectedDate']),
        end: robustParseDate(findVal(['fim', 'end', 'fim dos relatórios']) || row['_detectedDate']),
        name,
        country: findVal(['país', 'region', 'country']) || 'PT',
        status: findVal(['status da campanha', 'status', 'estado', 'apresentação de anúncios', 'campaign status']) || 'active',
        results,
        resultType: findVal(['tipo de campanha', 'indicador', 'type', 'indicador de resultados', 'objective']) || 'Conversion',
        costPerResult: results > 0 ? amountSpent / results : 0,
        budgetType: 'Campaign',
        amountSpent,
        impressions,
        reach: cleanNumeric(findVal(['alcance', 'reach'])) || impressions,
        clicks: clicks || (findVal(['indicador de resultados'])?.toString().includes('link_click') ? results : 0),
        ctr: ctr || (impressions > 0 ? (clicks / impressions) * 100 : 0),
        roas: roas || (amountSpent > 0 ? (revenue / amountSpent) : 0),
        cpc: clicks > 0 ? amountSpent / clicks : 0,
        revenue,
        convRate,
        adSet: findVal(['conjunto', 'ad set', 'ad group', 'conjunto de anúncios', 'nome do conjunto de anúncios']) || 'Padrão'
      };
    }).filter((c) => c !== null) as CampaignData[];
    
    return { campaigns };
  }

  return {};
};
