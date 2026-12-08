import express from 'express';
import { createServer as createViteServer } from 'vite';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const appletConfigPath = path.join(__dirname, 'firebase-applet-config.json');
const appletConfig = fs.existsSync(appletConfigPath)
  ? JSON.parse(fs.readFileSync(appletConfigPath, 'utf8'))
  : {};

const FIREBASE_WEB_API_KEY: string =
  process.env.VITE_FIREBASE_API_KEY || appletConfig.apiKey || '';

interface VerifiedTokenUser {
  localId: string;
  email?: string;
  emailVerified?: boolean;
  disabled?: boolean;
}

async function verifyFirebaseIdToken(idToken: string): Promise<VerifiedTokenUser | null> {
  if (!FIREBASE_WEB_API_KEY || !idToken || idToken.length > 8192) {
    return null;
  }

  try {
    const response = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(FIREBASE_WEB_API_KEY)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );

    if (!response.ok) return null;
    const data = (await response.json()) as { users?: VerifiedTokenUser[] };
    const user = Array.isArray(data?.users) ? data.users[0] : null;
    if (!user || user.disabled || !user.emailVerified) {
      return null;
    }
    return user;
  } catch {
    return null;
  }
}

async function startServer() {
  const app = express();
  const PORT = process.env.PORT || 3000;

  app.use(express.json({ limit: '256kb' }));

  // Authenticated & input-validated Gemini AI endpoint
  app.post('/api/ai-analyze', async (req, res) => {
    try {
      const authHeader = req.headers.authorization || '';
      const bearerMatch = /^Bearer\s+(.+)$/i.exec(authHeader);
      if (!bearerMatch) {
        return res.status(401).json({ error: 'Autenticação obrigatória para acessar o CorretorIA.' });
      }

      const verifiedUser = await verifyFirebaseIdToken(bearerMatch[1].trim());
      if (!verifiedUser) {
        return res.status(401).json({ error: 'Sessão inválida, expirada ou e-mail não verificado.' });
      }

      const { prompt, leadsSummary } = req.body ?? {};
      if (typeof prompt !== 'string' || !prompt.trim() || prompt.trim().length > 4000) {
        return res.status(400).json({ error: 'Prompt inválido ou acima do limite permitido (4000 caracteres).' });
      }

      const sanitizedLeads = Array.isArray(leadsSummary)
        ? leadsSummary.slice(0, 200).map((item: any) => ({
            development: typeof item?.development === 'string' ? item.development.slice(0, 150) : '',
            origin: typeof item?.origin === 'string' ? item.origin.slice(0, 100) : '',
            status: typeof item?.status === 'string' ? item.status.slice(0, 60) : '',
            broker: typeof item?.broker === 'string' ? item.broker.slice(0, 120) : '',
            value: typeof item?.value === 'number' && Number.isFinite(item.value) ? item.value : 0,
          }))
        : [];

      const cleanPrompt = prompt.trim();
      const apiKey = process.env.GEMINI_API_KEY;

      const systemInstruction = `Você é o CorretorIA, um gerente geral de vendas imobiliárias experiente, consultor sênior de crédito habitacional (SBPE, FGTS, Minha Casa Minha Vida) e estrategista de plantão de vendas.
Seu objetivo é analisar os dados agregados dos leads, corretores, empreendimentos e origens de tráfego, oferecendo:
1. Diagnóstico do funil (taxa de conversão de leads para visitas, montagem de pastas e aprovação de crédito).
2. Estratégias práticas para destravar crédito condicionado (fiador, comprovação de renda informal, co-titular).
3. Scripts humanizados e prontos para envio no WhatsApp para cada situação de cliente.
4. Análise de ROI por canal de marketing e direcionamento tático para a equipe de corretores.
Responda sempre em português do Brasil com formatação elegante em Markdown, direto ao ponto e motivador.`;

      if (apiKey) {
        const ai = new GoogleGenAI({
          apiKey,
          httpOptions: {
            headers: {
              'User-Agent': 'aistudio-build',
            },
          },
        });

        const candidateModels = ['gemini-3.1-flash-lite', 'gemini-3.8-flash', 'gemini-flash-latest'];

        for (const model of candidateModels) {
          try {
            const response = await ai.models.generateContent({
              model,
              contents: [
                {
                  role: 'user',
                  parts: [
                    {
                      text: `${systemInstruction}\n\nContexto dos Leads e Empreendimentos no CRM:\n${JSON.stringify(sanitizedLeads, null, 2)}\n\nSolicitação do Corretor / Gestor:\n${cleanPrompt}`,
                    },
                  ],
                },
              ],
            });

            if (response.text) {
              return res.json({ result: response.text });
            }
          } catch (modelErr: any) {
            console.warn(`Model ${model} falhou:`, modelErr?.message || 'erro desconhecido');
          }
        }
      }

      // Contextual local intelligence fallback if external API is temporarily unavailable
      const total = sanitizedLeads.length;
      const visits = sanitizedLeads.filter((l) => l.status === 'visita_plantao').length;
      const pastas = sanitizedLeads.filter((l) => l.status === 'montagem_pasta').length;
      const condicionados = sanitizedLeads.filter((l) => l.status === 'credito_condicionado').length;
      const aprovados = sanitizedLeads.filter((l) => l.status === 'credito_aprovado').length;
      const vendas = sanitizedLeads.filter((l) => l.status === 'venda_realizada').length;

      let fallbackText = '';
      const promptLower = cleanPrompt.toLowerCase();

      if (promptLower.includes('whatsapp') || promptLower.includes('mensagem')) {
        fallbackText = `### 📲 Modelos de Mensagens de WhatsApp para seus Clientes

**1. Para Lead com Crédito Condicionado:**
> "Olá, [Nome do Cliente]! Tudo bem? Aqui é o seu corretor do [Empreendimento]. Tenho uma excelente notícia: seu processo no banco avançou! Para liberarmos 100% da sua aprovação, o analista pediu apenas a complementação de [documento/comprovante]. Conseguimos enviar isso hoje para garantir as condições da tabela?"

**2. Confirmação de Visita ao Plantão:**
> "Olá [Nome do Cliente], tudo bem? Estamos te esperando hoje às [Horário] aqui no plantão do [Empreendimento]! O café já está pronto e separei a planta decorada que você mais gostou. Qualquer imprevisto me avise por aqui!"

**3. Follow-up de Crédito Aprovado:**
> "Parabéns, [Nome do Cliente]! Seu crédito imobiliário foi **100% APROVADO** pelo banco! A unidade [Unidade] está reservada para você. Quando podemos nos encontrar para assinar a proposta e garantir sua nova conquista?"`;
      } else if (promptLower.includes('gargalo') || promptLower.includes('funil') || promptLower.includes('convers')) {
        fallbackText = `### 📊 Diagnóstico do Funil de Vendas ImmoFlow

Analisando a base atual de **${total} leads**:
- **Visitas ao Plantão:** ${visits} clientes em atendimento presencial.
- **Pastas em Montagem:** ${pastas} clientes reunindo documentos.
- **Créditos Condicionados:** ${condicionados} processos travados aguardando documentação complementar.
- **Crédito Aprovado:** ${aprovados} clientes prontos para fechar contrato.
- **Vendas Realizadas:** ${vendas} fechamentos concretizados.

**💡 Ações Recomendadas para Destravar Vendas:**
1. **Prioridade Máxima nos Condicionados:** Entre em contato imediato com os ${condicionados} clientes com crédito condicionado. Solicite composição de renda com cônjuge/familiar ou extratos bancários atualizados.
2. **Aceleração da Montagem de Pastas:** Estabeleça um prazo de 48h para o recolhimento de RG, comprovante de residência e IRPF para enviar ao correspondente bancário.
3. **Foco no Fechamento dos Aprovados:** Agende reunião presencial com os clientes aprovados para assinatura imediata da proposta antes do fechamento do mês.`;
      } else {
        fallbackText = `### 🏢 Análise Estratégica do CorretorIA

Com base nos registros atuais do seu plantão:
- **Pipeline Ativo:** ${total} leads cadastrados com **${vendas} vendas concluídas** e **${aprovados} créditos prontos para contrato**.
- **Canal de Destaque:** Os canais digitais (Instagram Ads e Portais) são os que mais alimentam o início do funil.
- **Recomendação Tática:** O maior ganho financeiro imediato está em converter os clientes com **Crédito Aprovado (${aprovados})** e solucionar as pendências dos **Condicionados (${condicionados})**.

*Dica do Gestor:* Mantenha o checklist de documentos atualizado no ImmoFlow e registre cada contato no histórico para que nenhum lead esfrie no plantão!`;
      }

      return res.json({ result: fallbackText });
    } catch {
      return res.status(500).json({ error: 'Erro interno ao processar solicitação.' });
    }
  });

  // Vite middleware for development
  const vite = await createViteServer({
    server: { middlewareMode: true },
    appType: 'spa',
  });

  app.use(vite.middlewares);

  app.listen(Number(PORT), '0.0.0.0', () => {
    console.log(`Servidor rodando em http://localhost:${PORT}`);
  });
}

startServer();
