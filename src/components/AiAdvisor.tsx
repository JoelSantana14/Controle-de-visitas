import React, { useState } from 'react';
import { Sparkles, Send, Bot, User, Loader2, ArrowRight } from 'lucide-react';
import { Lead, ThemeMode, BorderMode } from '../types';
import { auth } from '../firebase';

interface AiAdvisorProps {
  leads: Lead[];
  theme?: ThemeMode;
  borderMode?: BorderMode;
}

export const AiAdvisor: React.FC<AiAdvisorProps> = ({ 
  leads,
  theme = 'bordo',
  borderMode = 'destacada'
}) => {
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<Array<{ role: 'user' | 'assistant'; content: string }>>([
    {
      role: 'assistant',
      content: 'Olá! Sou o **CorretorIA**, seu gerente de vendas imobiliárias e especialista em funil de conversão. Posso analisar os leads em seu plantão, sugerir mensagens de WhatsApp para clientes com crédito condicionado ou pendente de documentos, e ajudar a alavancar suas vendas. Como posso ajudar hoje?'
    }
  ]);

  const handleSend = async (customPrompt?: string) => {
    const textToSend = customPrompt || prompt;
    if (!textToSend.trim() || loading) return;

    const newMessages = [...messages, { role: 'user' as const, content: textToSend }];
    setMessages(newMessages);
    if (!customPrompt) setPrompt('');
    setLoading(true);

    try {
      const idToken = await auth.currentUser?.getIdToken();
      if (!idToken) {
        throw new Error('Sessão não autenticada.');
      }

      const response = await fetch('/api/ai-analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          prompt: textToSend.slice(0, 4000),
          leadsSummary: leads.slice(0, 200).map(l => ({
            development: l.development,
            origin: l.origin,
            status: l.status,
            broker: l.brokerName,
            value: l.propertyValue
          }))
        })
      });

      const contentType = response.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        throw new Error('Servidor retornou resposta HTML (não JSON). Usando inteligência local.');
      }

      const data = await response.json();
      if (data.error) {
        throw new Error(data.error);
      }

      setMessages([...newMessages, { role: 'assistant', content: data.result }]);
    } catch (err: any) {
      console.warn('Usando fallback local devido a resposta não-JSON ou erro:', err);
      const total = leads.length;
      const visits = leads.filter(l => l.status === 'visita_plantao').length;
      const pastas = leads.filter(l => l.status === 'montagem_pasta').length;
      const condicionados = leads.filter(l => l.status === 'credito_condicionado').length;
      const aprovados = leads.filter(l => l.status === 'credito_aprovado').length;
      const vendas = leads.filter(l => l.status === 'venda_realizada').length;

      let fallbackText = '';
      const promptLower = textToSend.toLowerCase();

      if (promptLower.includes('whatsapp') || promptLower.includes('mensagem')) {
        fallbackText = `### 📲 Modelos de Mensagens de WhatsApp para seus Clientes\n\n**1. Para Lead com Crédito Condicionado:**\n> "Olá! Tudo bem? Aqui é o seu corretor do plantão. Seu processo no banco avançou! Para liberarmos 100% da sua aprovação, o analista pediu a complementação rápida de documento. Podemos enviar hoje para garantir as condições?"\n\n**2. Confirmação de Visita ao Plantão:**\n> "Olá! Estamos te esperando hoje aqui no plantão de vendas! Separei a unidade decorada que você mais gostou. Qualquer imprevisto me avise por aqui!"`;
      } else if (promptLower.includes('gargalo') || promptLower.includes('funil') || promptLower.includes('convers')) {
        fallbackText = `### 📊 Diagnóstico do Funil de Vendas ImmoFlow\n\nBase atual de **${total} leads**:\n- **Visitas ao Plantão:** ${visits}\n- **Pastas em Montagem:** ${pastas}\n- **Créditos Condicionados:** ${condicionados}\n- **Crédito Aprovado:** ${aprovados}\n- **Vendas Realizadas:** ${vendas}\n\n**💡 Recomendações:**\n1. Priorize os ${condicionados} clientes com crédito condicionado.\n2. Agilize o recolhimento de documentos para montagem de pastas.\n3. Feche negócio com os ${aprovados} clientes aprovados.`;
      } else {
        fallbackText = `### 🏢 Análise Estratégica do CorretorIA\n\n- **Pipeline Ativo:** ${total} leads com **${vendas} vendas concluídas** e **${aprovados} créditos aprovados**.\n- **Dica do Gestor:** Mantenha o checklist de documentos atualizado no ImmoFlow e registre cada contato no histórico!`;
      }

      setMessages([...newMessages, { role: 'assistant', content: fallbackText }]);
    } finally {
      setLoading(false);
    }
  };

  const quickPrompts = [
    'Analisar gargalos do funil e sugerir melhorias de conversão',
    'Escrever mensagem de WhatsApp para leads com crédito condicionado',
    'Quais leads devo priorizar esta semana para fechar vendas?',
    'Resumo do desempenho dos corretores e origens mais rentáveis'
  ];

  const getContainerBorder = () => {
    if (borderMode === 'destacada') {
      return 'border border-slate-300/90 dark:border-slate-700/80 shadow-xs';
    }
    return 'border border-slate-200/80 dark:border-slate-800/90';
  };

  const getButtonBg = () => {
    switch (theme) {
      case 'bordo': return 'bg-rose-900 hover:bg-rose-800 text-white';
      case 'azul': return 'bg-blue-700 hover:bg-blue-600 text-white';
      case 'esmeralda': return 'bg-emerald-700 hover:bg-emerald-800 text-white';
      case 'dourado': return 'bg-amber-700 hover:bg-amber-600 text-white';
    }
  };

  return (
    <div className="space-y-5 max-w-4xl mx-auto animate-in fade-in duration-200">
      
      {/* Architectural Header */}
      <div className={`bg-white dark:bg-[#111622] ${getContainerBorder()} rounded-2xl p-6`}>
        <div className="flex items-center gap-3.5">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${getButtonBg()}`}>
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              CorretorIA · Assistente Comercial
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Análise de gargalos do funil, scripts de WhatsApp e priorização estratégica de atendimento.
            </p>
          </div>
        </div>
      </div>

      {/* Quick Prompt Actions */}
      <div className="flex flex-wrap gap-2">
        {quickPrompts.map((qp, idx) => (
          <button
            key={idx}
            onClick={() => handleSend(qp)}
            disabled={loading}
            className="text-xs font-medium px-3.5 py-2 bg-white dark:bg-[#111622] border border-slate-200 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-600 text-slate-700 dark:text-slate-300 rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <span>{qp}</span>
            <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
          </button>
        ))}
      </div>

      {/* Chat Container */}
      <div className={`bg-white dark:bg-[#111622] ${getContainerBorder()} rounded-2xl flex flex-col h-[540px]`}>
        
        {/* Messages List */}
        <div className="flex-1 p-6 overflow-y-auto space-y-4">
          {messages.map((msg, index) => (
            <div
              key={index}
              className={`flex items-start gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}
            >
              <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                msg.role === 'user' 
                  ? getButtonBg()
                  : 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
              }`}>
                {msg.role === 'user' ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
              </div>

              <div className={`max-w-[80%] rounded-2xl p-4 text-sm leading-relaxed ${
                msg.role === 'user'
                  ? `${getButtonBg()} rounded-tr-xs`
                  : 'bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200/60 dark:border-slate-700 rounded-tl-xs'
              }`}>
                <div className="whitespace-pre-wrap">{msg.content}</div>
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex items-center gap-3 text-slate-500 dark:text-slate-400 text-sm">
              <div className="w-8 h-8 rounded-full bg-rose-100 dark:bg-rose-950 flex items-center justify-center">
                <Loader2 className="w-4 h-4 text-rose-600 animate-spin" />
              </div>
              <span>CorretorIA analisando dados do funil e preparando estratégias...</span>
            </div>
          )}
        </div>

        {/* Input Bar */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 rounded-b-2xl">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Digite sua dúvida ou pedido de estratégia para a IA..."
              className="flex-1 px-4 py-2.5 text-sm bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500 text-slate-900 dark:text-white shadow-xs"
            />
            <button
              type="submit"
              disabled={loading || !prompt.trim()}
              className={`px-5 py-2.5 ${getButtonBg()} disabled:opacity-50 font-medium text-sm rounded-xl shadow-sm transition-all flex items-center gap-2 cursor-pointer`}
            >
              <span>Enviar</span>
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>

      </div>

    </div>
  );
};
