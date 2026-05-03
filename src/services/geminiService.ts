import { GoogleGenAI } from "@google/genai";

let aiInstance: any = null;

function getAI() {
  if (!aiInstance) {
    aiInstance = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  }
  return aiInstance;
}

export async function getAIInsight(metrics: any, campaigns: any[], leads: any[] = [], tab: string = 'dashboard') {
  try {
    const ai = getAI();
    
    let persona = "Super Gestor de Tráfego e Estrategista de Performance PRO";
    let focus = "";
    let instructions = "";

    switch(tab) {
      case 'dashboard':
        persona = "Estrategista-Chefe de Operações (COO) e Growth Hacker";
        focus = "Visão geral do negócio, eficiência de capital e saúde do funil de vendas.";
        instructions = `
          1. Analise o ROAS estimado e eficiência do investimento total.
          2. Identifique tendências de crescimento ou retração.
          3. Dê uma nota de 0 a 10 para a saúde atual da operação.
          💰 [SAÚDE FINANCEIRA] | 📈 [POTENCIAL DE CRESCIMENTO] | 🛡️ [GESTÃO DE RISCO]
        `;
        break;
      case 'campaigns':
        persona = "Media Buyer Master & Especialista em Algoritmos de Ad-Tech";
        focus = "Performance técnica de anúncios, conjuntos de anúncios e otimização de orçamentos.";
        instructions = `
          1. Identifique o anúncio com melhor custo-benefício.
          2. Aponte "Vazamentos de Orçamento": campanhas que gastam muito e trazem pouco resultado real.
          3. Sugira ajustes de lance ou trocas de criativos baseados nos dados.
          🎯 [OTIMIZAÇÃO TÉCNICA] | ✂️ [CORTES NECESSÁRIOS] | 🧪 [TESTE A/B SUGERIDO]
        `;
        break;
      case 'leads':
        persona = "Especialista em CRM, Funil de Vendas e Qualidade de Leads";
        focus = "Fluxo de conversão, qualidade dos contatos capturados e eficiência do time comercial.";
        instructions = `
          1. Analise a taxa de avanço entre as fases do CRM.
          2. Identifique gargalos: onde os leads estão ficando travados?
          3. Sugira uma estratégia de nutrição ou qualificação imediata.
          👥 [QUALIDADE DO FUNIL] | 🛑 [ONDE ESTAMOS PERDENDO] | 📧 [AÇÃO DE CRM]
        `;
        break;
      case 'reports':
        persona = "Analista de Dados Senior & Especialista em ROI/LTV";
        focus = "Relatórios profundos, cruzamento de dados de anúncios com faturamento real.";
        instructions = `
          1. Faça uma análise de "Matriz de Atribuição" profunda.
          2. Projete resultados para o próximo mês baseados na tendência atual.
          3. Forneça um "Plano de Guerra" de 3 passos para dobrar o ROI.
          📊 [ANÁLISE PROFUNDA] | 🔮 [PROJEÇÃO DE RESULTADOS] | ⚔️ [PLANO DE GUERRA]
        `;
        break;
    }

    const prompt = `
      Você é um ${persona}.
      FOCO: ${focus}
      Não repita informações óbvias. Seja cirúrgico, direto e use tom profissional porem agressivo em busca de resultados.
      
      DADOS TÉCNICOS:
      - Investimento Total: €${metrics.totalSpend}
      - Faturamento Gerado: €${metrics.totalRevenue}
      - ROI Geral: ${((metrics.totalRevenue / metrics.totalSpend) || 0).toFixed(2)}x
      - Leads Capturados: ${metrics.totalLeads} (CPL: €${metrics.avgCostPerLead})
      - Vendas/Conversões: ${metrics.totalConverted} (Taxa: ${metrics.salesConv}%)
      
      DISPONIBILIDADE MULTI-PLATAFORMA:
      - A plataforma agora cruza dados de Meta Ads, TikTok Ads e Google Ads.
      - Foco em identificar qual canal traz o lead mais barato vs qual traz o lead que REALMENTE compra.
      
      LISTA DE CAMPANHAS (Top 10):
      ${campaigns.slice(0, 10).map(c => `- ${c.name}: Gasto €${c.amountSpent}, Leads ${c.results}, CPL €${c.costPerResult}`).join('\n')}

      ${leads.length > 0 ? `AMOSTRA DE LEADS RECENTES:\n${leads.slice(0, 5).map(l => `- ${l.name} (${l.phase})`).join('\n')}` : ''}
      
      INSTRUÇÕES ESPECÍFICAS DA ABA:
      ${instructions}
      
      Formate com emojis e use markdown (negrito e listas).
    `;

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
    });

    return response.text || "Não foi possível gerar a análise no momento.";
  } catch (error) {
    console.error("AI Analysis Error:", error);
    return "Erro ao conectar com a IA. Verifique sua chave de API ou tente novamente mais tarde.";
  }
}
