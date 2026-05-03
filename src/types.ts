
export interface CampaignData {
  id?: string;
  platform: 'Meta' | 'Google' | 'TikTok' | 'GA4' | 'Other';
  start: string;
  end: string;
  name: string;
  country: string;
  status: string;
  results: number | null;
  resultType: string;
  costPerResult: number | null;
  budgetType: string;
  amountSpent: number;
  impressions: number;
  reach: number;
  adSet?: string;
  clicks?: number;
  ctr?: number;
  roas?: number;
  cpc?: number;
  cvr?: number;
  revenue?: number;
  convRate?: number;
}

export interface LeadData {
  id: string;
  createdAt: string;
  name: string;
  email: string | null;
  source: string;
  form: string;
  channel: string;
  phase: string;
  status: 'In Progress' | 'Success' | 'Failure';
  phone: string | null;
  whatsapp: string | null;
  adId?: string;
  adName?: string;
  adsetId?: string;
  adsetName?: string;
  campaignId?: string;
  campaignName?: string;
  platform?: 'Meta' | 'Google' | 'TikTok' | 'GA4' | 'Other';
  serviceRequested?: string;
  isOrganic?: boolean;
  qualification?: 'Quente' | 'Morno' | 'Frio';
  value?: number;
  notes?: string;
}

export interface PlatformMetrics {
  platform: string;
  spend: number;
  leads: number;
  revenue: number;
  cpl: number;
  roi: number;
}

export interface DailyStats {
  date: string;
  spend: number;
  impressions: number;
  reach: number;
  leads: number;
}
