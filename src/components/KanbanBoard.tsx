import React, { useState } from 'react';
import {
  Building,
  DollarSign,
  Calendar,
  ChevronRight,
  ChevronLeft,
  MessageCircle,
  Edit3,
  Trash2,
  Search,
  RotateCcw,
} from 'lucide-react';
import { Lead, PipelineStage, STAGE_CONFIG, ThemeMode, BorderMode } from '../types';
import {
  VALUE_RANGE_OPTIONS,
  VISIT_DATE_OPTIONS,
  ValueRangePreset,
  VisitDatePreset,
  matchesPropertyValueRange,
  matchesVisitDateFilter,
  formatVisitDateDisplay,
} from '../utils/leadFilters';

interface KanbanBoardProps {
  leads: Lead[];
  onUpdateStatus: (leadId: string, newStatus: PipelineStage) => void;
  onEditLead: (lead: Lead) => void;
  onDeleteLead: (leadId: string) => void;
  onSelectLead: (lead: Lead) => void;
  theme?: ThemeMode;
  borderMode?: BorderMode;
}

export const KanbanBoard: React.FC<KanbanBoardProps> = ({
  leads,
  onUpdateStatus,
  onEditLead,
  onDeleteLead,
  onSelectLead,
  theme = 'bordo',
  borderMode = 'destacada',
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [valuePreset, setValuePreset] = useState<ValueRangePreset>('all');
  const [minPropertyValue, setMinPropertyValue] = useState('');
  const [maxPropertyValue, setMaxPropertyValue] = useState('');
  const [visitPreset, setVisitPreset] = useState<VisitDatePreset>('all');
  const [visitFromDate, setVisitFromDate] = useState('');
  const [visitToDate, setVisitToDate] = useState('');

  const hasActiveFilters =
    searchTerm.trim() !== '' || valuePreset !== 'all' || visitPreset !== 'all';

  const clearFilters = () => {
    setSearchTerm('');
    setValuePreset('all');
    setMinPropertyValue('');
    setMaxPropertyValue('');
    setVisitPreset('all');
    setVisitFromDate('');
    setVisitToDate('');
  };

  const filteredLeads = leads.filter((lead) => {
    const queryLower = searchTerm.toLowerCase();
    const matchesSearch =
      !queryLower ||
      lead.clientName.toLowerCase().includes(queryLower) ||
      lead.development.toLowerCase().includes(queryLower) ||
      lead.brokerName.toLowerCase().includes(queryLower);

    const matchesValue = matchesPropertyValueRange(
      lead.propertyValue,
      valuePreset,
      minPropertyValue,
      maxPropertyValue
    );
    const matchesVisit = matchesVisitDateFilter(
      lead.visitDate,
      visitPreset,
      visitFromDate,
      visitToDate
    );

    return matchesSearch && matchesValue && matchesVisit;
  });

  const stages: PipelineStage[] = [
    'lead',
    'visita_plantao',
    'montagem_pasta',
    'credito_condicionado',
    'credito_aprovado',
    'credito_reprovado',
    'venda_realizada',
  ];

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
      maximumFractionDigits: 0,
    }).format(val);
  };

  const getNextStage = (current: PipelineStage): PipelineStage | null => {
    const map: Record<PipelineStage, PipelineStage | null> = {
      lead: 'visita_plantao',
      visita_plantao: 'montagem_pasta',
      montagem_pasta: 'credito_condicionado',
      credito_condicionado: 'credito_aprovado',
      credito_aprovado: 'venda_realizada',
      credito_reprovado: null,
      venda_realizada: null,
    };
    return map[current];
  };

  const getPrevStage = (current: PipelineStage): PipelineStage | null => {
    const map: Record<PipelineStage, PipelineStage | null> = {
      lead: null,
      visita_plantao: 'lead',
      montagem_pasta: 'visita_plantao',
      credito_condicionado: 'montagem_pasta',
      credito_aprovado: 'credito_condicionado',
      credito_reprovado: 'montagem_pasta',
      venda_realizada: 'credito_aprovado',
    };
    return map[current];
  };

  const getBorderClass = () => {
    if (borderMode === 'destacada') {
      return 'border border-slate-300/90 dark:border-slate-700/80 hover:border-slate-400 dark:hover:border-slate-600 shadow-xs';
    }
    return 'border border-slate-200/80 dark:border-slate-800/90 hover:border-slate-300 dark:hover:border-slate-700';
  };

  const getNextBtnBg = () => {
    switch (theme) {
      case 'bordo':
        return 'bg-rose-900 hover:bg-rose-800 text-white';
      case 'azul':
        return 'bg-blue-700 hover:bg-blue-600 text-white';
      case 'esmeralda':
        return 'bg-emerald-700 hover:bg-emerald-600 text-white';
      case 'dourado':
        return 'bg-amber-700 hover:bg-amber-600 text-white';
    }
  };

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      {/* Kanban Header & Filters */}
      <div
        className={`bg-white dark:bg-[#111622] p-5 sm:p-6 rounded-2xl ${
          borderMode === 'destacada'
            ? 'border border-slate-300/90 dark:border-slate-700/80 shadow-xs'
            : 'border border-slate-200/80 dark:border-slate-800/90'
        } space-y-4`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Funil de Vendas & Acompanhamento
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Movimente os atendimentos entre etapas e filtre por faixa de valor ou data da visita.
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 px-3 py-2 rounded-lg transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Limpar filtros</span>
              </button>
            )}
            <div className="text-xs font-mono tabular-nums font-medium text-slate-600 dark:text-slate-400 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900">
              {filteredLeads.length}
              {hasActiveFilters ? ` / ${leads.length}` : ''} leads no funil
            </div>
          </div>
        </div>

        {/* Kanban Filter Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar cliente, imóvel ou corretor..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-800 text-slate-900 dark:text-white"
            />
          </div>

          <div className="relative">
            <DollarSign className="absolute left-2.5 top-2.5 w-4 h-4 text-emerald-600 dark:text-emerald-400 pointer-events-none" />
            <select
              aria-label="Faixa de Valor do Imóvel no Kanban"
              value={valuePreset}
              onChange={(e) => setValuePreset(e.target.value as ValueRangePreset)}
              className="w-full pl-8 pr-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-800 text-slate-900 dark:text-white"
            >
              {VALUE_RANGE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {valuePreset === 'custom' && (
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                min={0}
                step={10000}
                value={minPropertyValue}
                onChange={(e) => setMinPropertyValue(e.target.value)}
                placeholder="Mín (R$)"
                aria-label="Valor mínimo do imóvel no Kanban"
                className="w-full px-2.5 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-800 text-slate-900 dark:text-white"
              />
              <input
                type="number"
                min={0}
                step={10000}
                value={maxPropertyValue}
                onChange={(e) => setMaxPropertyValue(e.target.value)}
                placeholder="Máx (R$)"
                aria-label="Valor máximo do imóvel no Kanban"
                className="w-full px-2.5 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-800 text-slate-900 dark:text-white"
              />
            </div>
          )}

          <div className="relative">
            <Calendar className="absolute left-2.5 top-2.5 w-4 h-4 text-indigo-600 dark:text-indigo-400 pointer-events-none" />
            <select
              aria-label="Data de Visita no Kanban"
              value={visitPreset}
              onChange={(e) => setVisitPreset(e.target.value as VisitDatePreset)}
              className="w-full pl-8 pr-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-800 text-slate-900 dark:text-white"
            >
              {VISIT_DATE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {visitPreset === 'custom' && (
            <div className="grid grid-cols-2 gap-2">
              <input
                type="date"
                value={visitFromDate}
                onChange={(e) => setVisitFromDate(e.target.value)}
                aria-label="Data inicial da visita no Kanban"
                className="w-full px-2 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-800 text-slate-900 dark:text-white"
              />
              <input
                type="date"
                value={visitToDate}
                onChange={(e) => setVisitToDate(e.target.value)}
                aria-label="Data final da visita no Kanban"
                className="w-full px-2 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-800 text-slate-900 dark:text-white"
              />
            </div>
          )}
        </div>
      </div>

      {/* Kanban Columns Horizontal Scrollable Flex Container */}
      <div className="flex gap-4 items-start overflow-x-auto pb-6 w-full scroll-smooth">
        {stages.map((stageKey) => {
          const config = STAGE_CONFIG[stageKey];
          const stageLeads = filteredLeads.filter((l) => l.status === stageKey);
          const stageVGV = stageLeads.reduce((acc, curr) => acc + (curr.propertyValue || 0), 0);

          return (
            <div
              key={stageKey}
              className="bg-slate-100/70 dark:bg-[#0E131D] border border-slate-200/80 dark:border-slate-800/90 rounded-2xl p-3 flex flex-col w-[290px] sm:w-[310px] flex-shrink-0 max-h-[80vh]"
            >
              {/* Column Header */}
              <div className="px-2.5 py-2 mb-3 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <h3 className={`text-xs font-bold tracking-wide truncate ${config.color}`}>
                    {config.label}
                  </h3>
                  <p className="font-mono tabular-nums text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {formatCurrency(stageVGV)}
                  </p>
                </div>
                <span className="font-mono tabular-nums text-xs font-bold text-slate-700 dark:text-slate-300 shrink-0">
                  {stageLeads.length}
                </span>
              </div>

              {/* Column Cards Container */}
              <div className="space-y-2.5 overflow-y-auto pr-1 flex-1">
                {stageLeads.length === 0 ? (
                  <div className="text-center py-8 px-4 border border-dashed border-slate-300 dark:border-slate-800 rounded-xl">
                    <p className="text-xs text-slate-400">Nenhum lead nesta etapa</p>
                  </div>
                ) : (
                  stageLeads.map((lead) => {
                    const next = getNextStage(lead.status);
                    const prev = getPrevStage(lead.status);
                    const visitLabel = formatVisitDateDisplay(lead.visitDate);

                    return (
                      <div
                        key={lead.id}
                        className={`bg-white dark:bg-[#111622] ${getBorderClass()} rounded-xl p-4 transition-colors group relative space-y-3`}
                      >
                        {/* Top Card Row */}
                        <div className="flex items-start justify-between gap-2">
                          <div onClick={() => onSelectLead(lead)} className="cursor-pointer min-w-0">
                            <h4 className="text-sm font-semibold text-slate-900 dark:text-white hover:text-rose-800 dark:hover:text-rose-400 transition-colors truncate">
                              {lead.clientName}
                            </h4>
                            <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1 mt-0.5 truncate">
                              <Building className="w-3 h-3 text-slate-400 shrink-0" />
                              <span className="truncate">
                                {lead.development} · {lead.propertyUnit || 'Unid. aberta'}
                              </span>
                            </p>
                          </div>

                          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                            <button
                              onClick={() => onEditLead(lead)}
                              title="Editar"
                              className="p-1.5 text-slate-400 hover:text-blue-600 rounded cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => onDeleteLead(lead.id)}
                              title="Excluir"
                              className="p-1.5 text-slate-400 hover:text-rose-600 rounded cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Unboxed Inline Metadata */}
                        <div className="text-xs text-slate-600 dark:text-slate-400 flex items-center justify-between gap-2 border-t border-slate-100 dark:border-slate-800/80 pt-2.5">
                          <span className="truncate">{lead.origin}</span>
                          <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                            {lead.brokerName}
                          </span>
                        </div>

                        {/* Property Value & Visit Date */}
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono tabular-nums text-xs font-bold text-slate-900 dark:text-white">
                            {formatCurrency(lead.propertyValue)}
                          </span>
                          {visitLabel && (
                            <span className="font-mono tabular-nums text-[11px] text-indigo-700 dark:text-indigo-300 flex items-center gap-1">
                              <Calendar className="w-3 h-3 shrink-0" />
                              {visitLabel}
                            </span>
                          )}
                        </div>

                        {/* Action Buttons & Quick Move */}
                        <div className="flex items-center justify-between pt-2.5 border-t border-slate-100 dark:border-slate-800">
                          <a
                            href={`https://wa.me/55${lead.clientPhone.replace(/\D/g, '')}?text=${encodeURIComponent(
                              `Olá ${lead.clientName}, tudo bem? Aqui é da equipe de atendimento imobiliário sobre o ${lead.development}...`
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Abrir conversa no WhatsApp"
                            className="px-2.5 py-1.5 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20 rounded-lg transition-colors flex items-center gap-1.5 text-xs font-medium cursor-pointer"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>WhatsApp</span>
                          </a>

                          <div className="flex items-center gap-1">
                            {prev && (
                              <button
                                onClick={() => onUpdateStatus(lead.id, prev)}
                                title="Mover para etapa anterior"
                                className="p-1.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors cursor-pointer"
                              >
                                <ChevronLeft className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {next && (
                              <button
                                onClick={() => onUpdateStatus(lead.id, next)}
                                title="Avançar para próxima etapa"
                                className={`p-1.5 ${getNextBtnBg()} rounded-lg transition-colors cursor-pointer`}
                              >
                                <ChevronRight className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
