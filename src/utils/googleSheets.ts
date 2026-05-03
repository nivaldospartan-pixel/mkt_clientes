import { CampaignData, LeadData } from '../types';
import { parseISO, isValid, format, parse } from 'date-fns';

export function extractSpreadsheetId(url: string): string | null {
  const match = url.match(/\/d\/([a-zA-Z0-9-_]+)/);
  return match ? match[1] : null;
}

export async function fetchGoogleSheetData(spreadsheetId: string, accessToken: string | null) {
  if (!accessToken) throw new Error('Acesso não autorizado. Por favor, conecte sua conta Google.');
  
  const range = 'A1:Z1000';
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${range}`;

  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.error?.message || 'Erro ao carregar dados do Google Sheets.');
  }

  const data = await response.json();
  return data.values;
}

export async function fetchPublicCSV(spreadsheetId: string) {
  const url = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/gviz/tq?tqx=out:csv`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error('Falha ao acessar os dados públicos da planilha.');
  }
  const text = await response.text();
  if (text.trim().startsWith('<!DOCTYPE') || text.includes('<html')) {
    throw new Error('A planilha requer permissão de acesso. Verifique se o compartilhamento está como "Qualquer pessoa com o link".');
  }
  return text;
}

function robustParseFloat(val: any): number {
  if (typeof val === 'number') return val;
  if (val === undefined || val === null || val === '') return 0;
  
  let str = val.toString().trim();
  
  // Remove currency symbols (including Euro, Dollar, Reais) and spaces
  str = str.replace(/[€$R£\s]/g, '');
  
  // Keep only digits, dots, commas, and minus sign
  str = str.replace(/[^\d.,-]/g, '');
  
  if (!str) return 0;

  const lastComma = str.lastIndexOf(',');
  const lastDot = str.lastIndexOf('.');
  
  if (lastComma > lastDot) {
    // European/BR format: 1.234,56 -> remove dots, replace comma with dot
    str = str.replace(/\./g, '').replace(',', '.');
  } else if (lastDot > lastComma && lastComma !== -1) {
    // US format: 1,234.56
    str = str.replace(/,/g, '');
  } else if (lastDot !== -1 && lastComma === -1) {
    // Only dot: could be decimal (US 1.23) or thousands (EU 1.234)
    // If it's 3 digits AND value is "likely" large?
    // Let's assume dot is decimal unless there are multiple dots
    const dotsCount = (str.match(/\./g) || []).length;
    if (dotsCount > 1) {
      str = str.replace(/\./g, '');
    } else {
      // Single dot. If it's e.g. 1.234 and the column is "Reach", it's thousands.
      // If it's "Spend", it's usually cents.
      // Heuristic: If it has 3 digits and no other decimals in sheet? 
      // safer to assume decimal for small parts.
      // But user said 510.526 was wrong. 
      // Actually, if it's 510.526, and it became 510526, that's what ruined it.
      // So let's keep the dot as decimal.
    }
  } else if (lastComma !== -1) {
    // Only comma: treat as decimal
    str = str.replace(',', '.');
  }
  
  const result = parseFloat(str);
  return isNaN(result) ? 0 : result;
}

function robustParseDate(val: any): string | null {
  if (!val) return null;
  const str = val.toString().trim();
  if (!str || str.toLowerCase().includes('total')) return null;

  // Try ISO first
  const iso = parseISO(str);
  if (isValid(iso) && str.includes('-')) return format(iso, 'yyyy-MM-dd');
  
  // Try common formats
  const formats = ['dd/MM/yyyy', 'MM/dd/yyyy', 'dd-MM-yyyy', 'yyyy-MM-dd', 'd/M/yyyy', 'M/d/yyyy'];
  for (const f of formats) {
    try {
      const d = parse(str, f, new Date());
      if (isValid(d)) return format(d, 'yyyy-MM-dd');
    } catch (e) {
      // continue
    }
  }

  // Fallback to native Date parser
  const native = new Date(str);
  if (isValid(native)) return format(native, 'yyyy-MM-dd');

  return null;
}

function normalizePlatform(val: any): 'Meta' | 'Google' | 'TikTok' | 'GA4' | 'Other' {
  if (!val) return 'Other';
  const str = val.toString().toLowerCase().trim();
  if (str.includes('meta') || str.includes('fb') || str.includes('facebook') || str.includes('ig') || str.includes('instagram')) return 'Meta';
  if (str.includes('google') || str.includes('gads') || str.includes('youtube')) return 'Google';
  if (str.includes('tiktok') || str.includes('tt')) return 'TikTok';
  if (str.includes('ga4') || str.includes('analytics')) return 'GA4';
  return 'Other';
}

