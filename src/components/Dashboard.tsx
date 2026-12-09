import React, { useState } from 'react';
import {
  Users,
  MapPin,
  FolderOpen,
  CheckCircle2,
  XCircle,
  AlertCircle,
  BadgePercent,
  TrendingUp,
  PieChart as PieChartIcon,
  Bell,
  Clock,
  Phone,
  Target,
  Edit2,
  Check,
  ArrowUpRight,
} from 'lucide-react';
import { Lead, STAGE_CONFIG, BrokerItem, ThemeMode, BorderMode } from '../types';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';

interface DashboardProps {
  leads: Lead[];
  onSelectLead: (lead: Lead) => void;
  onNavigateTab: (tab: string) => void;
  brokers?: BrokerItem[];
  theme?: ThemeMode;
  borderMode?: BorderMode;
}

export const Dashboard: React.FC<DashboardProps> = ({
  leads,
  onSelectLead,
  onNavigateTab,
  brokers = [],
  theme = 'bordo',
  borderMode = 'destacada',
}) => {
  const [brokerGoals, setBrokerGoals] = useState<Record<string, number>>(() => {
    const defaultGoals: Record<string, number> = {};
    brokers.forEach((b) => {
      defaultGoals[b.name] = b.monthlyGoal || 1200000;
    });
    return defaultGoals;
  });

  const [editingBroker, setEditingBroker] = useState<string | null>(null);
  const [tempGoal, setTempGoal] = useState<number>(1200000);
  const [selectedBrokerFilter, setSelectedBrokerFilter] = useState<string>('todos');

  const activeLeads =
    selectedBrokerFilter === 'todos' ? leads : leads.filter((l) => l.brokerName === selectedBrokerFilter);

  const totalLeads = activeLeads.length;
  const visitsCount = activeLeads.filter((l) => l.status === 'visita_plantao' || l.visitDate).length;
  const foldersCount = activeLeads.filter((l) => l.status === 'montagem_pasta').length;
  const approvedCount = activeLeads.filter((l) => l.status === 'credito_aprovado').length;
  const conditionedCount = activeLeads.filter((l) => l.status === 'credito_condicionado').length;
  const rejectedCount = activeLeads.filter((l) => l.status === 'credito_reprovado').length;
  const salesCount = activeLeads.filter((l) => l.status === 'venda_realizada').length;

  const totalVGV = activeLeads
    .filter((l) => l.status === 'venda_realizada')
    .reduce((acc, curr) => acc + (curr.propertyValue || 0), 0);

  const conversionRate = totalLeads > 0 ? ((salesCount / totalLeads) * 100).toFixed(1) : '0.0';

  const getAccentPalette = () => {
    switch (theme) {
      case 'bordo':
        return {
          text: 'text-rose-800 dark:text-rose-400',
          iconBg: 'bg-rose-900/10 text-rose-900 dark:bg-rose-500/15 dark:text-rose-300',
          bar: 'bg-rose-900 dark:bg-rose-500',
          ring: 'focus:ring-rose-800',
          funnel: ['#881337', '#9f1239', '#be123c', '#e11d48', '#f43f5e'],
          chart: ['#881337', '#9f1239', '#be123c', '#e11d48', '#b45309', '#475569', '#0f766e', '#64748b'],
        };
      case 'esmeralda':
        return {
          text: 'text-emerald-700 dark:text-emerald-400',
          iconBg: 'bg-emerald-700/10 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300',
          bar: 'bg-emerald-700 dark:bg-emerald-500',
          ring: 'focus:ring-emerald-700',
          funnel: ['#065f46', '#047857', '#059669', '#10b981', '#14b8a6'],
          chart: ['#065f46', '#047857', '#059669', '#0f766e', '#1d4ed8', '#b45309', '#475569', '#64748b'],
        };
      case 'dourado':
        return {
          text: 'text-amber-700 dark:text-amber-400',
          iconBg: 'bg-amber-600/10 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300',
          bar: 'bg-amber-600 dark:bg-amber-500',
          ring: 'focus:ring-amber-600',
          funnel: ['#92400e', '#b45309', '#d97706', '#f59e0b', '#eab308'],
          chart: ['#92400e', '#b45309', '#d97706', '#881337', '#1d4ed8', '#047857', '#475569', '#64748b'],
        };
      default:
        return {
          text: 'text-blue-700 dark:text-blue-400',
          iconBg: 'bg-blue-600/10 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300',
          bar: 'bg-blue-600 dark:bg-blue-500',
          ring: 'focus:ring-blue-600',
          funnel: ['#1e3a8a', '#1d4ed8', '#2563eb', '#3b82f6', '#0284c7'],
          chart: ['#1d4ed8', '#2563eb', '#4f46e5', '#0284c7', '#059669', '#d97706', '#475569', '#64748b'],
        };
    }
  };

  const accent = getAccentPalette();

  const funnelCountLead = totalLeads;
  const funnelCountVisita = activeLeads.filter(
    (l) =>
      l.status === 'visita_plantao' ||
      l.status === 'montagem_pasta' ||
      l.status === 'credito_condicionado' ||
      l.status === 'credito_aprovado' ||
      l.status === 'venda_realizada' ||
      l.visitDate
  ).length;
  const funnelCountPasta = activeLeads.filter(
    (l) =>
      l.status === 'montagem_pasta' ||
      l.status === 'credito_condicionado' ||
      l.status === 'credito_aprovado' ||
      l.status === 'venda_realizada' ||
      l.pastaStatus === 'completa'
  ).length;
  const funnelCountAprovado = activeLeads.filter(
    (l) => l.status === 'credito_aprovado' || l.status === 'venda_realizada' || l.creditStatus === 'aprovado'
  ).length;
  const funnelCountVenda = salesCount;

  const funnelData = [
    { name: '1. Lead', count: funnelCountLead, conversion: '100%', fill: accent.funnel[0] },
    {
      name: '2. Visita',
      count: funnelCountVisita,
      conversion: `${funnelCountLead > 0 ? ((funnelCountVisita / funnelCountLead) * 100).toFixed(1) : '0.0'}%`,
      fill: accent.funnel[1],
    },
    {
      name: '3. Pasta',
      count: funnelCountPasta,
      conversion: `${funnelCountLead > 0 ? ((funnelCountPasta / funnelCountLead) * 100).toFixed(1) : '0.0'}%`,
      fill: accent.funnel[2],
    },
    {
      name: '4. Aprovado',
      count: funnelCountAprovado,
      conversion: `${funnelCountLead > 0 ? ((funnelCountAprovado / funnelCountLead) * 100).toFixed(1) : '0.0'}%`,
      fill: accent.funnel[3],
    },
    { name: '5. Venda', count: funnelCountVenda, conversion: `${conversionRate}%`, fill: accent.funnel[4] },
  ];

  const closedLeads = activeLeads.filter((l) => l.status === 'venda_realizada');
  let totalDays = 0;
  closedLeads.forEach((l) => {
    const created = new Date(l.createdAt).getTime();
    const updated = new Date(l.updatedAt || l.createdAt).getTime();
    const diffDays = Math.max(1, Math.round((updated - created) / (1000 * 60 * 60 * 24)));
    totalDays += diffDays;
  });
  const avgTimeToClose = closedLeads.length > 0 ? Math.round(totalDays / closedLeads.length) : 12;

  let activeDocsCount = 0;
  let pendingDocsCount = 0;
  activeLeads.forEach((l) => {
    (l.documents || []).forEach((doc) => {
      if (doc.status === 'aprovado' || doc.status === 'enviado') {
        activeDocsCount++;
      } else {
        pendingDocsCount++;
      }
    });
  });

  const todayStr = new Date().toISOString().slice(0, 10);
  const todayVisits = activeLeads.filter((l) => Boolean(l.visitDate && l.visitDate.startsWith(todayStr)));

  const originStats: Record<string, number> = {};
  activeLeads.forEach((l) => {
    originStats[l.origin] = (originStats[l.origin] || 0) + 1;
  });

  const originChartData = Object.entries(originStats)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);

  const brokerStats: Record<string, { count: number; sales: number; vgv: number }> = {};
  brokers.forEach((b) => {
    brokerStats[b.name] = { count: 0, sales: 0, vgv: 0 };
  });

  leads.forEach((l) => {
    if (!brokerStats[l.brokerName]) {
      brokerStats[l.brokerName] = { count: 0, sales: 0, vgv: 0 };
    }
    brokerStats[l.brokerName].count += 1;
    if (l.status === 'venda_realizada') {
      brokerStats[l.brokerName].sales += 1;
      brokerStats[l.brokerName].vgv += l.propertyValue || 0;
    }
  });

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
      maximumFractionDigits: 0,
    }).format(val);
  };

  const openWhatsApp = (phone: string, clientName: string) => {
    const cleanPhone = phone.replace(/\D/g, '');
    const message = encodeURIComponent(`Olá ${clientName}, tudo bem? Confirmando nossa visita ao plantão hoje...`);
    const link = document.createElement('a');
    link.href = `https://wa.me/55${cleanPhone}?text=${message}`;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const handleSaveGoal = (brokerName: string) => {
    setBrokerGoals((prev) => ({ ...prev, [brokerName]: tempGoal }));
    setEditingBroker(null);
  };

  const cardSurfaceClass =
    borderMode === 'destacada'
      ? 'bg-white dark:bg-[#111622] border border-slate-300/90 dark:border-slate-700/80 shadow-xs'
      : 'bg-white dark:bg-[#111622] border border-slate-200/80 dark:border-slate-800/90';

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-200">
      {/* Today Visits Callout Bar (Clean, high contrast, zero pulse clutter) */}
      {todayVisits.length > 0 && (
        <div className="bg-amber-50/90 dark:bg-amber-950/30 border border-amber-300/80 dark:border-amber-800/70 rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-800 dark:text-amber-300 flex items-center justify-center shrink-0">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                <h2>Agenda de Plantão para Hoje</h2>
                <span aria-hidden="true" className="text-slate-400">·</span>
                <span className="font-mono tabular-nums text-xs font-semibold text-amber-800 dark:text-amber-300">
                  {todayVisits.length} {todayVisits.length === 1 ? 'visita' : 'visitas'} ·{' '}
                  {new Date().toLocaleDateString('pt-BR')}
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                Clientes confirmados para atendimento presencial hoje no estande.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {todayVisits.map((tv) => (
              <div
                key={tv.id}
                className="bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800/70 rounded-xl px-3 py-2 text-xs flex items-center gap-3"
              >
                <div>
                  <p className="font-semibold text-slate-900 dark:text-white">{tv.clientName}</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1 font-mono tabular-nums">
                    <Clock className="w-3 h-3 shrink-0" />
                    <span>{tv.visitDate?.slice(11, 16) || 'Horário aberto'}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-sans">{tv.development}</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openWhatsApp(tv.clientPhone, tv.clientName)}
                  className="p-2 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 rounded-lg hover:bg-emerald-100 dark:hover:bg-emerald-900/60 transition-colors cursor-pointer"
                  title="Enviar mensagem no WhatsApp"
                >
                  <Phone className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Executive Header & Portfolio Summary */}
      <div className={`${cardSurfaceClass} rounded-2xl p-6 sm:p-7`}>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <p className={`text-xs font-semibold tracking-wide ${accent.text}`}>
              Portfólio Comercial & Operação de Plantão
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              Visão Geral de Vendas
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 max-w-2xl">
              {selectedBrokerFilter === 'todos'
                ? 'Desempenho consolidado de captação, visitas, análise documental e VGV fechado.'
                : `Visualizando indicadores individuais de ${selectedBrokerFilter}.`}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            {/* Key Revenue & Volume Highlight */}
            <div className="grid grid-cols-2 divide-x divide-slate-200 dark:divide-slate-800 border border-slate-200/90 dark:border-slate-800 rounded-xl bg-slate-50/70 dark:bg-slate-900/60">
              <div className="px-4 py-3">
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap">
                  VGV Total Fechado
                </p>
                <p className="font-mono tabular-nums text-lg sm:text-xl font-bold text-slate-900 dark:text-white mt-0.5 whitespace-nowrap">
                  {formatCurrency(totalVGV)}
                </p>
              </div>
              <div className="px-4 py-3">
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap">
                  Vendas Realizadas
                </p>
                <p className="font-mono tabular-nums text-lg sm:text-xl font-bold text-slate-900 dark:text-white mt-0.5 whitespace-nowrap">
                  {salesCount} {salesCount === 1 ? 'contrato' : 'contratos'}
                </p>
              </div>
            </div>

            {/* Broker Filter Control */}
            <div className="flex items-center gap-2">
              <select
                aria-label="Filtrar painel por corretor"
                value={selectedBrokerFilter}
                onChange={(e) => setSelectedBrokerFilter(e.target.value)}
                className={`h-11 px-3.5 text-xs font-medium bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:ring-2 ${accent.ring} cursor-pointer`}
              >
                <option value="todos">Todos os Corretores (Geral)</option>
                {brokers.map((b) => (
                  <option key={b.id} value={b.name}>
                    {b.name} · {b.team}
                  </option>
                ))}
              </select>
              {selectedBrokerFilter !== 'todos' && (
                <button
                  type="button"
                  onClick={() => setSelectedBrokerFilter('todos')}
                  className="h-11 px-3 text-xs font-semibold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
                >
                  Limpar
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 4-Column KPI Grid (Zero pill badges, tabular numerals) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigateTab('kanban')}
          className={`${cardSurfaceClass} rounded-2xl p-5 text-left hover:border-slate-400 dark:hover:border-slate-600 transition-colors cursor-pointer group`}
        >
          <div className="flex items-center justify-between">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${accent.iconBg}`}>
              <Users className="w-5 h-5" />
            </div>
            <ArrowUpRight className="w-4 h-4 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity" />
          </div>
          <div className="mt-4">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total de Leads</p>
            <p className="font-mono tabular-nums text-3xl font-bold text-slate-900 dark:text-white mt-1">
              {totalLeads}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('kanban')}
          className={`${cardSurfaceClass} rounded-2xl p-5 text-left hover:border-slate-400 dark:hover:border-slate-600 transition-colors cursor-pointer group`}
        >
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 flex items-center justify-center">
              <MapPin className="w-5 h-5" />
            </div>
            <ArrowUpRight className="w-4 h-4 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity" />
          </div>
          <div className="mt-4">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Visitas ao Plantão</p>
            <div className="flex items-baseline gap-2 mt-1">
              <p className="font-mono tabular-nums text-3xl font-bold text-slate-900 dark:text-white">
                {visitsCount}
              </p>
              {todayVisits.length > 0 && (
                <span className="font-mono tabular-nums text-xs font-semibold text-amber-700 dark:text-amber-400">
                  +{todayVisits.length} hoje
                </span>
              )}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('kanban')}
          className={`${cardSurfaceClass} rounded-2xl p-5 text-left hover:border-slate-400 dark:hover:border-slate-600 transition-colors cursor-pointer group`}
        >
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-700 dark:text-amber-300 flex items-center justify-center">
              <FolderOpen className="w-5 h-5" />
            </div>
            <ArrowUpRight className="w-4 h-4 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity" />
          </div>
          <div className="mt-4">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Pastas em Montagem</p>
            <p className="font-mono tabular-nums text-3xl font-bold text-slate-900 dark:text-white mt-1">
              {foldersCount}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('kanban')}
          className={`${cardSurfaceClass} rounded-2xl p-5 text-left hover:border-slate-400 dark:hover:border-slate-600 transition-colors cursor-pointer group`}
        >
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 flex items-center justify-center">
              <BadgePercent className="w-5 h-5" />
            </div>
            <ArrowUpRight className="w-4 h-4 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity" />
          </div>
          <div className="mt-4">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Vendas Realizadas</p>
            <p className="font-mono tabular-nums text-3xl font-bold text-slate-900 dark:text-white mt-1">
              {salesCount}
            </p>
          </div>
        </button>
      </div>

      {/* Unified Executive Metrics Strip (Hairline Dividers, Zero Emoji Boxes) */}
      <div className={`${cardSurfaceClass} rounded-2xl overflow-hidden`}>
        <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-slate-800">
          <div className="p-5 sm:p-6 flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Taxa de Conversão Total</p>
              <p className="font-mono tabular-nums text-2xl font-bold text-slate-900 dark:text-white mt-1">
                {conversionRate}%
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Leads convertidos em vendas</p>
            </div>
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${accent.iconBg}`}>
              <Target className="w-5 h-5" />
            </div>
          </div>

          <div className="p-5 sm:p-6 flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Tempo Médio de Fechamento</p>
              <p className="font-mono tabular-nums text-2xl font-bold text-slate-900 dark:text-white mt-1">
                {avgTimeToClose} dias
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Ciclo do lead ao contrato</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5" />
            </div>
          </div>

          <div className="p-5 sm:p-6 flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Documentação de Pastas</p>
              <p className="font-mono tabular-nums text-xl font-bold text-slate-900 dark:text-white mt-1">
                <span className="text-emerald-700 dark:text-emerald-400">{activeDocsCount}</span> ativos{' '}
                <span className="text-slate-400 font-normal">/</span>{' '}
                <span className="text-amber-700 dark:text-amber-400">{pendingDocsCount}</span> pendentes
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Arquivos conferidos nos dossiês</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
              <FolderOpen className="w-5 h-5" />
            </div>
          </div>
        </div>
      </div>

      {/* Sales Funnel Conversion Chart */}
      <div className={`${cardSurfaceClass} rounded-2xl p-6 space-y-5`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200/80 dark:border-slate-800 pb-4">
          <div>
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <TrendingUp className={`w-4 h-4 ${accent.text}`} />
              <span>Funil de Vendas & Conversão por Etapa</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Fluxo progressivo do atendimento até a assinatura do contrato
            </p>
          </div>
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Pipeline completo · <span className="font-mono tabular-nums">{totalLeads}</span> registros
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-8 h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={funnelData} layout="vertical" margin={{ top: 4, right: 24, left: 32, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.18} />
                <XAxis type="number" stroke="#94a3b8" fontSize={12} />
                <YAxis dataKey="name" type="category" stroke="#94a3b8" fontSize={12} width={100} />
                <Tooltip
                  formatter={(value: any, _name: any, item: any) => [
                    `${value} leads (${item.payload.conversion} de conversão)`,
                    'Volume',
                  ]}
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    border: '1px solid #334155',
                    borderRadius: '10px',
                    color: '#fff',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" radius={[0, 6, 6, 0]}>
                  {funnelData.map((entry, index) => (
                    <Cell key={`cell-funnel-${index}`} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="lg:col-span-4 divide-y divide-slate-200/80 dark:divide-slate-800 border-t lg:border-t-0 lg:border-l border-slate-200/80 dark:border-slate-800 lg:pl-6">
            {funnelData.map((stage, idx) => (
              <div key={idx} className="py-3 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2.5">
                  <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: stage.fill }} />
                  <span className="font-semibold text-slate-800 dark:text-slate-200">{stage.name}</span>
                </div>
                <div className="flex items-center gap-3 font-mono tabular-nums">
                  <span className="font-bold text-slate-900 dark:text-white">{stage.count}</span>
                  <span className="text-slate-500 dark:text-slate-400 w-12 text-right">{stage.conversion}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Credit Analysis & Origins Donut */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className={`${cardSurfaceClass} rounded-2xl p-6 flex flex-col justify-between`}>
          <div className="border-b border-slate-200/80 dark:border-slate-800 pb-3 mb-4">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Análise de Crédito</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Situação atual nos correspondentes bancários
            </p>
          </div>

          <div className="divide-y divide-slate-200/80 dark:divide-slate-800 flex-1 flex flex-col justify-center">
            <div className="py-3.5 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span className="text-sm font-medium text-slate-800 dark:text-slate-200">Aprovados</span>
              </div>
              <span className="font-mono tabular-nums text-xl font-bold text-emerald-700 dark:text-emerald-400">
                {approvedCount}
              </span>
            </div>

            <div className="py-3.5 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                  Condicionados
                </span>
              </div>
              <span className="font-mono tabular-nums text-xl font-bold text-amber-700 dark:text-amber-400">
                {conditionedCount}
              </span>
            </div>

            <div className="py-3.5 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                <span className="text-sm font-medium text-slate-800 dark:text-slate-200">Reprovados</span>
              </div>
              <span className="font-mono tabular-nums text-xl font-bold text-rose-700 dark:text-rose-400">
                {rejectedCount}
              </span>
            </div>
          </div>
        </div>

        {/* Lead Origins Donut Chart */}
        <div className={`${cardSurfaceClass} rounded-2xl p-6 lg:col-span-2 flex flex-col overflow-hidden`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-4 pb-3 border-b border-slate-200/80 dark:border-slate-800">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <PieChartIcon className={`w-4 h-4 shrink-0 ${accent.text}`} />
                <span>Distribuição de Leads por Origem</span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Canais de captação e eficiência na geração de contatos
              </p>
            </div>
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400 font-mono tabular-nums">
              {originChartData.length} canais ativos
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-5 relative flex items-center justify-center min-h-[220px]">
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie
                    data={originChartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={62}
                    outerRadius={88}
                    paddingAngle={2}
                    dataKey="value"
                    isAnimationActive={true}
                  >
                    {originChartData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={accent.chart[index % accent.chart.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value: any, name: any) => [
                      `${value} leads (${((Number(value) / (totalLeads || 1)) * 100).toFixed(0)}%)`,
                      name,
                    ]}
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      border: '1px solid #334155',
                      borderRadius: '10px',
                      color: '#fff',
                      fontSize: '12px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="font-mono tabular-nums text-2xl font-bold text-slate-900 dark:text-white leading-none">
                  {totalLeads}
                </span>
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mt-1">
                  Total Leads
                </span>
              </div>
            </div>

            <div className="md:col-span-7 divide-y divide-slate-200/70 dark:divide-slate-800 max-h-[240px] overflow-y-auto pr-1">
              {originChartData.map((item, index) => {
                const percent = totalLeads > 0 ? Math.round((item.value / totalLeads) * 100) : 0;
                const color = accent.chart[index % accent.chart.length];

                return (
                  <div key={item.name} className="py-2.5 space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: color }} />
                        <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                          {item.name}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 ml-2 shrink-0 font-mono tabular-nums">
                        <span className="font-semibold text-slate-900 dark:text-white">{item.value}</span>
                        <span className="text-slate-500 dark:text-slate-400 w-9 text-right">{percent}%</span>
                      </div>
                    </div>
                    <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{ width: `${percent}%`, backgroundColor: color }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Pastas Status & Bank Rejection Reasons */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className={`${cardSurfaceClass} rounded-2xl p-6 space-y-4`}>
          <div className="flex items-center justify-between border-b border-slate-200/80 dark:border-slate-800 pb-3">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <FolderOpen className={`w-4 h-4 ${accent.text}`} />
              <span>Controle de Pastas</span>
            </h3>
            <span className="text-xs text-slate-500 dark:text-slate-400">Documentação</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-slate-800 border border-slate-200/80 dark:border-slate-800 rounded-xl">
            <div className="p-4 text-center">
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Completas</p>
              <p className="font-mono tabular-nums text-2xl font-bold text-emerald-700 dark:text-emerald-400 mt-1">
                {leads.filter((l) => l.pastaStatus === 'completa').length}
              </p>
            </div>
            <div className="p-4 text-center">
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Incompletas</p>
              <p className="font-mono tabular-nums text-2xl font-bold text-amber-700 dark:text-amber-400 mt-1">
                {leads.filter((l) => l.pastaStatus === 'incompleta' || !l.pastaStatus).length}
              </p>
            </div>
            <div className="p-4 text-center">
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Em Atendimento</p>
              <p className="font-mono tabular-nums text-2xl font-bold text-blue-700 dark:text-blue-400 mt-1">
                {leads.filter((l) => l.pastaStatus === 'em_atendimento' || l.creditStatus === 'em_atendimento').length}
              </p>
            </div>
            <div className="p-4 text-center">
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Em Visita</p>
              <p className="font-mono tabular-nums text-2xl font-bold text-indigo-700 dark:text-indigo-400 mt-1">
                {
                  leads.filter(
                    (l) => l.pastaStatus === 'visita' || l.creditStatus === 'visita' || l.status === 'visita_plantao'
                  ).length
                }
              </p>
            </div>
          </div>
        </div>

        <div className={`${cardSurfaceClass} rounded-2xl p-6 space-y-4`}>
          <div className="flex items-center justify-between border-b border-slate-200/80 dark:border-slate-800 pb-3">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400" />
              <span>Motivos de Condicionamento / Reprovação</span>
            </h3>
            <span className="text-xs text-slate-500 dark:text-slate-400">Laudos Bancários</span>
          </div>

          <div className="divide-y divide-slate-200/70 dark:divide-slate-800 max-h-[200px] overflow-y-auto pr-1">
            {[
              { key: 'bacen', label: 'BACEN (Sistema Bancário)' },
              { key: 'comprometimento_renda', label: 'Comprometimento de Renda (>30%)' },
              { key: 'spc_serasa', label: 'SPC e Serasa (Apontamento)' },
              { key: 'conres', label: 'CONRES (Restritivo)' },
              { key: 'scr', label: 'SCR (Informações de Crédito)' },
              { key: 'outros', label: 'Outros Motivos' },
            ].map((item) => {
              const count = leads.filter((l) => l.rejectionReason === item.key).length;
              return (
                <div key={item.key} className="py-2.5 flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">{item.label}</span>
                  <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                    {count} {count === 1 ? 'caso' : 'casos'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Monthly Sales Goals & Recent Leads Table */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className={`${cardSurfaceClass} rounded-2xl p-6 space-y-4 overflow-hidden`}>
          <div className="flex items-center justify-between border-b border-slate-200/80 dark:border-slate-800 pb-3">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Target className={`w-4 h-4 shrink-0 ${accent.text}`} />
                <span>Metas por Corretor</span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">VGV fechado vs meta mensal</p>
            </div>
            <span className="font-mono tabular-nums text-xs font-medium text-slate-500 dark:text-slate-400">
              {brokers.length}
            </span>
          </div>

          <div className="divide-y divide-slate-200/70 dark:divide-slate-800 max-h-[340px] overflow-y-auto pr-1">
            {brokers.map((broker) => {
              const stats = brokerStats[broker.name] || { count: 0, sales: 0, vgv: 0 };
              const goal = brokerGoals[broker.name] || broker.monthlyGoal || 1200000;
              const percentage = Math.min(Math.round((stats.vgv / goal) * 100), 100);
              const isEditing = editingBroker === broker.name;

              return (
                <div key={broker.id} className="py-3.5 space-y-2 first:pt-1 last:pb-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{broker.name}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                        {stats.sales} vendas · {formatCurrency(stats.vgv)}
                      </p>
                    </div>

                    <div className="text-right shrink-0">
                      {isEditing ? (
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            value={tempGoal}
                            onChange={(e) => setTempGoal(Number(e.target.value))}
                            className="w-24 px-2 py-1 text-xs font-mono tabular-nums bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-white"
                          />
                          <button
                            type="button"
                            onClick={() => handleSaveGoal(broker.name)}
                            className="p-1.5 bg-emerald-600 text-white rounded hover:bg-emerald-700 cursor-pointer"
                          >
                            <Check className="w-3 h-3" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1 justify-end">
                          <span className={`font-mono tabular-nums text-xs font-semibold ${accent.text}`}>
                            {formatCurrency(goal)}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingBroker(broker.name);
                              setTempGoal(goal);
                            }}
                            className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                            title="Editar Meta"
                          >
                            <Edit2 className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      <span>Atingimento</span>
                      <span
                        className={`font-mono tabular-nums font-semibold ${
                          percentage >= 100 ? 'text-emerald-600 dark:text-emerald-400' : accent.text
                        }`}
                      >
                        {percentage}%{percentage >= 100 ? ' · Meta batida' : ''}
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          percentage >= 100 ? 'bg-emerald-600' : percentage >= 50 ? accent.bar : 'bg-amber-500'
                        }`}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Recent Leads Table */}
        <div className={`${cardSurfaceClass} rounded-2xl p-6 lg:col-span-2 flex flex-col`}>
          <div className="flex items-center justify-between border-b border-slate-200/80 dark:border-slate-800 pb-3 mb-2">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Atendimentos Recentes
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Últimas movimentações registradas no pipeline
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('leads')}
              className={`text-xs font-semibold hover:underline cursor-pointer whitespace-nowrap ${accent.text}`}
            >
              Ver tabela completa →
            </button>
          </div>

          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-3">Cliente</th>
                  <th className="py-3 px-3">Empreendimento</th>
                  <th className="py-3 px-3">Corretor</th>
                  <th className="py-3 px-3">Etapa</th>
                  <th className="py-3 px-3 text-right">VGV</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800">
                {leads.slice(0, 6).map((lead) => {
                  const stage = STAGE_CONFIG[lead.status];
                  const isTodayVisit = lead.visitDate && lead.visitDate.startsWith(todayStr);

                  return (
                    <tr
                      key={lead.id}
                      onClick={() => onSelectLead(lead)}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer transition-colors"
                    >
                      <td className="py-3 px-3">
                        <p className="font-semibold text-slate-900 dark:text-white text-sm">{lead.clientName}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                          {lead.clientPhone}
                          {isTodayVisit ? ' · Visita hoje' : ''}
                        </p>
                      </td>
                      <td className="py-3 px-3">
                        <p className="text-slate-800 dark:text-slate-200 font-medium text-xs">{lead.development}</p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {lead.propertyUnit || 'Unid. pendente'} · {lead.origin}
                        </p>
                      </td>
                      <td className="py-3 px-3 text-xs font-medium text-slate-700 dark:text-slate-300">
                        {lead.brokerName}
                      </td>
                      <td className="py-3 px-3">
                        <span className={`text-xs font-semibold ${stage.color}`}>{stage.label}</span>
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-slate-900 dark:text-white text-xs">
                        {formatCurrency(lead.propertyValue)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