export function parseSheetRows(rows: any[][]): { campaigns: CampaignData[], leads: LeadData[] } {
  const campaigns: CampaignData[] = [];
  const leads: LeadData[] = [];

  if (!rows || rows.length < 2) return { campaigns, leads };

  // Common keywords for column mapping
  const campaignKeywords = ['campaign_name', 'campaign', 'campanha', 'anúncio', 'ads', 'campaign name', 'nome da campanha'];
  const spendKeywords = ['amount_spent', 'valor_gasto', 'spent', 'gasto', 'valor gasto', 'investimento', 'invest', 'custo', 'spend', 'amount'];
  const leadCountKeywords = ['results', 'result', 'lead', 'convers', 'meta', 'objetivo', 'resultados', 'conversões'];
  const emailKeywords = ['email', 'e-mail', 'mail', 'correio', 'contato'];
  const nameKeywords = ['name', 'nome', 'lead name', 'full name', 'nome completo'];
  const noteKeywords = ['pergunta', 'que_', 'qual_', 'serviço', 'servico', 'procura', 'note', 'nota', 'obs', 'comentário', 'comentario', 'mensagem', 'resposta', 'observa'];
  const phoneKeywords = ['phone', 'telefone', 'telemóvel', 'telemovel', 'tel', 'whatsapp', 'contato', 'celular', 'número', 'numero', 'telem'];
  const dateKeywords = ['day', 'dia', 'date', 'data', 'start', 'begin', 'início', 'inico', 'created_time', 'time'];

  let headerRowIndex = 0;
  let headers: string[] = [];

  // Find the header row
  for (let i = 0; i < Math.min(rows.length, 20); i++) {
    const row = rows[i].map(c => (c || '').toString().toLowerCase().trim());
    const matchesCampaign = row.some(c => campaignKeywords.some(k => c === k || c.includes(k)));
    const matchesSpend = row.some(c => spendKeywords.some(k => c === k || c.includes(k)));
    const matchesLeadData = row.some(c => emailKeywords.some(k => c === k || (c.length > 2 && c.includes(k))));
    const matchesDate = row.some(c => dateKeywords.some(k => c === k || c.includes(k)));

    if ((matchesCampaign && (matchesSpend || matchesDate)) || matchesLeadData) {
      headerRowIndex = i;
      headers = row;
      break;
    }
  }

  if (headers.length === 0) {
    headers = rows[0].map(c => (c || '').toString().toLowerCase().trim());
    headerRowIndex = 0;
  }

  const dataRows = rows.slice(headerRowIndex + 1);

  dataRows.forEach((row, index) => {
    if (!row || row.length === 0) return;

    const rowObj: any = {};
    headers.forEach((header, i) => {
      if (header) {
        const key = header;
        rowObj[key] = row[i];
      }
    });

    const getVal = (keywords: string[], exclude?: string[]) => {
      // 1. Try exact match
      const exactHeader = headers.find(h => keywords.includes(h) && (!exclude || !exclude.some(e => h.includes(e))));
      if (exactHeader) return rowObj[exactHeader];

      // 2. Try partial match
      const partialHeader = headers.find(h => keywords.some(k => h.includes(k)) && (!exclude || !exclude.some(e => h.includes(e))));
      if (partialHeader) return rowObj[partialHeader];

      return null;
    };

    // Mapping prioritizing spent
    const campaignNameVal = getVal(campaignKeywords);
    
    // Hardening spend mapping
    const spendVal = getVal(['amount_spent', 'valor_gasto', 'spent', 'gasto', 'valor gasto', 'investimento', 'custo', 'invest'], ['clique', 'click', 'convers', 'meta', 'objetivo', 'roas', 'cpc', 'cpm', 'cpl']) || 
                     getVal(['spend', 'valor', 'amount'], ['clique', 'click', 'convers', 'roas', 'cpc']);
    
    const leadsCountVal = getVal(leadCountKeywords, ['custo', 'valor', 'spend', 'invest']);
    const emailVal = getVal(emailKeywords);
    const phoneVal = getVal(phoneKeywords);
    const nameVal = getVal(nameKeywords);

    const spend = robustParseFloat(spendVal);
    const leadsCount = robustParseFloat(leadsCountVal);

    const hasContact = !!emailVal || !!phoneVal;
    
    // If it has campaign name AND (spend > 0 or date exists or no contact info)
    const isCampaign = !!campaignNameVal && !hasContact;
    const isLeadRecord = hasContact || (!!nameVal && !isCampaign);

    if (isCampaign) {
      const cName = (campaignNameVal || '').toString().trim();
      if (!cName || 
          cName.toLowerCase().includes('total') || 
          cName.toLowerCase() === 'sum' || 
          cName.toLowerCase().includes('resumo') ||
          cName === 'Grand Total') return;

      const startDate = robustParseDate(getVal(dateKeywords));
      if (!startDate) return; 

      const status = (getVal(['status', 'estado', 'veiculação']) || 'Active').toString().trim();
      
      campaigns.push({
        platform: normalizePlatform(getVal(['platform', 'plataforma'])),
        start: startDate,
        end: robustParseDate(getVal(['end', 'fim', 'término', 'termino'])) || startDate,
        name: cName,
        country: getVal(['country', 'país', 'pais', 'região']) || 'N/A',
        status: status,
        results: leadsCount,
        resultType: getVal(['type', 'tipo', 'tipo de resultado']) || 'Leads',
        costPerResult: robustParseFloat(getVal(['cpl', 'custo/'])),
        budgetType: getVal(['budget', 'orçamento']) || 'Daily',
        amountSpent: spend,
        clicks: robustParseFloat(getVal(['clicks', 'cliques'])),
        impressions: parseInt(robustParseFloat(getVal(['impressions', 'impressões', 'visualizações'])).toString()),
        reach: parseInt(robustParseFloat(getVal(['reach', 'alcance'])).toString()),
        adSet: (getVal(['adset', 'conjunto', 'grupo', 'ad set']) || '').toString().trim()
      });
    } else if (isLeadRecord) {
      const name = (nameVal || 'Anonymous').toString().trim();
      const email = (emailVal || '').toString().trim();
      const phone = (phoneVal || '').toString().trim();
      const platformVal = getVal(['platform', 'plataforma', 'canal', 'source', 'origem']);

      leads.push({
        id: getVal(['id', 'identificador']) || `gsheet_${index}_${Date.now()}`,
        createdAt: robustParseDate(getVal(dateKeywords)) || format(new Date(), 'yyyy-MM-dd'),
        name: name,
        email: email || null,
        source: getVal(['source', 'fonte', 'origem', 'página', 'campaign_name']) || 'Google Sheet',
        form: getVal(['form', 'formulário', 'página', 'form_name']) || 'S/F',
        channel: (platformVal || 'Direct').toString(),
        platform: normalizePlatform(platformVal),
        phase: getVal(['phase', 'fase', 'etapa']) || 'Novo',
        status: getVal(['status', 'resultado', 'lead_status', 'etapa'])?.toString().toLowerCase().includes('suc') ? 'Success' : 
               (getVal(['status', 'resultado', 'lead_status', 'etapa'])?.toString().toLowerCase().includes('fail') ? 'Failure' : 'In Progress'),
        phone: phone || null,
        whatsapp: getVal(['whatsapp', 'wpp', 'zap']) || null,
        value: robustParseFloat(getVal(['value', 'valor', 'venda', 'fechamento', 'closing_value'])),
        notes: (getVal(noteKeywords) || getVal(['que_serviço', 'que_servico', 'que_procura', 'serviço', 'servico']) || '').toString(),
        qualification: (getVal(['qualification', 'qualificação', 'qualificacao', 'score', 'temperatura', 'status_qualificacao'])?.toString().toLowerCase().includes('hot') || 
                        getVal(['qualification', 'qualificação', 'qualificacao'])?.toString().toLowerCase().includes('quen')) ? 'Quente' :
                       (getVal(['qualification', 'qualificação', 'qualificacao'])?.toString().toLowerCase().includes('warm') || 
                        getVal(['qualification', 'qualificação', 'qualificacao'])?.toString().toLowerCase().includes('morn')) ? 'Morno' :
                       (getVal(['qualification', 'qualificação', 'qualificacao'])?.toString().toLowerCase().includes('cold') || 
                        getVal(['qualification', 'qualificação', 'qualificacao'])?.toString().toLowerCase().includes('frio')) ? 'Frio' : undefined
      });
    }
  });

  return { campaigns, leads };
}
